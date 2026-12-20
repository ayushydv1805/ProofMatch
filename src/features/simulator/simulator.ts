import type { InterviewPlan, InterviewQuestion } from "../interviews/planner";

export type MockMode = "Mixed SDE" | "Technical" | "Behavioural";
export type MockStatus = "active" | "completed";

export interface MockQuestion {
  id: string;
  category: InterviewQuestion["category"];
  skill: string;
  difficulty: InterviewQuestion["difficulty"];
  prompt: string;
  followUpPrompt: string;
  rubric: string[];
  coveredRubric: string[];
  answer: string;
  followUpAnswer: string;
  confidence: number;
  minutes: number;
}
export interface MockSession {
  version: 1;
  id: string;
  sourcePrepId: string;
  role: string;
  company: string;
  mode: MockMode;
  durationMinutes: number;
  startedAt: string;
  endedAt: string | null;
  deadlineAt: string | null;
  paused: boolean;
  remainingSeconds: number;
  elapsedSeconds: number;
  currentIndex: number;
  status: MockStatus;
  questions: MockQuestion[];
}
export interface MockReport {
  answeredCount: number;
  totalQuestions: number;
  followUpCount: number;
  totalWords: number;
  averageConfidence: number | null;
  rubricCovered: number;
  rubricTotal: number;
  categoryBreakdown: Array<{ category: string; answered: number; total: number }>;
  elapsedSeconds: number;
  completionRate: number;
}
export interface MockHistoryItem {
  id: string;
  role: string;
  company: string;
  mode: MockMode;
  createdAt: string;
  report: MockReport;
  session: MockSession;
}
export interface PrepSummary {
  id: string;
  role: string;
  company: string;
  plan: InterviewPlan;
  createdAt: string;
}

function followUp(question: InterviewQuestion): string {
  switch (question.category) {
    case "DSA":
      return "Now test your approach: what is the time and space complexity, which edge case is easiest to miss, and how would you improve the solution if the input became very large?";
    case "CS fundamentals":
      return "Take the same concept one level deeper. What can fail under concurrency or at larger scale, and how would you diagnose that failure?";
    case "Role-specific":
      return "What trade-off did you make or would you make here? Describe one realistic failure case and how you would test or debug it.";
    case "Project":
      return "What part did you personally own? What evidence would you show to prove the result, and what would you change with another week?";
    case "Behavioural":
      return "What would you do differently now? How did you know your actions helped, and what did you learn that changed your next decision?";
  }
}

function eligible(question: InterviewQuestion, mode: MockMode): boolean {
  if (mode === "Mixed SDE") return true;
  if (mode === "Technical") return question.category !== "Behavioural";
  return question.category === "Behavioural" || question.category === "Project";
}
function shuffled<T>(values: T[]): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}
export function buildMockSession(prep: PrepSummary, mode: MockMode, durationMinutes: number): MockSession {
  const targetCount = durationMinutes === 15 ? 4 : durationMinutes === 30 ? 7 : 10;
  const candidates = prep.plan.questions.filter((question) => eligible(question, mode));
  const fallback = prep.plan.questions.filter((question) => !eligible(question, mode));
  const selected = shuffled([...shuffled(candidates), ...shuffled(fallback)]).slice(0, targetCount);
  const startedAt = new Date().toISOString();
  const remainingSeconds = durationMinutes * 60;
  return {
    version: 1,
    id: crypto.randomUUID(),
    sourcePrepId: prep.id,
    role: prep.role,
    company: prep.company,
    mode,
    durationMinutes,
    startedAt,
    endedAt: null,
    deadlineAt: new Date(Date.now() + remainingSeconds * 1000).toISOString(),
    paused: false,
    remainingSeconds,
    elapsedSeconds: 0,
    currentIndex: 0,
    status: "active",
    questions: selected.map((question, index) => ({
      id: question.id + "-mock-" + String(index + 1),
      category: question.category,
      skill: question.skill,
      difficulty: question.difficulty,
      prompt: question.prompt,
      followUpPrompt: followUp(question),
      rubric: question.rubric,
      coveredRubric: [],
      answer: "",
      followUpAnswer: "",
      confidence: 3,
      minutes: question.minutes,
    })),
  };
}

export function secondsRemaining(session: MockSession, now = Date.now()): number {
  if (session.status === "completed" || session.paused || !session.deadlineAt) return Math.max(0, session.remainingSeconds);
  return Math.max(0, Math.ceil((Date.parse(session.deadlineAt) - now) / 1000));
}
export function buildMockReport(session: MockSession): MockReport {
  const questions = session.questions;
  const answered = questions.filter((question) => question.answer.trim().split(/\s+/).filter(Boolean).length >= 12);
  const followUps = questions.filter((question) => question.followUpAnswer.trim().split(/\s+/).filter(Boolean).length >= 8);
  const confidenceValues = questions.filter((question) => question.answer.trim().length > 0).map((question) => question.confidence);
  const rubricTotal = questions.reduce((sum, question) => sum + question.rubric.length, 0);
  const rubricCovered = questions.reduce((sum, question) => sum + question.coveredRubric.length, 0);
  const categories = [...new Set(questions.map((question) => question.category))];
  return {
    answeredCount: answered.length,
    totalQuestions: questions.length,
    followUpCount: followUps.length,
    totalWords: questions.reduce((sum, question) => sum + (question.answer.trim() ? question.answer.trim().split(/\s+/).filter(Boolean).length : 0) + (question.followUpAnswer.trim() ? question.followUpAnswer.trim().split(/\s+/).filter(Boolean).length : 0), 0),
    averageConfidence: confidenceValues.length ? Math.round((confidenceValues.reduce((sum, value) => sum + value, 0) / confidenceValues.length) * 10) / 10 : null,
    rubricCovered,
    rubricTotal,
    categoryBreakdown: categories.map((category) => {
      const items = questions.filter((question) => question.category === category);
      return { category, answered: items.filter((question) => question.answer.trim().split(/\s+/).filter(Boolean).length >= 12).length, total: items.length };
    }),
    elapsedSeconds: session.elapsedSeconds,
    completionRate: questions.length ? Math.round((answered.length / questions.length) * 100) : 0,
  };
}
