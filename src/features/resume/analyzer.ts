export type ResumeSectionKey =
  | "summary" | "education" | "experience" | "projects"
  | "skills" | "certifications" | "achievements";
export type ResumeStatus = "good" | "attention" | "missing";
export interface ResumeSection { key: ResumeSectionKey; label: string; found: boolean; lineCount: number; preview: string; }
export interface ResumeContact { name: string | null; email: string | null; phone: string | null; linkedin: string | null; website: string | null; }
export interface ResumeCheck { id: string; title: string; status: ResumeStatus; detail: string; recommendation: string; }
export interface ScoreItem { label: string; score: number; max: number; detail: string; }
export interface ResumeAnalysis {
  score: number; scoreLabel: string; wordCount: number; pageCount: number;
  bulletCount: number; quantifiedBulletCount: number; actionBulletCount: number;
  skills: string[]; contact: ResumeContact; sections: ResumeSection[];
  checks: ResumeCheck[]; breakdown: ScoreItem[]; strengths: string[];
  priorities: string[]; warnings: string[]; analyzedAt: string; sourceFormat: "PDF" | "DOCX";
}

const SECTION_DEFINITIONS: Array<{ key: ResumeSectionKey; label: string; aliases: string[] }> = [
  { key: "summary", label: "Summary", aliases: ["summary", "professional summary", "profile", "personal profile", "career objective", "objective", "about me"] },
  { key: "education", label: "Education", aliases: ["education", "academic background", "academic qualifications", "qualification", "qualifications"] },
  { key: "experience", label: "Experience", aliases: ["experience", "work experience", "professional experience", "employment history", "internship", "internships", "internship experience", "work history"] },
  { key: "projects", label: "Projects", aliases: ["projects", "personal projects", "academic projects", "key projects", "project experience"] },
  { key: "skills", label: "Skills", aliases: ["skills", "technical skills", "core skills", "technical competencies", "technologies", "tech stack", "key skills"] },
  { key: "certifications", label: "Certifications", aliases: ["certifications", "certificates", "licenses", "courses", "training"] },
  { key: "achievements", label: "Achievements", aliases: ["achievements", "awards", "accomplishments", "honors", "honours", "recognition"] },
];
const TECH_SKILLS = [
  "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "C", "Go", "Rust", "Kotlin", "Swift",
  "HTML", "CSS", "React", "Next.js", "Angular", "Vue", "Node.js", "Express", "Spring Boot",
  "Tailwind CSS", "Bootstrap", "REST API", "GraphQL", "PostgreSQL", "MySQL", "MongoDB", "SQLite",
  "Redis", "Supabase", "Firebase", "SQL", "Git", "GitHub", "Docker", "Kubernetes", "AWS", "Azure",
  "Google Cloud", "Linux", "Figma", "Jest", "Vitest", "Playwright", "Cypress", "Vite", "Webpack",
  "Data Structures", "Algorithms", "OOP", "Object Oriented Programming", "DBMS", "Operating Systems",
  "Computer Networks", "Machine Learning", "Pandas", "NumPy", "TensorFlow", "PyTorch", "Power BI",
  "Tableau", "Excel", "Agile", "Scrum", "CI/CD", "Postman", "Prisma", "Drizzle", "Mongoose",
];
const ACTION_VERBS = new Set([
  "built", "created", "developed", "designed", "implemented", "engineered", "delivered",
  "improved", "optimized", "automated", "led", "launched", "deployed", "integrated",
  "reduced", "increased", "resolved", "refactored", "tested", "maintained", "migrated",
  "collaborated", "managed", "analyzed", "analysed", "architected", "configured",
  "streamlined", "accelerated", "initiated", "established", "secured", "documented",
  "contributed", "mentored", "coordinated", "restructured", "standardized", "standardised",
]);
const BULLET_PREFIX = /^\s*(?:[•●▪◦‣*–—-]|\d+[.)])\s+/;
const METRIC_PATTERN = /(?:\b\d+(?:\.\d+)?\s?%|\b\d+(?:\.\d+)?\s?(?:x|×)|(?:₹|\$|€)\s?\d|\b\d+\s?(?:users|customers|requests|teams|projects|hours|days|weeks|months|records|tests|endpoints|students)\b)/i;

