import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowDownToLine, ArrowRight, Check, CheckCircle2, Clock3, FileText, History, Info, LockKeyhole, Plus, RefreshCw, ShieldCheck, Sparkles, Target, Trash2, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import type { JobMatchResult } from "../jobs/matcher";
import { buildInterviewPlan, interviewProgress } from "./planner";
import type { InterviewPlan, InterviewQuestion, InterviewSourceMatch } from "./planner";
import "./interviews.css";

interface MatchRecord extends InterviewSourceMatch { description: string; }
interface PrepRecord {
  id: string; sourceMatchId: string | null; role: string; company: string; progress: number;
  createdAt: string; updatedAt: string; plan: InterviewPlan; persisted: boolean;
}
type Props = { onOpenJobs: () => void };
const MATCH_KEY = "proofmatch.job-matches.v1";
const PREP_KEY = "proofmatch.interview-preps.v1";

function readLocal<T>(key: string): T[] {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T[] : []; }
  catch { return []; }
}
function writeLocal<T>(key: string, values: T[]) {
  try { localStorage.setItem(key, JSON.stringify(values.slice(0, 20))); } catch { /* Keep the in-memory session usable. */ }
}
function mapMatch(row: any): MatchRecord {
  return {
    id: row.id, title: row.job_title ?? row.title ?? "Untitled role", company: row.company_name ?? row.company ?? "",
    description: row.job_description ?? row.description ?? "", score: row.matching_score ?? row.score ?? null,
    result: (row.match_result ?? row.result) as JobMatchResult, createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
  };
}
function mapPrep(row: any): PrepRecord {
  const plan = row.prep_plan as InterviewPlan;
  return {
    id: row.id, sourceMatchId: row.source_job_match_id ?? null, role: row.job_title, company: row.company_name ?? "",
    progress: row.progress ?? interviewProgress(plan), createdAt: row.created_at, updatedAt: row.updated_at, plan, persisted: true,
  };
}
function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}
function wordCount(value: string) { return value.trim() ? value.trim().split(/\s+/).length : 0; }
function exportPlan(plan: InterviewPlan) {
  const lines = ["# ProofMatch interview preparation", "", "**Role:** " + plan.role, "**Company:** " + (plan.company || "Not specified"), "**Created:** " + dateLabel(plan.generatedAt), "", "## Priority gaps", ...(plan.focusGaps.length ? plan.focusGaps.map((x) => "- " + x) : ["- No required skill gaps detected in the saved comparison."]), "", "## Practice questions"];
  plan.questions.forEach((q) => {
    lines.push("", "### " + q.category + " — " + q.skill, "", q.prompt, "", "Rubric:");
    q.rubric.forEach((point) => lines.push("- [" + (q.coveredRubric.includes(point) ? "x" : " ") + "] " + point));
    lines.push("", "Your answer:", q.answer || "_Not answered yet._", "", "Confidence (self-rated): " + q.confidence + "/5", "Reviewed: " + (q.reviewed ? "Yes" : "No"));
  });
  lines.push("", "---", "Checklist coverage is a practice aid, not an assessment of semantic answer quality or hiring probability.", "");
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = "proofmatch-interview-prep.md"; anchor.click(); URL.revokeObjectURL(url);
}

