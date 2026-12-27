import { getSupabaseAccessToken } from "./data/cloudStore.js";

export const TARGET_ROLES = [
  "Full Stack Engineer",
  "Data Scientist",
  "Machine Learning Engineer",
  "DevOps Engineer",
  "Cybersecurity Analyst",
  "Android Developer",
];

const ROLE_PROFILES = {
  "Full Stack Engineer": {
    signals: ["full stack", "frontend", "backend", "web developer", "software engineer"],
    skills: [
      ["JavaScript", ["javascript", "typescript", "es6"], "high"],
      ["React", ["react", "next.js", "nextjs"], "high"],
      ["Node.js", ["node.js", "nodejs", "express"], "high"],
      ["REST APIs", ["rest api", "restful", "graphql"], "high"],
      ["SQL", ["sql", "postgresql", "mysql"], "medium"],
      ["Git", ["git", "github", "gitlab"], "medium"],
      ["Testing", ["jest", "vitest", "cypress", "testing"], "medium"],
      ["Cloud & Deployment", ["aws", "azure", "gcp", "docker", "deployment"], "medium"],
    ],
  },
  "Data Scientist": {
    signals: ["data scientist", "data science", "data analyst", "analytics"],
    skills: [
      ["Python", ["python", "pandas", "numpy"], "high"],
      ["Statistics", ["statistics", "probability", "hypothesis testing"], "high"],
      ["Machine Learning", ["machine learning", "scikit-learn", "sklearn"], "high"],
      ["SQL", ["sql", "postgresql", "mysql"], "high"],
      ["Data Visualization", ["tableau", "power bi", "matplotlib", "seaborn"], "medium"],
      ["Data Cleaning", ["data cleaning", "data preprocessing", "etl"], "medium"],
      ["Experimentation", ["a/b testing", "experimentation", "metrics"], "medium"],
      ["Communication", ["storytelling", "presentation", "stakeholder"], "medium"],
    ],
  },
  "Machine Learning Engineer": {
    signals: ["machine learning engineer", "ml engineer", "artificial intelligence", "deep learning"],
    skills: [
      ["Python", ["python", "numpy", "pandas"], "high"],
      ["Machine Learning", ["machine learning", "scikit-learn", "sklearn"], "high"],
      ["Deep Learning", ["deep learning", "tensorflow", "pytorch", "keras"], "high"],
      ["MLOps", ["mlops", "mlflow", "kubeflow", "model deployment"], "high"],
      ["Data Engineering", ["spark", "airflow", "etl", "data pipeline"], "medium"],
      ["Docker", ["docker", "container"], "medium"],
      ["Cloud", ["aws", "azure", "gcp", "sagemaker"], "medium"],
      ["System Design", ["system design", "distributed systems", "microservices"], "medium"],
    ],
  },
  "DevOps Engineer": {
    signals: ["devops", "site reliability", "sre", "cloud engineer", "platform engineer"],
    skills: [
      ["Linux", ["linux", "unix", "bash"], "high"],
      ["Cloud", ["aws", "azure", "gcp"], "high"],
      ["Docker", ["docker", "container"], "high"],
      ["Kubernetes", ["kubernetes", "k8s", "helm"], "high"],
      ["CI/CD", ["ci/cd", "jenkins", "github actions", "gitlab ci"], "high"],
      ["Infrastructure as Code", ["terraform", "ansible", "cloudformation"], "medium"],
      ["Monitoring", ["prometheus", "grafana", "datadog", "monitoring"], "medium"],
      ["Networking", ["networking", "dns", "tcp/ip", "load balancer"], "medium"],
    ],
  },
  "Cybersecurity Analyst": {
    signals: ["cybersecurity", "security analyst", "information security", "soc analyst"],
    skills: [
      ["Network Security", ["network security", "tcp/ip", "firewall", "wireshark"], "high"],
      ["SIEM", ["siem", "splunk", "sentinel"], "high"],
      ["Threat Analysis", ["threat analysis", "incident response", "threat hunting"], "high"],
      ["Linux", ["linux", "bash", "unix"], "medium"],
      ["Security Frameworks", ["nist", "iso 27001", "mitre att&ck", "owasp"], "medium"],
      ["Vulnerability Assessment", ["vulnerability", "nessus", "burp suite", "nmap"], "high"],
      ["Python", ["python", "scripting", "automation"], "medium"],
      ["Cloud Security", ["cloud security", "aws security", "azure security"], "medium"],
    ],
  },
  "Android Developer": {
    signals: ["android developer", "android engineer", "mobile developer", "mobile engineer"],
    skills: [
      ["Kotlin", ["kotlin"], "high"],
      ["Android SDK", ["android sdk", "android studio", "jetpack"], "high"],
      ["Jetpack Compose", ["jetpack compose", "compose"], "high"],
      ["App Architecture", ["mvvm", "mvi", "clean architecture"], "high"],
      ["REST APIs", ["rest api", "retrofit", "graphql"], "medium"],
      ["Local Storage", ["room", "sqlite", "datastore"], "medium"],
      ["Testing", ["junit", "espresso", "mockk", "testing"], "medium"],
      ["Git", ["git", "github", "gitlab"], "medium"],
    ],
  },
};

