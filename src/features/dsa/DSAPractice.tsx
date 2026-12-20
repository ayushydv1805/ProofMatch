import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, BookOpen, Check, CheckCircle2, ChevronDown, CircleHelp,
  Code2, Clock3, Filter, Lightbulb, Play, RotateCcw, Save, Search,
  ShieldCheck, Sparkles, Target, Terminal, Trophy, X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { DSA_PROBLEMS, DSA_TOPICS } from "./problemBank";
import type { DsaDifficulty, DsaProblem, DsaTopic } from "./problemBank";
import { runJavaScriptSolution } from "./runner";
import type { RunResult } from "./runner";
import "./dsa.css";

const STORAGE_KEY = "proofmatch.dsa-attempts.v1";

interface Attempt {
  problem_id: string;
  problem_title: string;
  topic: string;
  difficulty: DsaDifficulty;
  solved: boolean;
  attempts: number;
  passed_tests: number;
  total_tests: number;
  hints_used: number;
  time_spent_seconds: number;
  solution_code: string;
  last_run_status: "not_run" | "failed" | "passed";
  updated_at: string;
}

type Props = { userId: string | null };
type AttemptMap = Record<string, Attempt>;

function readLocalAttempts(): AttemptMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) as Attempt[] : [];
    return Object.fromEntries(parsed.map((item) => [item.problem_id, item]));
  } catch {
    return {};
  }
}

function writeLocalAttempts(items: AttemptMap) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.values(items))); }
  catch { /* Keep the current in-memory progress if storage is full. */ }
}

function newAttempt(problem: DsaProblem): Attempt {
  return {
    problem_id: problem.id,
    problem_title: problem.title,
    topic: problem.topic,
    difficulty: problem.difficulty,
    solved: false,
    attempts: 0,
    passed_tests: 0,
    total_tests: problem.testCases.length,
    hints_used: 0,
    time_spent_seconds: 0,
    solution_code: problem.starterCode,
    last_run_status: "not_run",
    updated_at: new Date().toISOString()
  };
}

function mapCloudAttempt(row: any): Attempt {
  return {
    problem_id: row.problem_id,
    problem_title: row.problem_title,
    topic: row.topic,
    difficulty: row.difficulty,
    solved: Boolean(row.solved),
    attempts: Number(row.attempts ?? 0),
    passed_tests: Number(row.passed_tests ?? 0),
    total_tests: Number(row.total_tests ?? 0),
    hints_used: Number(row.hints_used ?? 0),
    time_spent_seconds: Number(row.time_spent_seconds ?? 0),
    solution_code: row.solution_code ?? "",
    last_run_status: row.last_run_status ?? "not_run",
    updated_at: row.updated_at ?? new Date().toISOString()
  };
}

function formatTime(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return Math.floor(safe / 60) + ":" + String(safe % 60).padStart(2, "0");
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(value));
}

