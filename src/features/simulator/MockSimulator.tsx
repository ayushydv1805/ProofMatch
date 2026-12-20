import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle, ArrowDownToLine, ArrowLeft, ArrowRight, Check, CheckCircle2,
  Clock3, FileText, History, Info, Pause, Play, RefreshCw, ShieldCheck,
  SkipForward, Sparkles, Target, Trash2, Trophy, X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  buildMockReport, buildMockSession, secondsRemaining,
} from "./simulator";
import type {
  MockHistoryItem, MockMode, MockQuestion, MockReport, MockSession, PrepSummary,
} from "./simulator";
import "./simulator.css";

const PREP_KEY = "proofmatch.interview-preps.v1";
const HISTORY_KEY = "proofmatch.mock-sessions.v1";
const ACTIVE_KEY = "proofmatch.active-mock.v1";
interface PrepRow { id: string; role: string; company: string; plan: any; createdAt: string; }
interface LocalDraft { ownerKey: string; session: MockSession; }
type Props = { onOpenPrep: () => void; };
function readLocal<T>(key: string): T[] {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T[] : []; }
  catch { return []; }
}
function writeLocal<T>(key: string, value: T[]) {
  try { localStorage.setItem(key, JSON.stringify(value.slice(0, 30))); } catch { /* Retain the current result in memory. */ }
}
function mapPrep(row: any): PrepSummary {
  return {
    id: row.id,
    role: row.job_title ?? row.role ?? "Untitled role",
    company: row.company_name ?? row.company ?? "",
    plan: (row.prep_plan ?? row.plan) as PrepSummary["plan"],
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
  };
}
function mapHistory(row: any): MockHistoryItem {
  const session = row.session_data as MockSession;
  return {
    id: row.id,
    role: row.job_title,
    company: row.company_name ?? "",
    mode: row.mode as MockMode,
    createdAt: row.created_at,
    report: row.session_result as MockReport,
    session: { ...session, id: row.id, status: "completed" },
  };
}
function formatTime(value: number) {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}
function formatDuration(value: number) {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return minutes + "m " + String(seconds).padStart(2, "0") + "s";
}
function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}
function exportSession(item: MockHistoryItem) {
  const lines = [
    "# ProofMatch mock interview report",
    "",
    "**Role:** " + item.role,
    "**Company:** " + (item.company || "Not specified"),
    "**Mode:** " + item.mode,
    "**Date:** " + dateLabel(item.createdAt),
    "**Elapsed:** " + formatDuration(item.report.elapsedSeconds),
    "",
    "## Practice summary",
    "- Questions with a developed answer: " + item.report.answeredCount + " / " + item.report.totalQuestions,
    "- Follow-ups attempted: " + item.report.followUpCount,
    "- Total words: " + item.report.totalWords,
    "- Average self-rated confidence: " + (item.report.averageConfidence ?? "Not rated"),
    "- Rubric points checked: " + item.report.rubricCovered + " / " + item.report.rubricTotal,
    "",
    "## Category coverage",
    ...item.report.categoryBreakdown.map((entry) => "- " + entry.category + ": " + entry.answered + " / " + entry.total + " developed answers"),
    "",
    "## Transcript",
  ];
  item.session.questions.forEach((question, index) => {
    lines.push("", "### Question " + (index + 1) + " — " + question.category + " / " + question.skill, "", question.prompt, "", "**Your answer**", question.answer || "_No answer recorded._", "", "**Follow-up**", question.followUpPrompt, "", "**Your follow-up answer**", question.followUpAnswer || "_No follow-up answer recorded._", "", "Confidence: " + question.confidence + "/5", "Rubric coverage: " + question.coveredRubric.length + "/" + question.rubric.length);
  });
  lines.push("", "---", "This report describes practice activity and self-assessment. It does not grade technical correctness or predict hiring outcomes.", "");
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "proofmatch-mock-interview-report.md";
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function MockSimulator({ onOpenPrep }: Props) {
  const [userId, setUserId] = useState<string | null>(null);
  const [preps, setPreps] = useState<PrepSummary[]>([]);
  const [history, setHistory] = useState<MockHistoryItem[]>([]);
  const [selectedPrepId, setSelectedPrepId] = useState("");
  const [mode, setMode] = useState<MockMode>("Mixed SDE");
  const [duration, setDuration] = useState(15);
  const [active, setActive] = useState<MockSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "warning" | "info"; title: string; body: string } | null>(null);
  const [clockNow, setClockNow] = useState(Date.now());
  const finishing = useRef(false);

  useEffect(() => {
    let alive = true;
    const hydrate = async (id: string | null) => {
      setLoading(true);
      setUserId(id);
      if (id && supabase) {
        const [prepResult, sessionResult] = await Promise.all([
          supabase.from("interview_preps").select("id,job_title,company_name,prep_plan,created_at").eq("user_id", id).order("updated_at", { ascending: false }).limit(20),
          supabase.from("mock_interview_sessions").select("id,job_title,company_name,mode,session_result,session_data,created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(30),
        ]);
        if (!alive) return;
        if (prepResult.error) { setPreps([]); setNotice({ tone: "warning", title: "Saved interview sets unavailable", body: prepResult.error.message }); }
        else setPreps((prepResult.data ?? []).map(mapPrep));
        if (sessionResult.error) { setHistory([]); setNotice({ tone: "warning", title: "Mock history unavailable", body: sessionResult.error.message }); }
        else setHistory((sessionResult.data ?? []).map(mapHistory));
      } else {
        if (!alive) return;
        setPreps(readLocal<PrepRow>(PREP_KEY).map(mapPrep));
        setHistory(readLocal<MockHistoryItem>(HISTORY_KEY));
      }
      const rawDraft = localStorage.getItem(ACTIVE_KEY);
      if (rawDraft) {
        try {
          const draft = JSON.parse(rawDraft) as LocalDraft;
          const ownerKey = id ?? "demo";
          if (draft.ownerKey === ownerKey && draft.session?.status === "active") setActive(draft.session);
          else setActive(null);
        } catch { setActive(null); }
      } else setActive(null);
      if (alive) setLoading(false);
    };
    if (!supabase) { void hydrate(null); return () => { alive = false; }; }
    supabase.auth.getSession().then(({ data }) => { if (alive) void hydrate(data.session?.user.id ?? null); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { void hydrate(session?.user.id ?? null); });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!selectedPrepId && preps.length) setSelectedPrepId(preps[0].id);
    else if (selectedPrepId && !preps.some((item) => item.id === selectedPrepId)) setSelectedPrepId(preps[0]?.id ?? "");
  }, [preps, selectedPrepId]);

  useEffect(() => {
    if (loading) return;
    if (active?.status === "active") {
      const draft: LocalDraft = { ownerKey: userId ?? "demo", session: active };
      try { localStorage.setItem(ACTIVE_KEY, JSON.stringify(draft)); } catch { /* Best-effort local recovery. */ }
    } else {
      localStorage.removeItem(ACTIVE_KEY);
    }
  }, [active, userId, loading]);

  useEffect(() => {
    if (!active || active.status !== "active" || active.paused) return;
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active?.id, active?.status, active?.paused, active?.deadlineAt]);

  const selectedPrep = useMemo(() => preps.find((item) => item.id === selectedPrepId) ?? null, [preps, selectedPrepId]);
  const remaining = active ? secondsRemaining(active, clockNow) : 0;
  const currentQuestion = active?.questions[active.currentIndex] ?? null;
  const answeredCount = active?.questions.filter((item) => item.answer.trim().split(/\s+/).filter(Boolean).length >= 12).length ?? 0;

  async function finishSession() {
    if (!active || active.status !== "active" || finishing.current) return;
    finishing.current = true;
    const left = secondsRemaining(active, Date.now());
    const ended: MockSession = {
      ...active,
      status: "completed",
      endedAt: new Date().toISOString(),
      deadlineAt: null,
      paused: true,
      remainingSeconds: left,
      elapsedSeconds: Math.max(0, active.durationMinutes * 60 - left),
    };
    setActive(ended);
    setSaving(true);
    const report = buildMockReport(ended);
    const localItem: MockHistoryItem = {
      id: ended.id, role: ended.role, company: ended.company, mode: ended.mode,
      createdAt: ended.endedAt ?? new Date().toISOString(), report, session: ended,
    };
    try {
      if (userId && supabase) {
        const { data, error } = await supabase.from("mock_interview_sessions").insert({
          id: ended.id,
          user_id: userId,
          source_prep_id: ended.sourcePrepId,
          job_title: ended.role,
          company_name: ended.company || null,
          mode: ended.mode,
          duration_minutes: ended.durationMinutes,
          elapsed_seconds: ended.elapsedSeconds,
          session_result: report,
          session_data: ended,
        }).select("id,job_title,company_name,mode,session_result,session_data,created_at").single();
        if (error) throw error;
        const saved = mapHistory(data);
        setHistory((items) => [saved, ...items.filter((item) => item.id !== saved.id)].slice(0, 30));
        setNotice({ tone: "success", title: "Mock interview saved", body: "Your transcript and practice summary are stored in your private ProofMatch account." });
      } else {
        const next = [localItem, ...history.filter((item) => item.id !== localItem.id)].slice(0, 30);
        writeLocal(HISTORY_KEY, next);
        setHistory(next);
        setNotice({ tone: "success", title: "Mock interview saved", body: "Your transcript and practice summary are saved in this browser only." });
      }
    } catch (error) {
      const next = [localItem, ...history.filter((item) => item.id !== localItem.id)].slice(0, 30);
      writeLocal(HISTORY_KEY, next);
      setHistory(next);
      setNotice({ tone: "warning", title: "Saved on this device instead", body: error instanceof Error ? error.message : "The cloud save failed; your completed mock is available locally." });
    } finally {
      setSaving(false);
      finishing.current = false;
      localStorage.removeItem(ACTIVE_KEY);
    }
  }

  useEffect(() => {
    if (active?.status === "active" && !active.paused && remaining <= 0) void finishSession();
  }, [clockNow, active?.id, active?.status, active?.paused, remaining]);

  function startSession() {
    if (!selectedPrep) {
      setNotice({ tone: "warning", title: "Choose a saved preparation set", body: "Create and save an interview set in Interview prep first." });
      return;
    }
    finishing.current = false;
    const next = buildMockSession(selectedPrep, mode, duration);
    setClockNow(Date.now());
    setActive(next);
    setNotice({ tone: "info", title: "Your mock interview has started", body: "Answer aloud or type your response. The timer continues until you pause or finish the round." });
  }
  function patchCurrent(patch: Partial<MockQuestion>) {
    if (!active || !currentQuestion || active.status !== "active") return;
    setActive((session) => session ? ({
      ...session,
      questions: session.questions.map((item, index) => index === session.currentIndex ? { ...item, ...patch } : item),
    }) : session);
  }
  function moveQuestion(direction: number) {
    if (!active) return;
    setActive({ ...active, currentIndex: Math.max(0, Math.min(active.questions.length - 1, active.currentIndex + direction)) });
  }
  function pauseSession() {
    if (!active || active.status !== "active" || active.paused) return;
    const left = secondsRemaining(active, Date.now());
    setActive({ ...active, paused: true, deadlineAt: null, remainingSeconds: left });
    setNotice({ tone: "info", title: "Timer paused", body: "Your current answer is retained. Resume when you're ready." });
  }
  function resumeSession() {
    if (!active || active.status !== "active" || !active.paused || active.remainingSeconds <= 0) return;
    setClockNow(Date.now());
    setActive({ ...active, paused: false, deadlineAt: new Date(Date.now() + active.remainingSeconds * 1000).toISOString() });
    setNotice({ tone: "info", title: "Timer resumed", body: "Your remaining interview time is running." });
  }
  async function deleteHistory(item: MockHistoryItem) {
    if (userId && supabase) {
      const { error } = await supabase.from("mock_interview_sessions").delete().eq("id", item.id).eq("user_id", userId);
      if (error) { setNotice({ tone: "warning", title: "Could not delete mock history", body: error.message }); return; }
    } else writeLocal(HISTORY_KEY, history.filter((entry) => entry.id !== item.id));
    setHistory((items) => items.filter((entry) => entry.id !== item.id));
    if (active?.id === item.id) setActive(null);
    setNotice({ tone: "success", title: "Mock interview deleted", body: "The saved transcript and report have been removed." });
  }
  function openHistory(item: MockHistoryItem) {
    finishing.current = false;
    setActive(item.session);
    setNotice(null);
  }
  function startNew() {
    finishing.current = false;
    setActive(null);
    setNotice(null);
  }

  if (loading) return <div className="simulator-page page-enter"><div className="simulator-loading"><RefreshCw className="simulator-spin" size={18} /> Loading saved preparation sets...</div></div>;

  return <div className="simulator-page page-enter">
    <div className="page-heading simulator-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> LIVE PRACTICE SESSION</div><h1>Mock simulator</h1><p className="page-subtitle">Run a timed round from your saved interview set. Practise the pressure, then review the evidence.</p></div>
      <div className="simulator-privacy-chip"><ShieldCheck size={14} /> Private sessions</div>
    </div>
    {notice && <div className={"simulator-notice simulator-notice-" + notice.tone} role="status">
      <div>{notice.tone === "success" ? <CheckCircle2 size={17} /> : notice.tone === "warning" ? <AlertCircle size={17} /> : <Info size={17} />}</div>
      <div><strong>{notice.title}</strong><p>{notice.body}</p></div><button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15} /></button>
    </div>}

    {!active && <section className="panel-card simulator-launch">
      <div className="simulator-launch-copy">
        <span className="simulator-overline"><Sparkles size={13} /> INTERVIEW DAY, WITHOUT THE GUESSWORK</span>
        <h2>One round. One clock.<br /><em>Show what you can explain.</em></h2>
        <p>Questions are shuffled from your saved prep set. Every prompt includes a realistic follow-up so you practise defending your reasoning, not just recalling a definition.</p>
        <div className="simulator-points"><span><CheckCircle2 size={14} /> Timed rounds</span><span><CheckCircle2 size={14} /> Follow-up prompts</span><span><CheckCircle2 size={14} /> Session report</span></div>
      </div>
      <div className="simulator-launch-art" aria-hidden="true"><div className="simulator-art-clock"><Clock3 size={28} /><b>15:00</b><small>FOCUSED ROUND</small></div><i /><i /></div>
      <div className="simulator-launch-controls">
        <label className="simulator-field"><span>Saved interview preparation</span><select value={selectedPrepId} onChange={(event) => setSelectedPrepId(event.target.value)}>
          {preps.map((item) => <option key={item.id} value={item.id}>{item.role}{item.company ? " · " + item.company : ""}</option>)}
        </select></label>
        <div className="simulator-config-row">
          <label className="simulator-field"><span>Round type</span><select value={mode} onChange={(event) => setMode(event.target.value as MockMode)}>
            <option>Mixed SDE</option><option>Technical</option><option>Behavioural</option>
          </select></label>
          <label className="simulator-field"><span>Duration</span><select value={duration} onChange={(event) => setDuration(Number(event.target.value))}>
            <option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option>
          </select></label>
        </div>
        <button className="button button-dark" onClick={startSession} disabled={!preps.length}><Play size={14} /> Start mock interview <ArrowRight size={14} /></button>
        <small>15 min: 4 questions · 30 min: 7 questions · 45 min: 10 questions. You can pause the clock.</small>
      </div>
    </section>}

    {!preps.length && !active && <section className="panel-card simulator-empty">
      <div className="simulator-empty-icon"><FileText size={20} /></div><h3>No saved interview set yet</h3><p>Create and save a preparation set first. The simulator uses its role-specific questions and rubrics.</p><button className="button button-dark" onClick={onOpenPrep}>Open interview prep <ArrowRight size={14} /></button>
    </section>}

    {!!history.length && !active && <section className="panel-card simulator-history">
      <div className="simulator-section-title"><div><h3><History size={15} /> Previous mock rounds</h3><p>Reopen a transcript, compare attempts and export the report.</p></div><span>{history.length} saved</span></div>
      <div className="simulator-history-list">{history.map((item) => <div className="simulator-history-item" key={item.id}>
        <button className="simulator-history-open" onClick={() => openHistory(item)}>
          <span className="simulator-history-icon"><Trophy size={15} /></span><span className="simulator-history-copy"><strong>{item.role}</strong><small>{item.mode} · {dateLabel(item.createdAt)} · {formatDuration(item.report.elapsedSeconds)}</small></span><b>{item.report.completionRate}%</b>
        </button>
        <button className="simulator-history-export" onClick={() => exportSession(item)} aria-label={"Export report for " + item.role}><ArrowDownToLine size={14} /></button>
        <button className="simulator-history-delete" onClick={() => deleteHistory(item)} aria-label={"Delete mock for " + item.role}><Trash2 size={14} /></button>
      </div>)}</div>
    </section>}

    {active && <section className="simulator-session">
      {active.status === "active" ? <>
        <div className="simulator-session-toolbar">
          <div><div className="eyebrow"><span className="eyebrow-line" /> {active.mode.toUpperCase()} ROUND</div><h2>{active.role}</h2><p>{active.company || "Company not specified"} · Question {active.currentIndex + 1} of {active.questions.length}</p></div>
          <div className={"simulator-timer" + (remaining <= 60 ? " is-urgent" : "") + (active.paused ? " is-paused" : "")}><Clock3 size={17} /><strong>{formatTime(remaining)}</strong><small>{active.paused ? "PAUSED" : "TIME LEFT"}</small></div>
        </div>
        <div className="simulator-session-progress"><span style={{ width: (((active.currentIndex + 1) / active.questions.length) * 100) + "%" }} /></div>
        {active.paused && <div className="simulator-paused-banner"><Pause size={14} /> The timer is paused. Your answers are retained on this device.</div>}
        {currentQuestion && <article className="simulator-question panel-card">
          <div className="simulator-question-top"><div className="simulator-question-tags"><span>{currentQuestion.category}</span><span>{currentQuestion.difficulty}</span><span><Clock3 size={11} /> Suggested {currentQuestion.minutes} min</span></div><span className="simulator-question-count">Q{active.currentIndex + 1} / {active.questions.length}</span></div>
          <div className="simulator-question-label">INTERVIEWER PROMPT</div>
          <h3>{currentQuestion.prompt}</h3>
          <label className="simulator-answer"><span>Your answer <small>{currentQuestion.answer.trim() ? currentQuestion.answer.trim().split(/\s+/).length : 0} words</small></span><textarea value={currentQuestion.answer} onChange={(event) => patchCurrent({ answer: event.target.value })} disabled={active.paused} placeholder="Type your answer here, or speak it aloud and use these notes to capture your structure..." rows={6} maxLength={10000} /></label>
          <div className="simulator-followup"><span><SkipForward size={13} /> FOLLOW-UP CHALLENGE</span><p>{currentQuestion.followUpPrompt}</p>
            <label className="simulator-answer"><span>Your follow-up response <small>{currentQuestion.followUpAnswer.trim() ? currentQuestion.followUpAnswer.trim().split(/\s+/).length : 0} words</small></span><textarea value={currentQuestion.followUpAnswer} onChange={(event) => patchCurrent({ followUpAnswer: event.target.value })} disabled={active.paused} placeholder="Defend your answer. Explain a trade-off, edge case or what you would change..." rows={3} maxLength={6000} /></label>
          </div>
          <div className="simulator-rubric"><div><strong>Evidence checklist</strong><small>{currentQuestion.coveredRubric.length} / {currentQuestion.rubric.length} covered</small></div>
            <div className="simulator-rubric-list">{currentQuestion.rubric.map((point) => <label key={point}><input type="checkbox" checked={currentQuestion.coveredRubric.includes(point)} disabled={active.paused} onChange={(event) => {
              const coveredRubric = event.target.checked ? [...currentQuestion.coveredRubric, point] : currentQuestion.coveredRubric.filter((item) => item !== point);
              patchCurrent({ coveredRubric });
            }} /><span>{point}</span></label>)}</div>
          </div>
          <div className="simulator-question-footer"><label className="simulator-confidence"><span>How confident were you?</span><select value={currentQuestion.confidence} disabled={active.paused} onChange={(event) => patchCurrent({ confidence: Number(event.target.value) })}>
            <option value={1}>1 · Not confident</option><option value={2}>2 · A little unsure</option><option value={3}>3 · Getting there</option><option value={4}>4 · Confident</option><option value={5}>5 · Very confident</option>
          </select></label><div className="simulator-navigation">
            <button className="button button-quiet" onClick={() => moveQuestion(-1)} disabled={active.currentIndex === 0}><ArrowLeft size={14} /> Previous</button>
            <button className="button button-quiet" onClick={() => moveQuestion(1)} disabled={active.currentIndex === active.questions.length - 1}>Next <ArrowRight size={14} /></button>
          </div></div>
        </article>}
        <div className="simulator-session-actions">
          <div><span>{answeredCount} of {active.questions.length} developed answers</span><small>Answers auto-save in this browser during the live round.</small></div>
          <div>{active.paused
            ? <button className="button button-dark" onClick={resumeSession}><Play size={14} /> Resume</button>
            : <button className="button button-quiet" onClick={pauseSession}><Pause size={14} /> Pause</button>}
            <button className="button button-dark simulator-finish" onClick={finishSession} disabled={saving}><FlagIcon /> Finish round</button></div>
        </div>
      </> : <MockReportView active={active} saving={saving} onNew={startNew} onExport={() => exportSession({ id: active.id, role: active.role, company: active.company, mode: active.mode, createdAt: active.endedAt ?? active.startedAt, report: buildMockReport(active), session: active })} />}
    </section>}

    <div className="simulator-method-note"><Info size={13} /> The round uses shuffled questions from your saved preparation set. Timing and checklist completion are practice metrics, not technical correctness grading, a company question leak or a hiring prediction.</div>
  </div>;
}