const SKILL_CATALOG = [
  ["JavaScript", ["javascript", "es6"], "high"],
  ["TypeScript", ["typescript"], "high"],
  ["React", ["react", "react.js", "reactjs"], "high"],
  ["React Native", ["react native"], "medium"],
  ["Next.js", ["next.js", "nextjs"], "medium"],
  ["Node.js", ["node.js", "nodejs"], "high"],
  ["Express.js", ["express.js", "express"], "medium"],
  ["REST APIs", ["rest api", "restful api"], "high"],
  ["GraphQL", ["graphql"], "medium"],
  ["SQL", ["sql"], "high"],
  ["PostgreSQL", ["postgresql", "postgres"], "medium"],
  ["MySQL", ["mysql"], "medium"],
  ["MongoDB", ["mongodb"], "medium"],
  ["Redis", ["redis"], "medium"],
  ["Elasticsearch", ["elasticsearch", "elastic search"], "medium"],
  ["Apache Kafka", ["apache kafka", "kafka"], "medium"],
  ["Git", ["git", "github", "gitlab"], "medium"],
  ["Software Testing", ["software testing", "unit testing", "integration testing", "jest", "vitest", "cypress"], "medium"],
  ["Python", ["python"], "high"],
  ["Java", ["java"], "high"],
  ["C#", ["c#", "c sharp"], "medium"],
  ["C++", ["c++", "cpp"], "medium"],
  ["Go", ["golang"], "medium"],
  ["Ruby", ["ruby"], "medium"],
  ["PHP", ["php"], "medium"],
  ["Swift", ["swift"], "medium"],
  ["Kotlin", ["kotlin"], "high"],
  ["HTML", ["html", "html5"], "medium"],
  ["CSS", ["css", "css3"], "medium"],
  ["Vue.js", ["vue.js", "vuejs"], "medium"],
  ["Angular", ["angular"], "medium"],
  ["Svelte", ["svelte"], "medium"],
  ["Django", ["django"], "medium"],
  ["Flask", ["flask"], "medium"],
  ["FastAPI", ["fastapi"], "medium"],
  ["Spring Boot", ["spring boot"], "medium"],
  [".NET", [".net", "dotnet", "asp.net"], "medium"],
  ["Apache Spark", ["apache spark", "pyspark"], "medium"],
  ["NumPy", ["numpy"], "medium"],
  ["pandas", ["pandas"], "medium"],
  ["PyTorch", ["pytorch"], "medium"],
  ["TensorFlow", ["tensorflow"], "medium"],
  ["Machine Learning", ["machine learning", "scikit-learn", "sklearn"], "high"],
  ["Deep Learning", ["deep learning"], "high"],
  ["Natural Language Processing", ["natural language processing", "nlp"], "medium"],
  ["Computer Vision", ["computer vision"], "medium"],
  ["Statistics", ["statistics", "probability", "hypothesis testing"], "high"],
  ["Data Visualization", ["data visualization", "tableau", "power bi", "matplotlib", "seaborn"], "medium"],
  ["Data Cleaning", ["data cleaning", "data preprocessing"], "medium"],
  ["A/B Testing", ["a/b testing", "a/b tests", "ab testing", "ab tests"], "medium"],
  ["Experimentation", ["experimentation"], "medium"],
  ["MLOps", ["mlops", "mlflow", "kubeflow"], "high"],
  ["Data Engineering", ["data engineering", "etl", "data pipeline"], "medium"],
  ["AWS", ["aws", "amazon web services"], "medium"],
  ["Azure", ["azure"], "medium"],
  ["Google Cloud", ["google cloud", "gcp"], "medium"],
  ["Cloud Computing", ["cloud computing"], "medium"],
  ["Docker", ["docker", "containerization"], "medium"],
  ["Kubernetes", ["kubernetes", "k8s"], "high"],
  ["CI/CD", ["ci/cd", "continuous integration", "continuous delivery", "jenkins", "github actions", "gitlab ci"], "high"],
  ["Terraform", ["terraform"], "medium"],
  ["Ansible", ["ansible"], "medium"],
  ["Infrastructure as Code", ["infrastructure as code", "cloudformation"], "medium"],
  ["Monitoring", ["prometheus", "grafana", "datadog", "monitoring"], "medium"],
  ["Networking", ["networking", "dns", "tcp/ip", "load balancer"], "medium"],
  ["Linux", ["linux", "unix"], "high"],
  ["Bash", ["bash"], "medium"],
  ["System Design", ["system design", "distributed systems", "microservices"], "medium"],
  ["Android SDK", ["android sdk", "android studio"], "high"],
  ["Jetpack Compose", ["jetpack compose"], "high"],
  ["App Architecture", ["mvvm", "mvi", "clean architecture"], "high"],
  ["Local Storage", ["room database", "sqlite", "datastore"], "medium"],
  ["Network Security", ["network security", "firewall", "wireshark"], "high"],
  ["SIEM", ["siem", "splunk", "sentinel"], "high"],
  ["Threat Analysis", ["threat analysis", "threat hunting"], "high"],
  ["Incident Response", ["incident response"], "high"],
  ["Security Frameworks", ["nist", "iso 27001", "mitre att&ck", "owasp"], "medium"],
  ["Vulnerability Assessment", ["vulnerability assessment", "nessus", "burp suite", "nmap"], "high"],
  ["Cloud Security", ["cloud security", "aws security", "azure security"], "medium"],
  ["Excel", ["excel", "microsoft excel"], "medium"],
  ["Agile", ["agile"], "medium"],
  ["Scrum", ["scrum"], "medium"],
  ["Project Management", ["project management"], "medium"],
  ["UI/UX Design", ["ui/ux", "user experience design", "user interface design"], "medium"],
  ["Figma", ["figma"], "medium"],
  ["Penetration Testing", ["penetration testing", "pentesting"], "high"],
  ["Communication", ["communication", "stakeholder management"], "medium"],
  ["Leadership", ["leadership", "team leadership"], "medium"],
];

