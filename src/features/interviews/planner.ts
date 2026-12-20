import type { JobMatchResult, SkillRequirement } from "../jobs/matcher";

export type InterviewCategory = "Role-specific" | "DSA" | "CS fundamentals" | "Project" | "Behavioural";
export interface InterviewQuestion {
  id: string; category: InterviewCategory; skill: string; difficulty: "Foundation" | "Intermediate";
  prompt: string; rubric: string[]; answer: string; coveredRubric: string[];
  confidence: number; reviewed: boolean; minutes: number;
}
export interface InterviewPlan {
  version: 1; role: string; company: string; sourceMatchId: string; sourceMatchScore: number | null;
  generatedAt: string; focusGaps: string[]; strongSignals: string[]; questions: InterviewQuestion[];
}
export interface InterviewSourceMatch {
  id: string; title: string; company: string; score: number | null;
  result: JobMatchResult; createdAt: string;
}
function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function makeQuestion(category: InterviewCategory, skill: string, prompt: string, rubric: string[], difficulty: InterviewQuestion["difficulty"] = "Foundation", minutes = 5): InterviewQuestion {
  return { id: slug(category + "-" + skill + "-" + prompt.slice(0, 28)), category, skill, prompt, rubric, difficulty, minutes, answer: "", coveredRubric: [], confidence: 3, reviewed: false };
}
function roleQuestion(item: SkillRequirement, role: string): InterviewQuestion {
  const name = item.name, key = name.toLowerCase();
  let prompt = "Explain the concepts of " + name + " that matter in a " + role + " role. Give a practical example and discuss one trade-off.";
  let rubric = ["Define the concept accurately", "Explain a practical use case", "Discuss a trade-off or limitation", "Give a concrete example"];
  if (key === "javascript") {
    prompt = "Explain the JavaScript event loop. What is the difference between the call stack, microtasks and tasks, and how would promises and setTimeout be ordered?";
    rubric = ["Explain the call stack", "Distinguish microtasks from tasks", "Describe promise and timer ordering", "Walk through a small example"];
  } else if (key === "react") {
    prompt = "A React screen fetches data and supports filters. How would you structure state and effects to handle loading, stale requests and unnecessary re-renders?";
    rubric = ["Separate source state from derived state", "Explain effect dependencies and cleanup", "Handle loading, error and empty states", "Discuss keys or memoization appropriately"];
  } else if (key === "typescript") {
    prompt = "How would you model a successful API response and an error response in TypeScript? Explain discriminated unions, narrowing and unknown versus any.";
    rubric = ["Model success and error cases", "Use a union or discriminant", "Explain safe type narrowing", "Compare unknown with any"];
  } else if (["node.js", "express", "rest api"].includes(key)) {
    prompt = "Design a REST endpoint that validates input, accesses a database and returns consistent errors. Explain how you would keep the code testable.";
    rubric = ["Validate untrusted input", "Separate route and business logic", "Handle async errors consistently", "Use appropriate HTTP status codes"];
  } else if (["sql", "postgresql", "mysql"].includes(key)) {
    prompt = "A SQL query joining two large tables is slow. How would you investigate it and decide whether to add an index or rewrite the query?";
    rubric = ["Inspect the query plan", "Consider filters and join selectivity", "Choose an index for the access pattern", "Explain index costs and verify the change"];
  } else if (["data structures", "algorithms"].includes(key)) {
    prompt = "Choose a DSA problem you solved. Explain the brute-force approach, your optimized approach, time and space complexity, and edge cases.";
    rubric = ["Describe a correct baseline", "Explain the optimization", "State time complexity", "State space complexity and edge cases"];
  } else if (key === "java") {
    prompt = "Explain how you would use interfaces, composition and exception handling to design a maintainable Java service.";
    rubric = ["Explain an interface contract", "Compare composition and inheritance", "Describe exception boundaries", "Give a concrete example"];
  } else if (key === "dbms") {
    prompt = "Explain normalization, ACID and indexing. How would you choose between normalization and denormalization for a read-heavy feature?";
    rubric = ["Explain normalization", "Describe ACID properties", "Explain index benefits and costs", "Discuss workload-driven trade-offs"];
  } else if (key === "operating systems") {
    prompt = "What is the difference between a process and a thread? Explain a race condition and how synchronization helps prevent it.";
    rubric = ["Distinguish process and thread", "Define a race condition", "Explain a synchronization primitive", "Mention deadlocks or contention"];
  } else if (key === "computer networks") {
    prompt = "Walk through what happens after a user enters a URL, from DNS resolution to receiving an HTTPS response.";
    rubric = ["Explain DNS resolution", "Describe connection setup", "Explain TLS and certificate checks", "Describe HTTP request and response"];
  } else if (key === "docker") {
    prompt = "How would you containerize a web application for production? Explain image layers, configuration, networking and one security improvement.";
    rubric = ["Describe a reproducible Dockerfile", "Keep configuration outside the image", "Explain networking or persistence", "Mention non-root execution or image minimization"];
  } else if (key === "system design") {
    prompt = "Design a simple URL shortener. Clarify requirements, define APIs and storage, then identify bottlenecks and failure cases.";
    rubric = ["Clarify requirements", "Define API and data model", "Discuss scaling or caching", "Identify a failure mode and trade-off"];
  }
  return makeQuestion("Role-specific", name, prompt, rubric, item.matched ? "Intermediate" : "Foundation", 6);
}
const CORE: InterviewQuestion[] = [
  makeQuestion("DSA", "Arrays and hash maps", "Given an array and a target, return indices of two values that add up to the target. Explain brute force, an optimized approach, complexity and edge cases.", ["Describe brute force", "Use a hash map to improve lookup", "State time and space complexity", "Cover duplicates and no-solution cases"], "Foundation", 7),
  makeQuestion("DSA", "Trees and recursion", "How would you check whether a binary tree is height-balanced? Explain the recursive information required and how to avoid repeated work.", ["Define the balance condition", "Explain a bottom-up recursive approach", "State time and space complexity", "Cover empty and one-sided trees"], "Intermediate", 7),
  makeQuestion("CS fundamentals", "OOP and design", "Explain encapsulation, abstraction, inheritance and polymorphism with one practical example. When is composition preferable to inheritance?", ["Explain all four OOP concepts", "Use one connected example", "Compare composition and inheritance", "Describe a maintainability trade-off"], "Foundation", 6),
  makeQuestion("CS fundamentals", "DBMS and transactions", "What do ACID properties protect? Describe a transaction where consistency matters and explain what can go wrong without atomicity or isolation.", ["Explain atomicity and consistency", "Explain isolation and durability", "Use a realistic transaction example", "Mention rollback or concurrency"], "Foundation", 6),
  makeQuestion("Project", "Project deep-dive", "Walk through your most technically challenging project: user problem, architecture, your contribution, a difficult decision and how you verified the result.", ["State the problem and constraints", "Explain architecture and data flow", "Separate your contribution from others", "Describe a trade-off and its reason", "Give verifiable testing or outcome evidence"], "Intermediate", 8),
  makeQuestion("Project", "Debugging and ownership", "Tell me about a difficult bug. How did you reproduce it, isolate the root cause, fix it and prevent regression?", ["Explain the observable symptom", "Describe a repeatable reproduction", "Show how you found the cause", "Explain the fix and regression check"], "Intermediate", 7),
  makeQuestion("Behavioural", "Ownership", "Tell me about a time you took ownership of an unclear or at-risk task. What did you do, what changed and what did you learn?", ["Set the situation and responsibility", "Explain specific actions", "Describe the outcome honestly", "Reflect on what you would improve"], "Foundation", 5),
  makeQuestion("Behavioural", "Learning and feedback", "Describe a time you received difficult feedback or had to learn an unfamiliar technology quickly. How did you respond and what evidence shows you improved?", ["Describe the feedback or learning gap", "Explain a concrete learning plan", "Show how feedback changed your work", "Give evidence of improvement"], "Foundation", 5),
];
export function buildInterviewPlan(match: InterviewSourceMatch): InterviewPlan {
  const skills = match.result?.skills ?? [];
  const gaps = skills.filter((item) => !item.matched && !item.preferred);
  const matched = skills.filter((item) => item.matched && !item.preferred);
  const preferred = skills.filter((item) => !item.matched && item.preferred);
  const personalized = [...gaps, ...matched, ...preferred].slice(0, 4).map((item) => roleQuestion(item, match.title));
  const questions = [...personalized, ...CORE].map((item, index) => ({ ...item, id: item.id + "-" + (index + 1) }));
  return {
    version: 1, role: match.title, company: match.company, sourceMatchId: match.id, sourceMatchScore: match.score,
    generatedAt: new Date().toISOString(), focusGaps: gaps.map((item) => item.name),
    strongSignals: matched.slice(0, 5).map((item) => item.name), questions,
  };
}
export function interviewProgress(plan: InterviewPlan): number {
  const qs = plan.questions;
  if (!qs.length) return 0;
  const answered = qs.filter((q) => q.answer.trim().length >= 20).length / qs.length;
  const reviewed = qs.filter((q) => q.reviewed).length / qs.length;
  const total = qs.reduce((sum, q) => sum + q.rubric.length, 0);
  const covered = qs.reduce((sum, q) => sum + q.coveredRubric.length, 0);
  return Math.round(answered * 45 + (total ? covered / total : 0) * 35 + reviewed * 20);
}
