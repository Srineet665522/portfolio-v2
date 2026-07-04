// ─── Single source of truth — edit everything here ───────────────────────────

export const content = {
  name: "Srineet Srigiri",
  tagline: "Senior Health Informaticist building AI-powered clinical systems.",
  roles: ["Gamer", "Musician", "Health Data Enthusiast", "AI Builder"],
  location: "La Vista, NE",
  email: "srineet.665@gmail.com",
  linkedin: "https://linkedin.com/in/srineet-srigiri",
  resume: "/Srineet_Srigiri_Resume.pdf",

  about:
    "4+ years architecting analytics pipelines, AI/LLM automation, and interoperability solutions across HIE, payer, claims, and population health. I make complex healthcare data actually useful — quietly, end-to-end.",

  experience: [
    {
      company: "CyncHealth Advisors",
      role: "Senior Health Informaticist",
      period: "2024 – Present",
      location: "La Vista, NE",
      tags: ["AWS Glue", "Redshift", "HL7/FHIR", "Lambda", "GPT-4o", "LangChain", "OMOP CDM"],
    },
    {
      company: "BlueCross BlueShield SC",
      role: "Data Analyst III",
      period: "2023 – 2024",
      location: "Columbia, SC",
      tags: ["SAS", "VBA", "Tableau", "DB2", "HEDIS"],
    },
    {
      company: "Takeda Pharmaceuticals",
      role: "Computational Biology Intern",
      period: "2022",
      location: "Boston, MA",
      tags: ["R-Shiny", "Athena", "JDBC", "SQL"],
    },
    {
      company: "Northeastern University",
      role: "Graduate Research & Teaching Assistant",
      period: "2022 – 2023",
      location: "Boston, MA",
      tags: ["Research", "250 Students", "MassAITC"],
    },
    {
      company: "Amazon ATS",
      role: "Transportation Specialist",
      period: "2020 – 2021",
      location: "Hyderabad, India",
      tags: ["VBA", "QuickSight", "Excel"],
    },
  ],

  projects: [
    {
      title: "MES Opioid Surveillance Pipeline",
      description:
        "End-to-end Medicaid reporting pipeline for statewide opioid surveillance — Redshift SQL, AWS Lambda, CCD parsing. Cut reporting cycle by 5 days.",
      tags: ["Redshift", "Lambda", "Python", "PDMP"],
      link: null,
    },
    {
      title: "RAG Clinical Assistant",
      description:
        "LLM assistant using LangChain + FAISS over HL7 specs and OMOP docs — translates plain English to SQL, cutting analyst turnaround by ~40%.",
      tags: ["LangChain", "GPT-4o", "RAG", "FAISS"],
      link: null,
    },
    {
      title: "Mental Health Prediction",
      description:
        "ML classification for mental health status in tech — Logistic Regression, KNN, Decision Trees & SVM. 86% accuracy.",
      tags: ["R", "Machine Learning", "86% acc"],
      link: null,
    },
    {
      title: "Sleep Tracking Algorithm",
      description:
        "Personalized sleep detection from raw accelerometer data. End-to-end Python ML pipeline, 96% accuracy.",
      tags: ["Python", "Jupyter", "96% acc"],
      link: null,
    },
    {
      title: "Medicare Payment Analysis",
      description:
        "Surfaced payment disparities across 5 years of Medicare data using R, MS SQL, and ICD-10 coding.",
      tags: ["R", "MS SQL", "ICD-10"],
      link: null,
    },
  ],

  skills: {
    "AI / LLM": [
      "GPT-4o", "AWS Bedrock", "LangChain", "LlamaIndex",
      "RAG", "FAISS", "Pinecone", "Hugging Face", "NLP / spaCy", "MLOps",
    ],
    "Cloud & Data": [
      "AWS", "Python", "SQL", "Redshift", "Glue / DataBrew",
      "Lambda", "SageMaker", "Snowflake", "PostgreSQL", "MongoDB", "Docker", "Spark",
    ],
    "Healthcare": [
      "HL7 v2/v3", "FHIR", "OMOP CDM", "X12 (835/837/270/271)",
      "HEDIS", "ICD-10", "SNOMED CT", "LOINC", "HIPAA", "Epic / Cerner",
    ],
    "Analytics & BI": [
      "Tableau", "R / R-Shiny", "SAS", "Power BI",
      "QuickSight", "Pandas / NumPy", "Scikit-learn", "VBA / Excel",
    ],
  },

  certifications: ["AWS Certified Cloud Practitioner", "Google Data Analytics Certificate"],

  education: [
    { degree: "M.S. Health Informatics", school: "Northeastern University", year: "2021–2023", gpa: "3.78" },
    { degree: "B.Pharm.", school: "Geethanjali College of Pharmacy", year: "2015–2019", gpa: "3.65" },
  ],
} as const;
