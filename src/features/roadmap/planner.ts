import type { JobMatchResult, SkillRequirement } from "../jobs/matcher";

export interface RoadmapTask {
  id: string;
  week: number;
  phase: string;
  skill: string;
  title: string;
  description: string;
  deliverable: string;
  estimatedHours: number;
  completed: boolean;
}

export interface RoadmapPlan {
  version: 1;
  role: string;
  company: string;
  sourceMatchScore: number | null;
  goal: string;
  summary: string;
  focusSkills: string[];
  laterSkills: string[];
  projectTitle: string;
  projectBrief: string;
  estimatedHours: number;
  tasks: RoadmapTask[];
  generatedAt: string;
}

export interface RoadmapSourceMatch {
  id: string;
  title: string;
  company: string;
  score: number | null;
  resumeName: string;
  result: JobMatchResult;
  createdAt: string;
}

type Lesson = { foundation: string; exercise: string; deliverable: string };

const LESSONS: Record<string, Lesson> = {
  "JavaScript": {
    foundation: "Study scope, closures, objects, array methods, promises, async/await, modules and error handling. Write small examples instead of only watching tutorials.",
    exercise: "Build a small async data explorer: fetch a public JSON dataset, filter and sort it, handle loading/error/empty states, and keep the logic in reusable functions.",
    deliverable: "A working repository with 5 small examples and a README explaining async flow and edge cases.",
  },
  "TypeScript": {
    foundation: "Practise primitive and union types, interfaces, generics, narrowing, utility types and typing API responses. Learn when to use unknown instead of any.",
    exercise: "Convert one existing JavaScript feature to TypeScript. Type the data model, component props, API response and error paths without using any.",
    deliverable: "A TypeScript feature with strict types and no unexplained any values.",
  },
  "React": {
    foundation: "Review component composition, props, state, effects, controlled forms, keys, memoization and lifting state. Understand why effects should synchronize with external systems.",
    exercise: "Build a searchable list with filters, sorting, pagination and a detail panel. Add loading, empty and error states.",
    deliverable: "A responsive React feature with reusable components and a short explanation of its state flow.",
  },
  "Next.js": {
    foundation: "Learn the App Router, layouts, server and client components, route handlers, data fetching, caching and environment-variable boundaries.",
    exercise: "Create a small role tracker with a listing page, detail route and a server-side form/action appropriate to the project.",
    deliverable: "A deployed Next.js mini-app with route structure and server/client responsibilities documented.",
  },
  "Node.js": {
    foundation: "Study the event loop, modules, asynchronous I/O, streams, environment configuration, process errors and safe input handling.",
    exercise: "Build a Node service that validates incoming data, handles async operations and returns consistent success and error responses.",
    deliverable: "A runnable service with clear configuration, validation and request examples.",
  },
  "Express": {
    foundation: "Learn routing, middleware order, request validation, centralized error handling, authentication boundaries and API versioning.",
    exercise: "Create a REST API with create/read/update/delete routes, validation and consistent error responses.",
    deliverable: "An API collection plus tests for success, invalid input, missing resources and server errors.",
  },
  "Java": {
    foundation: "Revise classes, interfaces, collections, generics, exceptions, streams, immutability and object-oriented design principles.",
    exercise: "Implement a small service layer for a task or application tracker using clear domain classes, interfaces and unit tests.",
    deliverable: "A Java project with model/service separation and tests for normal and edge cases.",
  },
  "Python": {
    foundation: "Study functions, collections, comprehensions, modules, exceptions, typing, virtual environments and file/API handling.",
    exercise: "Build a command-line data processor that validates records, groups them, reports useful statistics and handles malformed input.",
    deliverable: "A typed Python mini-project with sample input, output and error cases.",
  },
  "SQL": {
    foundation: "Practise SELECT, joins, grouping, subqueries, CTEs, window functions, constraints and indexes. Learn to read EXPLAIN output.",
    exercise: "Design a small relational dataset and answer 12 realistic questions using joins, aggregations and window functions.",
    deliverable: "A schema file and a query notebook with expected results and explanations.",
  },
  "PostgreSQL": {
    foundation: "Study relational modelling, primary/foreign keys, constraints, indexes, transactions, isolation and query plans.",
    exercise: "Create a normalized schema for applications or tasks. Add constraints, useful indexes and queries for search and reporting.",
    deliverable: "A migration and seed script with documented query choices and constraints.",
  },
  "MongoDB": {
    foundation: "Understand documents, embedding vs referencing, indexes, aggregation pipelines, validation and pagination.",
    exercise: "Model a small activity tracker and build aggregation queries for weekly summaries and category breakdowns.",
    deliverable: "A documented document model, indexes and aggregation examples.",
  },
  "REST API": {
    foundation: "Learn resources, HTTP methods, status codes, idempotency, pagination, filtering, validation and API error design.",
    exercise: "Design and implement a versioned API for a small tracker. Include pagination, validation and predictable error responses.",
    deliverable: "An API specification and a tested collection of representative requests.",
  },
  "Docker": {
    foundation: "Learn images vs containers, Dockerfiles, layers, ports, volumes, environment variables, networking and multi-stage builds.",
    exercise: "Containerize a small app and its local database. Use a non-root runtime user and document the run commands.",
    deliverable: "A reproducible Docker setup with a concise setup guide.",
  },
  "AWS": {
    foundation: "Map core cloud concepts: IAM least privilege, compute, object storage, networking, managed databases, monitoring and cost controls.",
    exercise: "Deploy a small demo using a beginner-friendly AWS architecture. Document permissions, network boundaries, logs and cleanup.",
    deliverable: "An architecture diagram and deployment notes; remove unused resources after the exercise.",
  },
  "Data Structures": {
    foundation: "Revise arrays, linked lists, stacks, queues, trees, heaps, hash maps and graph representations. State the time and space complexity of each.",
    exercise: "Solve 6 problems across arrays, hash maps, stacks and trees. For each, write a brute-force idea before improving it.",
    deliverable: "A clean DSA practice folder with solutions, complexity notes and edge-case tests.",
  },
  "Algorithms": {
    foundation: "Practise two pointers, sliding window, binary search, recursion, sorting, BFS/DFS and introductory dynamic programming.",
    exercise: "Solve 6 problems and compare brute-force and optimized approaches. Explain why the complexity changes.",
    deliverable: "Six reviewed solutions with dry runs and time/space analysis.",
  },
  "Object Oriented Programming": {
    foundation: "Revise encapsulation, abstraction, inheritance, polymorphism, interfaces, composition and SOLID principles.",
    exercise: "Model a small booking or inventory domain. Use interfaces and composition, and explain why each class owns its behaviour.",
    deliverable: "A class diagram and a runnable example with focused unit tests.",
  },
  "DBMS": {
    foundation: "Study normalization, keys, joins, transactions, ACID, indexes, isolation levels and common relational design trade-offs.",
    exercise: "Design a normalized schema for a real workflow. Add constraints and write queries for reporting and updates.",
    deliverable: "An ER diagram, schema and a set of tested SQL queries.",
  },
  "Operating Systems": {
    foundation: "Revise processes vs threads, scheduling, synchronization, deadlocks, virtual memory, paging and file systems.",
    exercise: "Implement or simulate a CPU scheduling or producer-consumer example and explain the trade-offs.",
    deliverable: "A short lab with diagrams, sample output and complexity or scheduling notes.",
  },
  "Computer Networks": {
    foundation: "Study TCP vs UDP, DNS, HTTP/HTTPS, TLS, IP addressing, routing, sockets and common latency causes.",
    exercise: "Trace one browser request from DNS lookup through TLS and HTTP response. Build a tiny client/server socket demo.",
    deliverable: "A request-flow diagram and working network example.",
  },
  "System Design": {
    foundation: "Learn requirements, APIs, data modelling, caching, queues, consistency, availability and observability at a beginner system-design level.",
    exercise: "Design a URL shortener or job tracker. Estimate traffic, define APIs and identify the first bottlenecks.",
    deliverable: "A one-page architecture with trade-offs and failure scenarios.",
  },
  "Jest": {
    foundation: "Study test structure, matchers, mocks, setup/teardown, async tests and coverage. Prefer behaviour-focused assertions.",
    exercise: "Add unit tests for validation, filtering and error paths in an existing feature. Mock only external boundaries.",
    deliverable: "A test suite with meaningful assertions and a short coverage note.",
  },
  "Unit Testing": {
    foundation: "Learn arrange/act/assert, test boundaries, deterministic tests, fixtures, isolation and the difference between unit and integration tests.",
    exercise: "Test a business-logic module for normal values, boundary values and invalid input.",
    deliverable: "A small suite that documents expected behaviour and edge cases.",
  },
  "Git": {
    foundation: "Practise commits, branches, merges, rebases, resolving conflicts, tags and inspecting history with diff/log.",
    exercise: "Create a feature branch, make focused commits, open a pull request and resolve a deliberate small conflict.",
    deliverable: "A clean branch history and a pull request description explaining the change.",
  },
  "GitHub": {
    foundation: "Learn repositories, issues, pull requests, reviews, branch protection, Actions and release notes.",
    exercise: "Set up a basic CI workflow that runs lint/type checks/tests on a pull request and document contribution steps.",
    deliverable: "A repository with a passing CI check and a useful README.",
  },
  "Machine Learning": {
    foundation: "Understand train/validation/test splits, leakage, baseline models, features, metrics and overfitting before selecting algorithms.",
    exercise: "Train a small baseline on a public tabular dataset. Compare it with one improved model using a suitable metric.",
    deliverable: "A reproducible notebook with evaluation, limitations and no unsupported performance claims.",
  },
  "Flutter": {
    foundation: "Study widgets, layout, state, navigation, async data, forms and platform-specific permissions.",
    exercise: "Build a small multi-screen tracker with form validation, local state and one reusable widget.",
    deliverable: "A runnable Flutter demo with screenshots and setup notes.",
  },
};