export default function InterviewPrep({ onOpenJobs }: Props) {
  const [userId, setUserId] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [history, setHistory] = useState<PrepRecord[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [selectedPrepId, setSelectedPrepId] = useState("");
  const [current, setCurrent] = useState<PrepRecord | null>(null);
  const [category, setCategory] = useState("All questions");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "warning" | "info"; title: string; body: string } | null>(null);

  useEffect(() => {
    let active = true;
    const hydrate = async (id: string | null) => {
      setLoading(true); setUserId(id);
      if (id && supabase) {
        const [mr, pr] = await Promise.all([
          supabase.from("job_matches").select("id,job_title,company_name,job_description,matching_score,match_result,created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(20),
          supabase.from("interview_preps").select("id,source_job_match_id,job_title,company_name,prep_plan,progress,created_at,updated_at").eq("user_id", id).order("updated_at", { ascending: false }).limit(20),
        ]);
        if (!active) return;
        if (mr.error) { setMatches([]); setNotice({ tone: "warning", title: "Job matches unavailable", body: mr.error.message }); }
        else setMatches((mr.data ?? []).map(mapMatch));
        if (pr.error) { setHistory([]); setNotice({ tone: "warning", title: "Interview history unavailable", body: pr.error.message }); }
        else setHistory((pr.data ?? []).map(mapPrep));
      } else {
        if (!active) return;
        setMatches(readLocal<MatchRecord>(MATCH_KEY).map(mapMatch));
        setHistory(readLocal<PrepRecord>(PREP_KEY));
      }
      if (active) setLoading(false);
    };
    if (!supabase) { void hydrate(null); return () => { active = false; }; }
    supabase.auth.getSession().then(({ data }) => { if (active) void hydrate(data.session?.user.id ?? null); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { void hydrate(session?.user.id ?? null); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!selectedMatchId && matches.length) setSelectedMatchId(matches[0].id);
    else if (selectedMatchId && !matches.some((item) => item.id === selectedMatchId)) setSelectedMatchId(matches[0]?.id ?? "");
  }, [matches, selectedMatchId]);

  useEffect(() => {
    if (!selectedPrepId) return;
    const item = history.find((prep) => prep.id === selectedPrepId);
    if (item) { setCurrent(item); setDirty(false); }
  }, [history, selectedPrepId]);

  const selectedMatch = useMemo(() => matches.find((item) => item.id === selectedMatchId) ?? null, [matches, selectedMatchId]);
  const questions = useMemo(() => !current ? [] : category === "All questions" ? current.plan.questions : current.plan.questions.filter((q) => q.category === category), [current, category]);
  const answered = current?.plan.questions.filter((q) => q.answer.trim().length >= 20).length ?? 0;
  const reviewed = current?.plan.questions.filter((q) => q.reviewed).length ?? 0;
  const rubricTotal = current?.plan.questions.reduce((n, q) => n + q.rubric.length, 0) ?? 0;
  const rubricDone = current?.plan.questions.reduce((n, q) => n + q.coveredRubric.length, 0) ?? 0;

  function patchQuestion(id: string, patch: Partial<InterviewQuestion>) {
    setCurrent((record) => {
      if (!record) return record;
      const plan = { ...record.plan, questions: record.plan.questions.map((q) => q.id === id ? { ...q, ...patch } : q) };
      return { ...record, plan, progress: interviewProgress(plan), updatedAt: new Date().toISOString() };
    });
    setDirty(true);
  }
  function createPlan() {
    if (!selectedMatch) { setNotice({ tone: "warning", title: "Choose a saved job comparison", body: "Run a job match first. Interview prep uses its role and skill signals." }); return; }
    const plan = buildInterviewPlan(selectedMatch), now = new Date().toISOString();
    const draft: PrepRecord = {
      id: crypto.randomUUID(), sourceMatchId: selectedMatch.id, role: selectedMatch.title, company: selectedMatch.company,
      progress: interviewProgress(plan), createdAt: now, updatedAt: now, plan, persisted: false,
    };
    setCurrent(draft); setSelectedPrepId(""); setCategory("All questions"); setDirty(true);
    setNotice({ tone: "info", title: "Interview set generated", body: "Review the questions and save your answers as you practise." });
  }
  async function saveProgress() {
    if (!current || saving) return;
    setSaving(true);
    const now = new Date().toISOString();
    const next: PrepRecord = { ...current, progress: interviewProgress(current.plan), updatedAt: now, persisted: true };
    try {
      if (userId && supabase) {
        const payload = { user_id: userId, source_job_match_id: current.sourceMatchId, job_title: current.role, company_name: current.company || null, prep_plan: current.plan, progress: next.progress, updated_at: now };
        if (current.persisted) {
          const { error } = await supabase.from("interview_preps").update(payload).eq("id", current.id).eq("user_id", userId);
          if (error) throw error;
        } else {
          const { data, error } = await supabase.from("interview_preps").insert({ ...payload, id: current.id })
            .select("id,created_at").single();
          if (error) throw error;
          next.id = data.id; next.createdAt = data.created_at;
        }
      } else {
        writeLocal(PREP_KEY, [next, ...history.filter((item) => item.id !== next.id)]);
      }
      setHistory((items) => [next, ...items.filter((item) => item.id !== next.id)].slice(0, 20));
      setCurrent(next); setSelectedPrepId(next.id); setDirty(false);
      setNotice({ tone: "success", title: "Interview progress saved", body: userId ? "Your answers and checklists are stored in your private ProofMatch account." : "Your answers and progress are saved in this browser only." });
    } catch (error) {
      setNotice({ tone: "warning", title: "Progress was not saved", body: error instanceof Error ? error.message : "Please try again." });
    } finally { setSaving(false); }
  }
  async function deletePrep(record: PrepRecord) {
    if (userId && supabase) {
      const { error } = await supabase.from("interview_preps").delete().eq("id", record.id).eq("user_id", userId);
      if (error) { setNotice({ tone: "warning", title: "Could not delete this prep set", body: error.message }); return; }
    } else writeLocal(PREP_KEY, history.filter((item) => item.id !== record.id));
    setHistory((items) => items.filter((item) => item.id !== record.id));
    if (current?.id === record.id) { setCurrent(null); setSelectedPrepId(""); setDirty(false); }
    setNotice({ tone: "success", title: "Preparation set deleted", body: "Its saved answers and progress were removed from history." });
  }
  function startNew() { setCurrent(null); setSelectedPrepId(""); setDirty(false); setCategory("All questions"); setNotice(null); }

  if (loading) return <div className="interview-page page-enter"><div className="interview-loading"><RefreshCw className="interview-spin" size={18} /> Loading job matches and interview history...</div></div>;

  return <div className="interview-page page-enter">
    <div className="page-heading interview-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> INTERVIEW INTELLIGENCE</div><h1>Interview prep</h1><p className="page-subtitle">Practise what your target role is likely to explore. Build evidence-backed answers, one question at a time.</p></div>
      <div className="interview-privacy-chip"><ShieldCheck size={14} /> Private preparation</div>
    </div>
    {notice && <div className={"interview-notice interview-notice-" + notice.tone} role="status">
      <div>{notice.tone === "success" ? <CheckCircle2 size={17} /> : notice.tone === "warning" ? <AlertCircle size={17} /> : <Info size={17} />}</div>
      <div><strong>{notice.title}</strong><p>{notice.body}</p></div><button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15} /></button>
    </div>}
    <section className="interview-hero panel-card">
      <div className="interview-hero-copy">
        <span className="interview-overline"><Sparkles size={13} /> FROM JOB MATCH TO INTERVIEW PRACTICE</span>
        <h2>Prepare with a purpose.<br /><em>Not just a random question list.</em></h2>
        <p>Start from a saved job comparison. ProofMatch prioritises detected skill gaps, then adds DSA, CS fundamentals, project deep-dives and behavioural practice.</p>
        <div className="interview-hero-points"><span><CheckCircle2 size={14} /> Role-linked topics</span><span><CheckCircle2 size={14} /> Clear answer rubrics</span><span><CheckCircle2 size={14} /> Saved practice history</span></div>
      </div>
      <div className="interview-hero-art" aria-hidden="true"><div className="interview-art-ring" /><div className="interview-art-core"><Target size={27} /><span>YOUR<br />NEXT ROUND</span></div><div className="interview-art-float"><Check size={12} /> PRACTICE WITH EVIDENCE</div></div>
    </section>
    {!matches.length ? <section className="panel-card interview-empty">
      <div className="interview-empty-icon"><Target size={20} /></div><h3>Start with a job comparison</h3>
      <p>Interview prep needs a saved job description so the questions can reflect a real target role and its detected requirements.</p>
      <button className="button button-dark" onClick={onOpenJobs}>Open job matcher <ArrowRight size={14} /></button>
    </section> : <section className="panel-card interview-create">
      <div className="interview-create-copy"><div className="interview-steps"><span>01 · SELECT A ROLE</span><span>02 · GENERATE PRACTICE</span></div><h3>Create a focused interview set</h3><p>Pick a saved comparison. The set combines role-specific technical prompts with core SDE and behavioural questions.</p></div>
      <div className="interview-create-controls">
        <label className="interview-field"><span>Saved job comparison</span><select value={selectedMatchId} onChange={(event) => setSelectedMatchId(event.target.value)}>
          {matches.map((item) => <option key={item.id} value={item.id}>{item.title}{item.company ? " · " + item.company : ""}</option>)}
        </select></label>
        <button className="button button-dark" onClick={createPlan}><Sparkles size={14} /> Generate interview set <ArrowRight size={14} /></button>
      </div>
    </section>}
    {!!history.length && <section className="panel-card interview-history">
      <div className="interview-section-title"><div><h3><History size={15} /> Saved preparation sets</h3><p>Reopen an earlier session and continue where you left off.</p></div><span>{history.length} saved</span></div>
      <div className="interview-history-list">{history.map((item) => <div className={"interview-history-item" + (selectedPrepId === item.id ? " active" : "")} key={item.id}>
        <button className="interview-history-open" onClick={() => { setSelectedPrepId(item.id); setCurrent(null); }}>
          <span className="interview-history-icon"><FileText size={15} /></span><span className="interview-history-copy"><strong>{item.role}</strong><small>{item.company || "Company not specified"} · Updated {dateLabel(item.updatedAt)}</small></span><b>{item.progress}%</b>
        </button>
        <button className="interview-history-delete" onClick={() => deletePrep(item)} aria-label={"Delete prep for " + item.role}><Trash2 size={14} /></button>
      </div>)}</div>
    </section>}
    {current && <section className="interview-workspace">
      <div className="interview-workspace-toolbar">
        <div><div className="eyebrow"><span className="eyebrow-line" /> PRACTICE WORKSPACE</div><h2>{current.role}</h2><p>{current.company || "Company not specified"} · Created {dateLabel(current.plan.generatedAt)}{dirty ? " · Unsaved edits" : ""}</p></div>
        <div className="interview-actions">
          <button className="button button-quiet" onClick={() => exportPlan(current.plan)}><ArrowDownToLine size={14} /> Export</button>
          <button className="button button-quiet" onClick={startNew}><Plus size={14} /> New set</button>
          <button className="button button-dark" onClick={saveProgress} disabled={saving || !dirty}><Check size={14} /> {saving ? "Saving..." : "Save progress"}</button>
        </div>
      </div>
      <div className="interview-stats-grid">
        <div className="interview-stat panel-card"><span>PRACTICE COVERAGE</span><strong>{current.progress}%</strong><div className="interview-progress-track"><i style={{ width: current.progress + "%" }} /></div><small>Answers, checklist coverage and reviewed questions—not hiring probability.</small></div>
        <div className="interview-stat panel-card"><span>ANSWERS STARTED</span><strong>{answered} / {current.plan.questions.length}</strong><small>At least 20 words drafted for a question.</small></div>
        <div className="interview-stat panel-card"><span>RUBRIC POINTS CHECKED</span><strong>{rubricDone} / {rubricTotal}</strong><small>Self-reviewed points across the set.</small></div>
        <div className="interview-stat panel-card"><span>MARKED REVIEWED</span><strong>{reviewed} / {current.plan.questions.length}</strong><small>Questions you revisited after drafting.</small></div>
      </div>
      <div className="interview-focus-row">
        <div className="interview-focus-card panel-card"><strong><Target size={14} /> Priority gaps from this match</strong>
          {current.plan.focusGaps.length ? <div>{current.plan.focusGaps.map((item) => <span key={item}>{item}</span>)}</div> : <p>No missing required skills were detected. Use the questions to test depth and examples.</p>}
        </div>
        <div className="interview-focus-card panel-card"><strong><CheckCircle2 size={14} /> Resume signals to demonstrate</strong>
          {current.plan.strongSignals.length ? <div>{current.plan.strongSignals.map((item) => <span key={item}>{item}</span>)}</div> : <p>No matched skill signals were available. Prepare examples from coursework and projects.</p>}
        </div>
      </div>
      <div className="interview-question-toolbar"><div><h3>Question practice</h3><p>{questions.length} shown · Define the idea, explain your approach, give an example and discuss trade-offs.</p></div>
        <label className="interview-filter"><span>Filter</span><select value={category} onChange={(event) => setCategory(event.target.value)}>
          {["All questions", "Role-specific", "DSA", "CS fundamentals", "Project", "Behavioural"].map((item) => <option key={item}>{item}</option>)}
        </select></label>
      </div>
      <div className="interview-question-list">{questions.map((item, index) => <QuestionCard key={item.id} item={item} index={index + 1} onPatch={(patch) => patchQuestion(item.id, patch)} />)}</div>
      <div className="interview-integrity-note"><LockKeyhole size={15} /><p><strong>How feedback works:</strong> this is a transparent self-review rubric. ProofMatch does not claim to judge answer correctness or semantic quality automatically. Rehearse aloud, verify technical facts and use only examples you can defend.</p></div>
    </section>}
    <div className="interview-method-note"><Info size={13} /> Questions are generated from detected skill terms in the saved comparison. This is a practice aid, not leaked company questions, a hiring prediction or a guarantee.</div>
  </div>;
}

function QuestionCard({ item, index, onPatch }: { item: InterviewQuestion; index: number; onPatch: (patch: Partial<InterviewQuestion>) => void }) {
  const words = wordCount(item.answer);
  return <article className="interview-question-card panel-card">
    <div className="interview-question-top">
      <div className="interview-question-number">{String(index).padStart(2, "0")}</div>
      <div className="interview-question-heading"><div><span>{item.category}</span><span>{item.difficulty}</span><span><Clock3 size={11} /> {item.minutes} min</span></div><h4>{item.skill}</h4></div>
      <span className={"interview-question-status" + (item.reviewed ? " is-reviewed" : "")}>{item.reviewed ? "Reviewed" : words >= 20 ? "Draft" : "Not started"}</span>
    </div>
    <p className="interview-question-prompt">{item.prompt}</p>
    <label className="interview-answer-field"><span>Your answer <small>{words} words</small></span><textarea value={item.answer} onChange={(event) => onPatch({ answer: event.target.value, reviewed: false })} placeholder="Structure your response: define the idea, explain your approach, give an example, then discuss complexity or trade-offs..." rows={5} maxLength={12000} /></label>
    <div className="interview-rubric"><div className="interview-rubric-head"><strong>Self-review rubric</strong><small>{item.coveredRubric.length} of {item.rubric.length} covered</small></div>
      <div className="interview-rubric-list">{item.rubric.map((point) => <label key={point} className="interview-rubric-item">
        <input type="checkbox" checked={item.coveredRubric.includes(point)} onChange={(event) => {
          const coveredRubric = event.target.checked ? [...item.coveredRubric, point] : item.coveredRubric.filter((value) => value !== point);
          onPatch({ coveredRubric, reviewed: false });
        }} /><span>{point}</span>
      </label>)}</div>
    </div>
    <div className="interview-question-footer">
      <label className="interview-confidence"><span>Confidence (self-rated)</span><select value={item.confidence} onChange={(event) => onPatch({ confidence: Number(event.target.value), reviewed: false })}>
        <option value={1}>1 · Need help</option><option value={2}>2 · Unsure</option><option value={3}>3 · Getting there</option><option value={4}>4 · Confident</option><option value={5}>5 · Can teach it</option>
      </select></label>
      <button className={"interview-review-button" + (item.reviewed ? " done" : "")} onClick={() => onPatch({ reviewed: !item.reviewed })}>{item.reviewed ? <CheckCircle2 size={14} /> : <Check size={14} />} {item.reviewed ? "Reviewed" : "Mark reviewed"}</button>
    </div>
  </article>;
}