function cleanLine(line: string): string {
  return line.replace(/\u00a0/g, " ").replace(/[\t ]+/g, " ").trim();
}
function headingKey(line: string): ResumeSectionKey | null {
  const normalized = cleanLine(line).replace(/^[#\s]+/, "").replace(/[:|]+$/, "").replace(/[–—-]+$/, "").trim().toLowerCase();
  const match = SECTION_DEFINITIONS.find((definition) => definition.aliases.includes(normalized));
  return match?.key ?? null;
}
function getSectionContent(lines: string[]): Record<ResumeSectionKey, string[]> {
  const result: Record<ResumeSectionKey, string[]> = {
    summary: [], education: [], experience: [], projects: [], skills: [], certifications: [], achievements: [],
  };
  let active: ResumeSectionKey | null = null;
  for (const line of lines) {
    const key = headingKey(line);
    if (key) { active = key; continue; }
    if (active) result[active].push(line);
  }
  return result;
}
function findContact(text: string, lines: string[]): ResumeContact {
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? null;
  const phoneCandidates = text.match(/(?:\+?\d[\d\s().-]{7,}\d)/g) ?? [];
  const phone = phoneCandidates.map((value) => ({ value: value.trim(), digits: value.replace(/\D/g, "") }))
    .find((item) => item.digits.length >= 10 && item.digits.length <= 13)?.value ?? null;
  const linkedin = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-z0-9_%/-]+/i)?.[0] ?? null;
  const website = text.match(/(?:https?:\/\/)?(?:www\.)?(?:github\.com|portfolio\.[a-z.]+|[a-z0-9-]+\.dev)(?:\/[a-z0-9_./-]*)?/i)?.[0] ?? null;
  const candidateLine = lines.slice(0, 5).find((line) => {
    if (!line || line.length > 55 || line.includes("@") || /https?:|linkedin|github|resume|curriculum vitae/i.test(line)) return false;
    const words = line.split(/\s+/);
    return words.length >= 2 && words.length <= 4 && /^[\p{L}][\p{L}'’.-]*(?:\s+[\p{L}][\p{L}'’.-]*){1,3}$/u.test(line);
  });
  return {
    name: candidateLine ?? null, email,
    phone: phone ? phone.replace(/\s+/g, " ") : null,
    linkedin: linkedin ? linkedin.replace(/^https?:\/\//i, "").replace(/\/$/, "") : null,
    website: website ? website.replace(/^https?:\/\//i, "").replace(/\/$/, "") : null,
  };
}
function findSkills(text: string): string[] {
  const lower = text.toLowerCase();
  return TECH_SKILLS.filter((skill) => {
    const escaped = skill.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
    const pattern = "(^|[^a-z0-9+#])" + escaped.toLowerCase() + "($|[^a-z0-9+#])";
    return new RegExp(pattern, "i").test(lower);
  });
}
function makeSectionList(content: Record<ResumeSectionKey, string[]>): ResumeSection[] {
  return SECTION_DEFINITIONS.map((definition) => {
    const lines = content[definition.key].map(cleanLine).filter(Boolean);
    return { key: definition.key, label: definition.label, found: lines.length > 0, lineCount: lines.length, preview: lines.slice(0, 3).join(" ").slice(0, 190) };
  });
}
function makeCheck(id: string, title: string, status: ResumeStatus, detail: string, recommendation: string): ResumeCheck {
  return { id, title, status, detail, recommendation };
}

export function analyzeResume(rawText: string, sourceFormat: "PDF" | "DOCX", pageCount: number, extractionWarnings: string[] = []): ResumeAnalysis {
  const text = rawText.replace(/\r/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ");
  const lines = text.split("\n").map(cleanLine).filter(Boolean);
  const words = text.match(/[\p{L}\p{N}+#.%-]+/gu) ?? [];
  const wordCount = words.length;
  const content = getSectionContent(lines);
  const sections = makeSectionList(content);
  const contact = findContact(text, lines);
  const skills = findSkills(text);
  const bulletLines = lines.filter((line) => BULLET_PREFIX.test(line));
  const quantifiedBulletCount = bulletLines.filter((line) => METRIC_PATTERN.test(line)).length;
  const actionBulletCount = bulletLines.filter((line) => {
    const firstWord = line.replace(BULLET_PREFIX, "").split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "");
    return firstWord ? ACTION_VERBS.has(firstWord) : false;
  }).length;
  const sectionFound = (key: ResumeSectionKey) => sections.find((section) => section.key === key)?.found ?? false;
  const linked = Boolean(contact.linkedin || contact.website);
  const structureScore = (sectionFound("education") ? 9 : 0) + (sectionFound("skills") ? 8 : 0) +
    (sectionFound("projects") ? 8 : 0) + (sectionFound("experience") ? 7 : 0);
  const contactScore = (contact.email ? 10 : 0) + (contact.phone ? 5 : 0) + (linked ? 3 : 0);
  const lengthScore = wordCount >= 220 && wordCount <= 900 ? 7 : wordCount >= 140 && wordCount <= 1100 ? 4 : 1;
  const summaryScore = sectionFound("summary") ? 5 : 0;
  const bulletScore = bulletLines.length >= 4 ? 3 : bulletLines.length >= 1 ? 2 : 0;
  const actionScore = bulletLines.length === 0 ? 0 : Math.round((actionBulletCount / bulletLines.length) * 10);
  const quantifiedScore = bulletLines.length === 0 ? 0 : Math.round((quantifiedBulletCount / bulletLines.length) * 10);
  const skillsScore = skills.length >= 8 ? 15 : skills.length >= 5 ? 12 : skills.length >= 3 ? 9 : skills.length >= 1 ? 5 : 0;
  const score = Math.max(0, Math.min(100, contactScore + structureScore + lengthScore + summaryScore + bulletScore + actionScore + quantifiedScore + skillsScore));

  const checks: ResumeCheck[] = [
    makeCheck("contact", "Contact information", contact.email && contact.phone ? "good" : "attention",
      contact.email && contact.phone ? "Email address and phone number were found." : "Found " + ([contact.email && "email", contact.phone && "phone"].filter(Boolean).join(" and ") || "neither an email nor a phone number") + ".",
      "Keep a professional email address and a reachable phone number near the top of the document."),
    makeCheck("structure", "Standard resume sections", structureScore >= 25 ? "good" : structureScore >= 15 ? "attention" : "missing",
      sections.filter((section) => section.found).length + " of " + sections.length + " common section headings were recognized.",
      "Use straightforward headings such as Education, Experience, Projects and Skills so parsers and reviewers can scan the document."),
    makeCheck("projects", "Project evidence", sectionFound("projects") ? "good" : "missing",
      sectionFound("projects") ? content.projects.filter(Boolean).length + " non-empty lines were found in the Projects section." : "No clearly labelled Projects section was detected.",
      "Add two or three relevant projects with your role, technologies, what you built and the result."),
    makeCheck("skills", "Technical skills", skills.length >= 5 ? "good" : skills.length > 0 ? "attention" : "missing",
      skills.length ? skills.length + " recognizable technical skills were detected." : "No skills from the built-in technical vocabulary were recognized.",
      "Group relevant tools and technologies in a dedicated Skills section. Only include skills you can confidently discuss."),
    makeCheck("action", "Action-led bullet points", bulletLines.length > 0 && actionBulletCount / Math.max(1, bulletLines.length) >= 0.35 ? "good" : bulletLines.length > 0 ? "attention" : "missing",
      actionBulletCount + " of " + bulletLines.length + " detected bullet points begin with a clear action verb.",
      "Start project and experience bullets with precise verbs such as Built, Designed, Automated, Tested or Deployed."),
    makeCheck("impact", "Measurable impact", quantifiedBulletCount > 0 ? "good" : "attention",
      quantifiedBulletCount + " of " + bulletLines.length + " detected bullet points contain a measurable result or scale.",
      "Where you have real evidence, add truthful numbers: users, response time, records processed, test coverage or time saved."),
    makeCheck("length", "Content length", wordCount >= 220 && wordCount <= 900 ? "good" : "attention",
      wordCount + " words were extracted from the document.",
      wordCount < 220 ? "The extracted resume is quite short. Add specific project, education and experience detail where relevant."
        : wordCount > 900 ? "Consider removing repeated or low-relevance content and keeping the most useful evidence."
          : "Keep the content focused on evidence that supports the roles you want."),
    makeCheck("links", "Professional links", linked ? "good" : "attention",
      linked ? "A LinkedIn, GitHub or portfolio link was detected." : "No LinkedIn, GitHub or portfolio link was recognized.",
      "Add a working LinkedIn profile and, for software roles, a GitHub or portfolio link with projects you can explain."),
    makeCheck("readability", "Machine-readable text", wordCount >= 80 ? "good" : "missing",
      wordCount >= 80 ? "Text was extracted successfully in the browser." : "Very little text was extracted. The PDF may be image-only or scanned.",
      "Use a text-based PDF or DOCX. Scanned image resumes need OCR, which this privacy-first version does not run."),
  ];
  const breakdown: ScoreItem[] = [
    { label: "Contact & links", score: contactScore, max: 18, detail: "Email, phone and a professional profile link." },
    { label: "Resume structure", score: structureScore, max: 32, detail: "Education, skills, projects and experience headings." },
    { label: "Content depth", score: lengthScore + summaryScore + bulletScore, max: 15, detail: "Useful length, summary and scannable bullet points." },
    { label: "Impact writing", score: actionScore + quantifiedScore, max: 20, detail: "Action-led bullets and measurable outcomes." },
    { label: "Technical evidence", score: skillsScore, max: 15, detail: "Recognizable technical skills listed in the document." },
  ];
  const strengths: string[] = [];
  const priorities: string[] = [];
  if (contact.email) strengths.push("A professional email address is present.");
  if (contact.phone) strengths.push("A phone number is available for contact.");
  if (sectionFound("projects")) strengths.push("A dedicated Projects section gives reviewers a place to assess practical work.");
  if (sectionFound("education")) strengths.push("Education is clearly separated from the rest of the resume.");
  if (skills.length >= 5) strengths.push(skills.length + " technical skills were recognized in the resume text.");
  if (actionBulletCount >= 2) strengths.push("Several bullets start with action-oriented language.");
  if (quantifiedBulletCount > 0) strengths.push("At least one bullet includes a measurable result or scale.");
  if (!contact.email) priorities.push("Add a professional email address in the contact header.");
  if (!contact.phone) priorities.push("Add a reachable phone number.");
  if (!sectionFound("projects")) priorities.push("Create a clearly labelled Projects section with relevant work and technologies.");
  if (!sectionFound("skills") || skills.length < 5) priorities.push("Make your relevant technical skills easy to find in a dedicated section.");
  if (bulletLines.length > 0 && actionBulletCount / Math.max(1, bulletLines.length) < 0.35) priorities.push("Rewrite bullets to begin with clear action verbs.");
  if (quantifiedBulletCount === 0) priorities.push("Add truthful measurable outcomes to selected project or experience bullets.");
  if (wordCount < 220) priorities.push("Add enough specific detail to show the scope of your work.");
  if (wordCount > 900) priorities.push("Tighten repeated or low-relevance content.");
  if (!contact.linkedin && !contact.website) priorities.push("Add a LinkedIn, GitHub or portfolio link.");
  if (!strengths.length) strengths.push("The document text was extracted and is ready for review.");
  if (!priorities.length) priorities.push("Keep the resume tailored to each role and check that every claim is accurate.");
  const scoreLabel = score >= 85 ? "Strong foundation" : score >= 70 ? "Promising foundation" : score >= 50 ? "Worth refining" : "Needs a focused revision";
  const warnings = [...extractionWarnings];
  if (wordCount < 80) warnings.push("Text extraction returned very little content. If this is a scanned PDF, this version does not perform OCR.");
  if (pageCount > 2) warnings.push("The document has more than two pages. Check whether all content is relevant to your target role.");
  if (pageCount === 0) warnings.push("Page count was unavailable for this document.");
  return {
    score, scoreLabel, wordCount, pageCount, bulletCount: bulletLines.length,
    quantifiedBulletCount, actionBulletCount, skills, contact, sections, checks, breakdown,
    strengths, priorities: priorities.slice(0, 5), warnings, analyzedAt: new Date().toISOString(), sourceFormat,
  };
}