function fallbackLesson(skill: SkillRequirement): Lesson {
  const byCategory: Record<string, Lesson> = {
    "Frontend": {
      foundation: "Study the core syntax, component or browser concepts, accessibility basics and responsive behaviour for this technology.",
      exercise: "Build one small interactive feature with validation, loading and error states using this skill.",
      deliverable: "A working UI feature with keyboard support and a short README.",
    },
    "Backend": {
      foundation: "Study core runtime concepts, request lifecycles, validation, error handling and secure input processing.",
      exercise: "Build a small API endpoint using this skill, including validation and predictable error responses.",
      deliverable: "A tested endpoint with example requests and documented behaviour.",
    },
    "Database": {
      foundation: "Study data modelling, constraints, indexes, query patterns and transaction behaviour for this technology.",
      exercise: "Model a realistic workflow, add constraints and write queries for retrieval and reporting.",
      deliverable: "A schema or data model with sample queries and documented trade-offs.",
    },
    "Cloud & DevOps": {
      foundation: "Study deployment concepts, permissions, configuration, monitoring, reliability and cost awareness.",
      exercise: "Deploy a minimal demo using this technology and document the configuration and rollback steps.",
      deliverable: "A reproducible deployment guide and basic monitoring evidence.",
    },
    "Computer science": {
      foundation: "Study the fundamental concepts, terminology, complexity or design trade-offs behind this requirement.",
      exercise: "Solve a practical problem or implement a small simulator that demonstrates the concept.",
      deliverable: "A working example with a dry run and complexity or trade-off notes.",
    },
    "Testing": {
      foundation: "Study test levels, assertions, fixtures, isolation, mocks and how this tool fits into a delivery pipeline.",
      exercise: "Write tests for a real feature, including normal, boundary and error cases.",
      deliverable: "A repeatable test suite with meaningful assertions.",
    },
    "Data & AI": {
      foundation: "Study data preparation, assumptions, evaluation metrics and the limits of the technique or tool.",
      exercise: "Build a small analysis using a public or synthetic dataset and explain every metric you report.",
      deliverable: "A reproducible notebook or dashboard with a limitations section.",
    },
    "Tools": {
      foundation: "Learn the everyday workflow, collaboration conventions, configuration and common failure modes.",
      exercise: "Use the tool in a small team-style workflow and record the commands or steps you used.",
      deliverable: "A documented workflow with a concrete output.",
    },
    "Mobile": {
      foundation: "Study the platform lifecycle, navigation, state, permissions, accessibility and local data handling.",
      exercise: "Build a small screen or feature with a form, navigation and an offline-friendly state.",
      deliverable: "A runnable feature with screenshots and setup notes.",
    },
  };
  return LESSONS[skill.name] ?? byCategory[skill.category] ?? byCategory["Computer science"];
}