const RESUME_SKILL_CATALOG = (() => {
  const skillsByName = new Map();
  for (const [name, aliases, priority] of [
    ...SKILL_CATALOG,
    ...Object.values(ROLE_PROFILES).flatMap((profile) => profile.skills),
  ]) {
    if (!skillsByName.has(name)) skillsByName.set(name, { name, aliases, priority });
  }
  return Array.from(skillsByName.values());
})();

const LEARNING_GUIDES = {
  JavaScript: ["Modern JavaScript fundamentals", "Build an interactive browser app"],
  React: ["Components, hooks, and state", "Build and deploy a production dashboard"],
  "Node.js": ["Node and Express fundamentals", "Create a secure REST API"],
  "REST APIs": ["HTTP and API design", "Build and document an end-to-end API"],
  SQL: ["Queries, joins, and schema design", "Analyze a real relational dataset"],
  Python: ["Python foundations for engineering", "Build a data-processing project"],
  Statistics: ["Probability and descriptive statistics", "Run and explain a hypothesis test"],
  "Machine Learning": ["Supervised learning fundamentals", "Train and evaluate a complete model"],
  "Deep Learning": ["Neural network foundations", "Build a PyTorch or TensorFlow project"],
  MLOps: ["Experiment tracking and serving", "Deploy and monitor a model"],
  Kubernetes: ["Pods, deployments, and services", "Deploy a containerized application"],
  "CI/CD": ["Pipeline fundamentals", "Automate test and deployment workflows"],
  "Network Security": ["Networking and security foundations", "Complete a packet-analysis lab"],
  SIEM: ["Log analysis and detection rules", "Build a small incident dashboard"],
  Kotlin: ["Kotlin language foundations", "Build a type-safe Android feature"],
  "Jetpack Compose": ["Compose layouts and state", "Create a polished multi-screen app"],
};