export default function DSAPractice({ userId }: Props) {
  const [attempts, setAttempts] = useState<AttemptMap>({});
  const [selectedId, setSelectedId] = useState(DSA_PROBLEMS[0].id);
  const [topicFilter, setTopicFilter] = useState("All topics");
  const [difficultyFilter, setDifficultyFilter] = useState("All levels");
  const [search, setSearch] = useState("");
  const [code, setCode] = useState(DSA_PROBLEMS[0].starterCode);
  const [revealedHints, setRevealedHints] = useState(0);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [notice, setNotice] = useState("");
  const [showAllTests, setShowAllTests] = useState(false);

  const selectedProblem = DSA_PROBLEMS.find((item) => item.id === selectedId) ?? DSA_PROBLEMS[0];
  const selectedAttempt = attempts[selectedProblem.id];
  const filteredProblems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return DSA_PROBLEMS.filter((item) =>
      (topicFilter === "All topics" || item.topic === topicFilter) &&
      (difficultyFilter === "All levels" || item.difficulty === difficultyFilter) &&
      (!query || (item.title + " " + item.topic + " " + item.summary).toLowerCase().includes(query))
    );
  }, [topicFilter, difficultyFilter, search]);

  const solvedCount = Object.values(attempts).filter((item) => item.solved).length;
  const attemptedCount = Object.values(attempts).filter((item) => item.attempts > 0 || item.solution_code !== "").length;
  const totalPassed = Object.values(attempts).reduce((sum, item) => sum + item.passed_tests, 0);
  const completion = Math.round((solvedCount / DSA_PROBLEMS.length) * 100);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (!userId || !supabase) {
      setAttempts(readLocalAttempts());
      setLoading(false);
      return () => { active = false; };
    }
    supabase.from("dsa_attempts").select("*").eq("user_id", userId).order("updated_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setAttempts(readLocalAttempts());
          setNotice("Cloud progress could not be loaded; showing this browser's saved progress.");
        } else {
          const next = Object.fromEntries((data ?? []).map((row: any) => {
            const item = mapCloudAttempt(row);
            return [item.problem_id, item];
          }));
          setAttempts(next);
          writeLocalAttempts(next);
        }
        setLoading(false);
      });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    setCode(selectedAttempt?.solution_code || selectedProblem.starterCode);
    setRevealedHints(selectedAttempt?.hints_used ?? 0);
    setRunResult(null);
    setActiveSeconds(0);
    setShowAllTests(false);
  }, [selectedId, loading]);

  useEffect(() => {
    const interval = window.setInterval(() => setActiveSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(interval);
  }, [selectedId]);

  async function persistAttempt(problem: DsaProblem, patch: Partial<Attempt>) {
    const existing = attempts[problem.id] ?? newAttempt(problem);
    const nextItem: Attempt = {
      ...existing,
      ...patch,
      problem_id: problem.id,
      problem_title: problem.title,
      topic: problem.topic,
      difficulty: problem.difficulty,
      total_tests: problem.testCases.length,
      updated_at: new Date().toISOString()
    };
    const next = { ...attempts, [problem.id]: nextItem };
    setAttempts(next);
    writeLocalAttempts(next);
    if (userId && supabase) {
      setSaving(true);
      const { error } = await supabase.from("dsa_attempts").upsert({
        user_id: userId,
        ...nextItem
      }, { onConflict: "user_id,problem_id" });
      setSaving(false);
      if (error) {
        setNotice("Cloud save failed. Your latest progress remains saved in this browser: " + error.message);
      } else {
        setNotice("Progress synced to your private ProofMatch account.");
      }
    } else {
      setNotice("Progress saved in this browser.");
    }
  }

  async function saveDraft() {
    await persistAttempt(selectedProblem, {
      solution_code: code,
      time_spent_seconds: (selectedAttempt?.time_spent_seconds ?? 0) + activeSeconds,
      hints_used: Math.max(revealedHints, selectedAttempt?.hints_used ?? 0)
    });
    setActiveSeconds(0);
  }

  async function runTests() {
    setRunning(true);
    setNotice("");
    try {
      const result = await runJavaScriptSolution(code, selectedProblem);
      setRunResult(result);
      await persistAttempt(selectedProblem, {
        solution_code: code,
        attempts: (selectedAttempt?.attempts ?? 0) + 1,
        passed_tests: result.passed,
        total_tests: result.total,
        solved: result.passed === result.total && result.total > 0 ? true : (selectedAttempt?.solved ?? false),
        last_run_status: result.passed === result.total && result.total > 0 ? "passed" : "failed",
        time_spent_seconds: (selectedAttempt?.time_spent_seconds ?? 0) + activeSeconds,
        hints_used: Math.max(revealedHints, selectedAttempt?.hints_used ?? 0)
      });
      setActiveSeconds(0);
    } catch (error) {
      setRunResult({
        passed: 0,
        total: selectedProblem.testCases.length,
        results: [],
        durationMs: 0,
        error: error instanceof Error ? error.message : "The code runner could not start."
      });
    } finally {
      setRunning(false);
    }
  }

  async function revealHint() {
    const next = Math.min(selectedProblem.hints.length, revealedHints + 1);
    setRevealedHints(next);
    await persistAttempt(selectedProblem, {
      hints_used: next,
      solution_code: code,
      time_spent_seconds: selectedAttempt?.time_spent_seconds ?? 0
    });
  }

  function selectProblem(problem: DsaProblem) {
    if (problem.id === selectedId) return;
    setSelectedId(problem.id);
  }

  const visibleTests = showAllTests ? selectedProblem.testCases : selectedProblem.testCases.slice(0, 2);

  return <div className="dsa-page page-enter">
    <div className="page-heading dsa-heading">
      <div>
        <div className="eyebrow"><span className="eyebrow-line" /> BUILD PROBLEM-SOLVING EVIDENCE</div>
        <h1>DSA practice</h1>
        <p className="page-subtitle">A focused coding workspace with guided hints, test cases and visible progress.</p>
      </div>
      <div className="dsa-heading-note"><ShieldCheck size={14} /> {userId ? "Private account sync" : "Saved on this device"}</div>
    </div>

    <section className="dsa-stats">
      <div className="dsa-stat-card"><span>PROBLEMS SOLVED</span><strong>{solvedCount}<small> / {DSA_PROBLEMS.length}</small></strong><div className="dsa-stat-track"><i style={{ width: completion + "%" }} /></div></div>
      <div className="dsa-stat-card"><span>ATTEMPTED</span><strong>{attemptedCount}<small> problems</small></strong><p>Problems you've started or tested.</p></div>
      <div className="dsa-stat-card"><span>TESTS PASSED</span><strong>{totalPassed}<small> total</small></strong><p>Latest recorded result per problem.</p></div>
      <div className="dsa-stat-card"><span>QUESTION BANK</span><strong>{DSA_PROBLEMS.length}<small> problems</small></strong><p>Across {DSA_TOPICS.length} core topics.</p></div>
    </section>

    <div className="dsa-workspace">
      <aside className="dsa-library panel-card">
        <div className="dsa-library-head">
          <div><span className="dsa-section-kicker">QUESTION BANK</span><h2>Practice library</h2></div>
          <span className="dsa-count">{filteredProblems.length}</span>
        </div>
        <label className="dsa-search"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search problems..." /><kbd>/</kbd></label>
        <div className="dsa-filters">
          <label><Filter size={12} /><select value={topicFilter} onChange={(event) => setTopicFilter(event.target.value)}><option>All topics</option>{DSA_TOPICS.map((topic) => <option key={topic}>{topic}</option>)}</select></label>
          <label><ChevronDown size={12} /><select value={difficultyFilter} onChange={(event) => setDifficultyFilter(event.target.value)}><option>All levels</option><option>Easy</option><option>Medium</option></select></label>
        </div>
        <div className="dsa-problem-list">
          {filteredProblems.map((problem) => {
            const progress = attempts[problem.id];
            return <button key={problem.id} className={"dsa-problem-item " + (problem.id === selectedId ? "active" : "")} onClick={() => selectProblem(problem)}>
              <span className={"dsa-problem-status " + (progress?.solved ? "solved" : progress?.attempts ? "attempted" : "")}>{progress?.solved ? <Check size={13} /> : progress?.attempts ? <Play size={10} /> : <span />}</span>
              <span className="dsa-problem-copy"><strong>{problem.title}</strong><small>{problem.topic} · {problem.estimatedMinutes} min</small></span>
              <em className={problem.difficulty.toLowerCase()}>{problem.difficulty}</em>
            </button>;
          })}
          {filteredProblems.length === 0 && <div className="dsa-empty-filter">No problems match these filters.</div>}
        </div>
        <div className="dsa-library-foot"><span><CheckCircle2 size={12} /> {solvedCount} solved</span><span>{attemptedCount} attempted</span></div>
      </aside>

      <section className="dsa-main">
        <div className="dsa-problem panel-card">
          <div className="dsa-problem-head">
            <div><div className="dsa-problem-meta"><span>{selectedProblem.topic}</span><span className={selectedProblem.difficulty.toLowerCase()}>{selectedProblem.difficulty}</span><span><Clock3 size={11} /> {selectedProblem.estimatedMinutes} min</span></div><h2>{selectedProblem.title}</h2><p>{selectedProblem.summary}</p></div>
            {selectedAttempt?.solved && <span className="dsa-solved-pill"><Trophy size={12} /> Solved</span>}
          </div>
          <div className="dsa-problem-body">
            <div className="dsa-problem-statement"><span className="dsa-section-kicker">PROBLEM</span><p>{selectedProblem.statement}</p>
              <div className="dsa-examples"><h3>Examples</h3>{selectedProblem.examples.map((example, index) => <div className="dsa-example" key={index}><strong>Example {index + 1}</strong><code>Input: {example.input}</code><code>Output: {example.output}</code>{example.explanation && <small>{example.explanation}</small>}</div>)}</div>
              <div className="dsa-constraints"><h3>Constraints</h3><ul>{selectedProblem.constraints.map((item) => <li key={item}>{item}</li>)}</ul></div>
              <div className="dsa-complexity"><Target size={14} /><span>{selectedProblem.complexity}</span></div>
            </div>
            <div className="dsa-editor-column">
              <div className="dsa-editor-head"><div><Terminal size={14} /><strong>JavaScript editor</strong><span>function {selectedProblem.functionName}(…)</span></div><span className="dsa-local-chip">Browser runner</span></div>
              <textarea
                className="dsa-code-editor"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                aria-label="JavaScript solution editor"
              />
              <div className="dsa-editor-actions">
                <button className="button button-quiet" type="button" onClick={() => setCode(selectedProblem.starterCode)}><RotateCcw size={13} /> Reset</button>
                <button className="button button-quiet" type="button" onClick={() => void saveDraft()} disabled={saving}><Save size={13} /> Save draft</button>
                <button className="button button-dark" type="button" onClick={() => void runTests()} disabled={running || loading}><Play size={13} /> {running ? "Running..." : "Run tests"}</button>
              </div>
              <div className="dsa-editor-foot"><span><Clock3 size={12} /> Time here: {formatTime(activeSeconds)}</span><span>{saving ? "Saving..." : selectedAttempt ? "Last saved " + dateLabel(selectedAttempt.updated_at) : "Not saved yet"}</span></div>

              <div className="dsa-hints">
                <div><Lightbulb size={14} /><strong>Guided hints</strong><span>{revealedHints} / {selectedProblem.hints.length} revealed</span></div>
                {selectedProblem.hints.slice(0, revealedHints).map((hint, index) => <p key={index}><b>Hint {index + 1}.</b> {hint}</p>)}
                <button type="button" onClick={() => void revealHint()} disabled={revealedHints >= selectedProblem.hints.length}><Sparkles size={12} /> {revealedHints >= selectedProblem.hints.length ? "All hints revealed" : "Reveal next hint"}</button>
              </div>
            </div>
          </div>

          <div className="dsa-test-panel">
            <div className="dsa-test-head"><div><h3>Test cases</h3><p>Run the visible checks against your function.</p></div><button type="button" onClick={() => setShowAllTests((value) => !value)}>{showAllTests ? "Show fewer" : "Show all " + selectedProblem.testCases.length} <ArrowRight size={12} /></button></div>
            <div className="dsa-sample-tests">{visibleTests.map((test, index) => <div className="dsa-sample-test" key={test.label}><span>CASE {index + 1}</span><code>{test.label}</code><small>{JSON.stringify(test.args)}</small></div>)}</div>
            {runResult && <div className={"dsa-run-result " + (runResult.error ? "error" : runResult.passed === runResult.total ? "success" : "partial")}>
              <div className="dsa-run-summary"><strong>{runResult.error ? "Runner message" : runResult.passed + " / " + runResult.total + " tests passed"}</strong><span>{runResult.durationMs} ms</span></div>
              {runResult.error && <p>{runResult.error}</p>}
              {runResult.results.map((result, index) => <div className="dsa-case-result" key={result.label}><span>{result.passed ? <CheckCircle2 size={13} /> : <X size={13} />}{result.label}</span><small>{result.error ? result.error : result.passed ? "Passed" : "Expected " + JSON.stringify(result.expected) + " · received " + JSON.stringify(result.actual)}</small></div>)}
            </div>}
          </div>
        </div>

        <div className="dsa-guidance-row">
          <div className="panel-card dsa-guidance"><BookOpen size={16} /><div><strong>Interview habit</strong><p>Explain the brute-force idea first, then improve the time or space complexity and test edge cases aloud.</p></div></div>
          <div className="panel-card dsa-guidance"><ShieldCheck size={16} /><div><strong>Execution note</strong><p>The runner executes in a separate browser worker with a 1.5-second timeout. Only run code you understand; this is a practice runner, not a hardened online judge.</p></div></div>
        </div>
      </section>
    </div>
    {loading && <div className="dsa-loading"><Sparkles size={14} /> Loading saved DSA progress...</div>}
    {notice && <div className="dsa-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={12} /></button></div>}
  </div>;
}