function projectFor(category: string, role: string): { title: string; brief: string } {
  const roleName = role || "your target role";
  const projects: Record<string, { title: string; brief: string }> = {
    "Frontend": {
      title: "Accessible opportunity tracker",
      brief: "Build a responsive dashboard for tracking applications, deadlines and follow-ups. Include search, filters, keyboard access, useful empty states and a clean mobile layout.",
    },
    "Backend": {
      title: "Reliable application-tracking API",
      brief: "Build a small API for applications, contacts and follow-ups. Add validation, pagination, consistent errors, logging and tests. Explain the API contract and failure cases.",
    },
    "Database": {
      title: "Career data workspace",
      brief: "Design a normalized database for applications and follow-ups. Add constraints, indexes and reporting queries, then connect it to a small interface or API.",
    },
    "Cloud & DevOps": {
      title: "Production-ready deployment lab",
      brief: "Package a small full-stack app, configure safe environment variables, set up a CI check, add a health check and document rollback and cleanup.",
    },
    "Computer science": {
      title: "Problem-solving evidence lab",
      brief: "Create a small library or visualizer that demonstrates important data structures and algorithms, with dry runs, edge-case tests and complexity notes.",
    },
    "Testing": {
      title: "Quality-first web workflow",
      brief: "Take a small web feature and add unit, integration and browser-level tests. Cover empty, invalid, slow and failure states, then run the suite in CI.",
    },
    "Data & AI": {
      title: "Opportunity insights dashboard",
      brief: "Use a public or synthetic dataset to create clear metrics and filters. Document the data, assumptions, evaluation method and limitations; do not overstate conclusions.",
    },
    "Tools": {
      title: "Team-ready engineering repository",
      brief: "Create a project with focused branches, pull-request templates, automated checks, issue tracking, contribution guidance and useful release notes.",
    },
    "Mobile": {
      title: "Offline-first opportunity companion",
      brief: "Build a mobile tracker that lets users save applications, notes and reminders locally, then handles connection loss and sync states clearly.",
    },
  };
  const picked = projects[category] ?? projects["Computer science"];
  return { title: picked.title + " for " + roleName, brief: picked.brief };
}

