import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import Redis from "ioredis";

const app = new Hono();

// CORS — public read-only API; allow localhost and any vercel.app deploy
app.use("*", cors({
  origin: (origin) => {
    if (!origin) return "*";
    if (origin.startsWith("http://localhost")) return origin;
    if (origin.endsWith(".vercel.app")) return origin;
    const extra = process.env.ALLOWED_ORIGINS?.split(",") ?? [];
    return extra.includes(origin) ? origin : "*";
  },
}));

app.use("*", logger());

// ── Redis (optional — falls back to in-memory cache) ──
let redis: Redis | null = null;
const memCache = new Map<string, { data: unknown; exp: number }>();

if (process.env.REDIS_URL) {
  redis = new Redis(process.env.REDIS_URL);
  redis.on("error", (e) => console.warn("Redis error:", e.message));
}

async function cacheGet<T>(key: string): Promise<T | null> {
  if (redis) {
    const v = await redis.get(key);
    return v ? (JSON.parse(v) as T) : null;
  }
  const entry = memCache.get(key);
  if (entry && entry.exp > Date.now()) return entry.data as T;
  return null;
}

async function cacheSet(key: string, data: unknown, ttlSec: number) {
  if (redis) {
    await redis.setex(key, ttlSec, JSON.stringify(data));
  } else {
    memCache.set(key, { data, exp: Date.now() + ttlSec * 1000 });
  }
}

// ── Last.fm helpers ──
const LASTFM_KEY = process.env.LASTFM_API_KEY ?? "";
const LASTFM_USER = process.env.LASTFM_USERNAME ?? "";
const LASTFM_BASE = "https://ws.audioscrobbler.com/2.0/";

interface LastFmTrack {
  name: string;
  artist: { "#text": string };
  album: { "#text": string };
  image: { "#text": string; size: string }[];
  date?: { uts: string; "#text": string };
  "@attr"?: { nowplaying?: string };
}

interface TrackResult {
  title: string;
  artist: string;
  album: string;
  art: string;
  ago: string;
  nowPlaying: boolean;
}

function timeAgo(uts: string | undefined): string {
  if (!uts) return "now";
  const diff = Math.floor((Date.now() - parseInt(uts) * 1000) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// Demo tracks — served until Last.fm credentials are configured, so the
// widget and YouTube playback work end-to-end out of the box.
const DEMO_TRACKS: TrackResult[] = [
  { title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", art: "", ago: "just now", nowPlaying: true },
  { title: "Believer", artist: "Imagine Dragons", album: "Evolve", art: "", ago: "14m ago", nowPlaying: false },
  { title: "Starboy", artist: "The Weeknd", album: "Starboy", art: "", ago: "32m ago", nowPlaying: false },
  { title: "Legends Never Die", artist: "League of Legends", album: "Worlds 2017", art: "", ago: "1h ago", nowPlaying: false },
  { title: "Numb", artist: "Linkin Park", album: "Meteora", art: "", ago: "2h ago", nowPlaying: false },
  { title: "Kaise Hua", artist: "Vishal Mishra", album: "Kabir Singh", art: "", ago: "3h ago", nowPlaying: false },
];

async function fetchLastFm(limit = 10): Promise<TrackResult[]> {
  if (!LASTFM_KEY || !LASTFM_USER) {
    return DEMO_TRACKS.slice(0, limit);
  }

  const url = new URL(LASTFM_BASE);
  url.searchParams.set("method", "user.getrecenttracks");
  url.searchParams.set("user", LASTFM_USER);
  url.searchParams.set("api_key", LASTFM_KEY);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(limit));

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`Last.fm HTTP ${res.status}`);

  const data = await res.json() as {
    recenttracks: { track: LastFmTrack[] | LastFmTrack };
  };

  // Last.fm returns a bare object (not an array) when there's one track
  const raw = data.recenttracks?.track ?? [];
  const tracks = Array.isArray(raw) ? raw : [raw];
  return tracks.map((t): TrackResult => ({
    title: t.name,
    artist: t.artist["#text"],
    album: t.album["#text"],
    art: t.image.find(i => i.size === "extralarge")?.["#text"] ??
         t.image.find(i => i.size === "large")?.["#text"] ?? "",
    ago: timeAgo(t.date?.uts),
    nowPlaying: t["@attr"]?.nowplaying === "true",
  }));
}

// ── Routes ──

app.get("/", (c) => c.json({ status: "ok", service: "portfolio-api" }));
app.get("/api/health", (c) => c.json({ status: "ok", ts: Date.now() }));

/* Recently played — cache 3 minutes */
app.get("/api/music/recent", async (c) => {
  try {
    const cached = await cacheGet<TrackResult[]>("music:recent");
    if (cached) return c.json(cached);

    const tracks = await fetchLastFm(10);
    await cacheSet("music:recent", tracks, 180);
    return c.json(tracks);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown";
    console.error("Recent tracks error:", msg);
    return c.json({ error: msg }, 500);
  }
});

/* Current track — cache 30 seconds */
app.get("/api/music/current", async (c) => {
  try {
    const cached = await cacheGet<TrackResult>("music:current");
    if (cached) return c.json(cached);

    const tracks = await fetchLastFm(1);
    const current = tracks[0] ?? null;
    if (current) await cacheSet("music:current", current, 30);
    return c.json(current);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown";
    return c.json({ error: msg }, 500);
  }
});

/* Resolve a YouTube video id for "artist title" — scrapes the search page
   (no API key needed) and caches results for a day. */
app.get("/api/music/video", async (c) => {
  const q = c.req.query("q")?.trim();
  if (!q) return c.json({ error: "missing q" }, 400);

  const cacheKey = `yt:${q.toLowerCase()}`;
  try {
    const cached = await cacheGet<string>(cacheKey);
    if (cached) return c.json({ videoId: cached });

    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
      {
        signal: AbortSignal.timeout(8000),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
      }
    );
    if (!res.ok) throw new Error(`YouTube HTTP ${res.status}`);
    const html = await res.text();
    const m = html.match(/"videoId":"([A-Za-z0-9_-]{11})"/);
    if (!m) return c.json({ error: "no result" }, 404);

    await cacheSet(cacheKey, m[1], 86_400);
    return c.json({ videoId: m[1] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "unknown";
    return c.json({ error: msg }, 500);
  }
});

// ── Start ──
// On Vercel the app is exported and served as a function; locally we
// run a node server.
if (!process.env.VERCEL) {
  const port = parseInt(process.env.PORT ?? "3001");
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(`Portfolio API running on port ${info.port}`);
  });
}

export default app;