function normalize(text) {
  return text.toLowerCase().replace(/\s+/g, " ");
}

function includesAlias(text, aliases) {
  return aliases.some((alias) => text.includes(alias));
}

function findSkillAlias(text, aliases) {
  return [...aliases].sort((a, b) => b.length - a.length).find((alias) => {
    const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escapedAlias}($|[^a-z0-9])`).test(text);
  });
}

function normalizeSkillName(name) {
  return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function extractResumeSkills(resumeText) {
  const text = normalize(String(resumeText || ""));
  return RESUME_SKILL_CATALOG
    .filter((skill) => findSkillAlias(text, skill.aliases))
    .map((skill) => skill.name);
}

export function calculateRoleMatchScore(detectedSkills, targetRole) {
  const normalizedRole = normalizeSkillName(targetRole);
  const profile = ROLE_PROFILES[targetRole] || Object.entries(ROLE_PROFILES).find(
    ([role, candidate]) =>
      normalizeSkillName(role) === normalizedRole ||
      candidate.signals.some((signal) => normalizedRole.includes(signal)),
  )?.[1];
  if (!profile) return null;

  const detected = new Set((Array.isArray(detectedSkills) ? detectedSkills : []).map(normalizeSkillName));
  const matchedCount = profile.skills.filter(([name, aliases]) => {
    if (detected.has(normalizeSkillName(name))) return true;
    return RESUME_SKILL_CATALOG.some(
      (skill) =>
        detected.has(normalizeSkillName(skill.name)) &&
        skill.aliases.some((alias) =>
          aliases.some((roleAlias) => normalizeSkillName(roleAlias) === normalizeSkillName(alias)),
        ),
    );
  }).length;
  return Math.round((matchedCount / profile.skills.length) * 100);
}

function inferRole(text, requestedRole) {
  if (requestedRole && ROLE_PROFILES[requestedRole]) return requestedRole;

  return Object.entries(ROLE_PROFILES)
    .map(([role, profile]) => {
      const signalScore = profile.signals.reduce((score, signal) => score + (text.includes(signal) ? 5 : 0), 0);
      const skillScore = profile.skills.reduce(
        (score, [, aliases]) => score + (includesAlias(text, aliases) ? 1 : 0),
        0,
      );
      return { role, score: signalScore + skillScore };
    })
    .sort((a, b) => b.score - a.score)[0].role;
}

function roadmapFor(gaps) {
  const selected = gaps.slice(0, 5);
  const phaseNames = ["Build the foundation", "Develop core capability", "Apply in projects", "Prove job readiness"];

  return phaseNames.map((title, index) => {
    const skill = selected[Math.min(index, selected.length - 1)];
    const guide = LEARNING_GUIDES[skill?.name] || [
      `Learn ${skill?.name || "role"} fundamentals`,
      `Build a portfolio-ready ${skill?.name || "capstone"} project`,
    ];

    return {
      phase: index + 1,
      title,
      duration: index === 3 ? "2 weeks" : "1–2 weeks",
      skills: index === 3 ? selected.slice(0, 3).map((item) => item.name) : [skill?.name].filter(Boolean),
      actions:
        index === 3
          ? ["Combine your priority skills in one capstone", "Document decisions and measurable outcomes", "Practice role-specific interview questions"]
          : guide,
    };
  });
}

export function buildLearningRoadmap(gaps) {
  const normalizedGaps = (Array.isArray(gaps) ? gaps : [])
    .map((gap) => (typeof gap === "string" ? { name: gap } : gap))
    .filter((gap) => gap && typeof gap.name === "string" && gap.name.trim());

  return roadmapFor(normalizedGaps);
}

export async function extractResumeText(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension === "txt") return file.text();

  if (extension === "docx") {
    const { default: mammoth } = await import("mammoth/mammoth.browser");
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return value;
  }

  if (extension === "pdf") {
    const [pdfjs, { default: pdfWorker }] = await Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;
    const document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => item.str).join(" "));
    }
    return pages.join("\n");
  }

  throw new Error("Please upload a PDF, DOCX, or TXT resume.");
}

export function analyzeResumeLocally(resumeText, requestedRole) {
  const text = normalize(resumeText);
  const targetRole = inferRole(text, requestedRole);
  const profile = ROLE_PROFILES[targetRole];
  const detectedSkills = extractResumeSkills(resumeText);
  const detectedSkillSet = new Set(detectedSkills.map(normalizeSkillName));
  const skillAssessment = profile.skills.map(([name, aliases, priority]) => ({
    name,
    priority,
    found: detectedSkillSet.has(normalizeSkillName(name)),
  }));
  const strengths = skillAssessment.filter((skill) => skill.found);
  const gaps = skillAssessment.filter((skill) => !skill.found);
  const matchScore = calculateRoleMatchScore(detectedSkills, targetRole);

  return {
    targetRole,
    matchScore,
    detectedSkills,
    summary: `Your resume demonstrates ${strengths.length} of ${skillAssessment.length} core skills expected for a ${targetRole}. Focus first on the high-priority gaps below, then prove them through one integrated project.`,
    strengths,
    gaps,
    roadmap: roadmapFor(gaps),
    analysisSource: "local",
  };
}

export function matchJobDescription(resumeText, jobDescription, requestedRole) {
  const resume = normalize(resumeText);
  const description = normalize(jobDescription);
  const targetRole = inferRole(description, requestedRole);
  const requirements = SKILL_CATALOG.flatMap(([name, aliases, priority]) => {
    const requiredTerm = findSkillAlias(description, aliases);
    if (!requiredTerm) return [];

    const resumeTerm = findSkillAlias(resume, aliases);
    return [{
      name,
      priority,
      requiredTerm,
      resumeTerm: resumeTerm || null,
      matched: Boolean(resumeTerm),
      explanation: resumeTerm
        ? `The job description asks for “${requiredTerm},” and your resume mentions “${resumeTerm}.”`
        : `The job description asks for “${requiredTerm},” but that skill was not found in your resume text.`,
    }];
  });

  return {
    targetRole,
    requirements,
    matchedCount: requirements.filter((skill) => skill.matched).length,
    matchScore: requirements.length
      ? Math.round((requirements.filter((skill) => skill.matched).length / requirements.length) * 100)
      : null,
  };
}

function isValidAnalysis(data) {
  return (
    data &&
    typeof data.targetRole === "string" &&
    typeof data.matchScore === "number" &&
    Array.isArray(data.strengths) &&
    Array.isArray(data.gaps) &&
    Array.isArray(data.roadmap)
  );
}

export async function analyzeResume(resumeText, requestedRole, fileName) {
  const endpoint = import.meta.env.VITE_RESUME_ANALYZER_URL;
  if (!endpoint) return analyzeResumeLocally(resumeText, requestedRole);

  const detectedSkills = extractResumeSkills(resumeText);
  let accessToken = null;
  try {
    accessToken = await getSupabaseAccessToken();
  } catch (error) {
    console.warn("Could not retrieve the Supabase session for resume analysis.", error);
  }
  const anonymousKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(anonymousKey && {
        apikey: anonymousKey,
        Authorization: `Bearer ${accessToken || anonymousKey}`,
      }),
    },
    body: JSON.stringify({ resumeText, requestedRole: requestedRole || null, fileName, detectedSkills }),
  });

  if (!response.ok) {
    console.warn("AI analysis failed, using local analysis", await response.text());
    return analyzeResumeLocally(resumeText, requestedRole);
  }
  const analysis = await response.json();
  if (!isValidAnalysis(analysis)) throw new Error("The AI service returned an invalid analysis.");
  const roleMatchScore = calculateRoleMatchScore(detectedSkills, analysis.targetRole);
  return {
    ...analysis,
    matchScore: roleMatchScore ?? analysis.matchScore,
    detectedSkills,
    analysisSource: "llm",
  };
}