function makeTask(
  id: string, week: number, phase: string, skill: string, title: string,
  description: string, deliverable: string, estimatedHours: number,
): RoadmapTask {
  return { id, week, phase, skill, title, description, deliverable, estimatedHours, completed: false };
}

export function buildRoadmap(match: RoadmapSourceMatch): RoadmapPlan {
  const gaps = match.result.skills.filter((skill) => !skill.matched);
  const orderedGaps = [
    ...gaps.filter((skill) => !skill.preferred),
    ...gaps.filter((skill) => skill.preferred),
  ];
  const selected = orderedGaps.slice(0, 5);
  const matchedFallback = match.result.skills.filter((skill) => skill.matched).slice(0, 3);
  const focus = selected.length ? selected : matchedFallback;
  const focusSkills = focus.map((skill) => skill.name);
  if (!focusSkills.length) focusSkills.push("Software engineering fundamentals");

  const mainCategory = focus[0]?.category ?? "Computer science";
  const project = projectFor(mainCategory, match.title);
  const tasks: RoadmapTask[] = [];

  focus.forEach((skill, index) => {
    const lesson = fallbackLesson(skill);
    tasks.push(makeTask(
      "w1-" + index + "-" + skill.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      1, "Learn", skill.name, "Build the foundation: " + skill.name,
      lesson.foundation,
      lesson.deliverable,
      1.5,
    ));
  });

  focus.forEach((skill, index) => {
    const lesson = fallbackLesson(skill);
    tasks.push(makeTask(
      "w2-" + index + "-" + skill.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      2, "Practise", skill.name, "Apply " + skill.name + " in a focused exercise",
      lesson.exercise,
      lesson.deliverable,
      1.5,
    ));
  });

  tasks.push(
    makeTask("w3-scope",3,"Plan","Portfolio project","Define the project scope and architecture",
      project.brief + " Write a one-page scope, user flow, data model and milestone list before coding.",
      "A short project brief, architecture sketch and prioritised backlog.",1.5),
    makeTask("w3-build",3,"Build",focusSkills.join(", "),"Build the core workflow using your focus skills",
      "Implement the smallest end-to-end workflow. Use " + focusSkills.slice(0,3).join(", ") + " where relevant; keep the code readable and commit in small steps.",
      "A working vertical slice with source code and a short demo.",3),
    makeTask("w3-evidence",3,"Integrate","Portfolio project","Connect the data flow and handle real user states",
      "Add input validation, persistence or API integration as appropriate. Make loading, empty and failure states visible instead of hiding errors.",
      "A complete main flow plus at least three documented edge cases.",2),
    makeTask("w4-quality",4,"Validate","Portfolio project","Test the important paths and fix edge cases",
      "Test the happy path, invalid inputs, boundary values and failure states. Review accessibility, responsiveness and basic security assumptions.",
      "A repeatable test checklist and fixed high-priority issues.",2),
    makeTask("w4-ship",4,"Ship","Portfolio project","Deploy the project and write a useful README",
      "Deploy a public demo, document setup and environment variables, add screenshots, explain architecture and list known limitations.",
      "A working demo URL, repository README and screenshots.",2),
    makeTask("w4-story",4,"Present","Career evidence","Turn the work into truthful resume and interview evidence",
      "Write two concise bullets using action + technical method + verifiable result. Prepare a 2-minute explanation of one design decision and one trade-off.",
      "Two evidence-backed resume bullets and a 2-minute project walkthrough.",1.5),
  );

  const laterSkills = orderedGaps.slice(5).map((skill) => skill.name);
  const summary = selected.length
    ? "This plan tackles " + selected.length + " detected skill gap" + (selected.length === 1 ? "" : "s") + " first, then turns the learning into one portfolio project. " + (laterSkills.length ? laterSkills.length + " additional gap(s) are listed for a later cycle." : "The plan ends with testing, deployment and interview-ready evidence.")
    : "No missing skills were detected in the saved comparison. This plan strengthens the matched skills through a portfolio project and evidence review.";

  return {
    version: 1,
    role: match.title,
    company: match.company,
    sourceMatchScore: match.score,
    goal: "Build demonstrable evidence for " + (match.title || "your target role"),
    summary,
    focusSkills,
    laterSkills,
    projectTitle: project.title,
    projectBrief: project.brief,
    estimatedHours: tasks.reduce((total, task) => total + task.estimatedHours, 0),
    tasks,
    generatedAt: new Date().toISOString(),
  };
}

export function roadmapProgress(plan: RoadmapPlan): number {
  if (!plan.tasks.length) return 0;
  return Math.round((plan.tasks.filter((task) => task.completed).length / plan.tasks.length) * 100);
}