function FlagIcon() {
  return <Check size={14} />;
}

function MockReportView({ active, saving, onNew, onExport }: { active: MockSession; saving: boolean; onNew: () => void; onExport: () => void }) {
  const report = buildMockReport(active);
  return <div className="simulator-report">
    <div className="simulator-report-head panel-card"><div className="simulator-report-icon"><Trophy size={22} /></div><div><div className="eyebrow"><span className="eyebrow-line" /> ROUND COMPLETE</div><h2>Your practice report</h2><p>{active.role} · {active.mode} · {active.endedAt ? dateLabel(active.endedAt) : "Completed"}</p></div><div className="simulator-report-actions"><button className="button button-quiet" onClick={onExport}><ArrowDownToLine size={14} /> Export report</button><button className="button button-dark" onClick={onNew} disabled={saving}><Play size={14} /> New round</button></div></div>
    <div className="simulator-report-stats">
      <div className="simulator-report-stat panel-card"><span>DEVELOPED ANSWERS</span><strong>{report.answeredCount}/{report.totalQuestions}</strong><small>At least 12 words in the main response</small></div>
      <div className="simulator-report-stat panel-card"><span>FOLLOW-UPS ATTEMPTED</span><strong>{report.followUpCount}/{report.totalQuestions}</strong><small>At least 8 words in the follow-up</small></div>
      <div className="simulator-report-stat panel-card"><span>AVERAGE SELF-CONFIDENCE</span><strong>{report.averageConfidence ?? "—"} / 5</strong><small>Self-rated, not externally graded</small></div>
      <div className="simulator-report-stat panel-card"><span>RUBRIC COVERAGE</span><strong>{report.rubricCovered}/{report.rubricTotal}</strong><small>Checklist points marked by you</small></div>
    </div>
    <div className="simulator-report-layout">
      <section className="panel-card simulator-category-report"><div className="simulator-report-section-title"><h3>Round breakdown</h3><span>{formatDuration(report.elapsedSeconds)}</span></div>
        {report.categoryBreakdown.map((item) => <div className="simulator-category-row" key={item.category}><div><strong>{item.category}</strong><small>{item.answered} / {item.total} developed answers</small></div><div className="simulator-category-meter"><i style={{ width: (item.total ? item.answered / item.total * 100 : 0) + "%" }} /></div></div>)}
        <div className="simulator-next-practice"><strong>Suggested next step</strong><p>{report.answeredCount < report.totalQuestions ? "Finish the unanswered prompts in Interview prep, then repeat this round to improve your explanation structure." : report.rubricCovered < report.rubricTotal ? "Review the unchecked rubric points and practise explaining the missing concepts without reading notes." : "Try another round with a different mode or duration and compare how clearly you can explain each topic."}</p></div>
      </section>
      <section className="panel-card simulator-self-review"><h3>Your self-review</h3><div><span>Total words captured</span><strong>{report.totalWords}</strong></div><div><span>Elapsed time</span><strong>{formatDuration(report.elapsedSeconds)}</strong></div><div><span>Completion rate</span><strong>{report.completionRate}%</strong></div><p>This report measures practice activity only. Review correctness with documentation, trusted references or a qualified mentor.</p></section>
    </div>
    <div className="simulator-transcript">
      <h3>Question-by-question transcript</h3>
      {active.questions.map((question, index) => <article className="panel-card simulator-transcript-item" key={question.id}>
        <span>QUESTION {index + 1} · {question.category}</span><h4>{question.skill}</h4><p>{question.prompt}</p><strong>Your answer</strong><p>{question.answer || "No answer recorded."}</p><strong>Follow-up</strong><p>{question.followUpPrompt}</p><strong>Your follow-up</strong><p>{question.followUpAnswer || "No follow-up answer recorded."}</p><small>Confidence {question.confidence}/5 · Checklist {question.coveredRubric.length}/{question.rubric.length}</small>
      </article>)}
    </div>
  </div>;
}
