import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  ArrowDownToLine, ArrowRight, BookOpen, BriefcaseBusiness, Check, CheckCircle2,
  Circle, Clock3, Flag, Layers3, LockKeyhole, Plus, RefreshCw, ShieldCheck,
  Sparkles, Target, Trash2, Trophy, X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import type { JobMatchResult } from "../jobs/matcher";
import { buildRoadmap, roadmapProgress } from "./planner";
import type { RoadmapPlan, RoadmapSourceMatch, RoadmapTask } from "./planner";
import "./roadmap.css";

interface MatchRecord extends RoadmapSourceMatch { description: string; }
interface RoadmapRecord {
  id: string;
  sourceMatchId: string | null;
  role: string;
  company: string;
  progress: number;
  createdAt: string;
  updatedAt: string;
  plan: RoadmapPlan;
}
type Props = { onOpenJobs: () => void; };

const MATCH_KEY = "proofmatch.job-matches.v1";
const ROADMAP_KEY = "proofmatch.skill-roadmaps.v1";

function readLocal<T>(key: string): T[] {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T[] : []; }
  catch { return []; }
}
function writeLocal<T>(key: string, values: T[]) {
  try { localStorage.setItem(key, JSON.stringify(values.slice(0, 20))); }
  catch { /* Keep the current roadmap visible if browser storage is full. */ }
}
function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}
function mapMatch(row: any): MatchRecord {
  return {
    id: row.id,
    title: row.job_title ?? row.title ?? "Untitled role",
    company: row.company_name ?? row.company ?? "",
    description: row.job_description ?? row.description ?? "",
    score: row.matching_score ?? row.score ?? null,
    resumeName: row.resume_file_name ?? row.resumeName ?? "Saved resume",
    result: (row.match_result ?? row.result) as JobMatchResult,
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
  };
}
function mapRoadmap(row: any): RoadmapRecord {
  const plan = row.roadmap as RoadmapPlan;
  return {
    id: row.id,
    sourceMatchId: row.source_job_match_id ?? null,
    role: row.job_title,
    company: row.company_name ?? "",
    progress: row.progress ?? roadmapProgress(plan),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    plan,
  };
}
function taskWeekLabel(week: number) {
  return ["", "Build the foundations", "Practise with small builds", "Create portfolio evidence", "Polish and present"][week] ?? "Roadmap";
}

export default function SkillRoadmap({ onOpenJobs }: Props) {
  const [userId, setUserId] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [roadmaps, setRoadmaps] = useState<RoadmapRecord[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState("");
  const [selectedRoadmapId, setSelectedRoadmapId] = useState("");
  const [current, setCurrent] = useState<RoadmapRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "warning" | "info"; title: string; body: string } | null>(null);

  useEffect(() => {
    let active = true;
    const hydrate = async (nextUserId: string | null) => {
      setLoading(true);
      setUserId(nextUserId);
      if (nextUserId && supabase) {
        const [matchResult, roadmapResult] = await Promise.all([
          supabase.from("job_matches")
            .select("id,job_title,company_name,job_description,matching_score,resume_file_name,match_result,created_at")
            .eq("user_id", nextUserId).order("created_at", { ascending: false }).limit(20),
          supabase.from("skill_roadmaps")
            .select("id,source_job_match_id,job_title,company_name,roadmap,progress,created_at,updated_at")
            .eq("user_id", nextUserId).order("updated_at", { ascending: false }).limit(20),
        ]);
        if (!active) return;
        if (matchResult.error) {
          setMatches([]);
          setNotice({ tone: "warning", title: "Job matches unavailable", body: matchResult.error.message });
        } else setMatches((matchResult.data ?? []).map(mapMatch));
        if (roadmapResult.error) {
          setRoadmaps([]);
          setNotice({ tone: "warning", title: "Roadmap history unavailable", body: roadmapResult.error.message });
        } else setRoadmaps((roadmapResult.data ?? []).map(mapRoadmap));
      } else {
        if (!active) return;
        setMatches(readLocal<MatchRecord>(MATCH_KEY).map(mapMatch));
        setRoadmaps(readLocal<RoadmapRecord>(ROADMAP_KEY));
      }
      if (active) setLoading(false);
    };
    if (!supabase) {
      void hydrate(null);
      return () => { active = false; };
    }
    supabase.auth.getSession().then(({ data }) => {
      if (active) void hydrate(data.session?.user.id ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void hydrate(session?.user.id ?? null);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!selectedMatchId && matches.length) setSelectedMatchId(matches[0].id);
    else if (selectedMatchId && !matches.some((item) => item.id === selectedMatchId)) setSelectedMatchId(matches[0]?.id ?? "");
  }, [matches, selectedMatchId]);

  useEffect(() => {
    if (selectedRoadmapId) {
      const item = roadmaps.find((roadmap) => roadmap.id === selectedRoadmapId);
      if (item) setCurrent(item);
      else setCurrent(null);
    } else setCurrent(null);
  }, [roadmaps, selectedRoadmapId]);

  const selectedMatch = useMemo(
    () => matches.find((item) => item.id === selectedMatchId) ?? null,
    [matches, selectedMatchId],
  );

  const completedTasks = current?.plan.tasks.filter((task) => task.completed).length ?? 0;
  const totalTasks = current?.plan.tasks.length ?? 0;

  async function createRoadmap() {
    if (!selectedMatch) {
      setNotice({ tone: "warning", title: "Choose a job comparison", body: "Run a Phase 3 job match first. Phase 4 uses its detected gaps to build the plan." });
      return;
    }
    setSaving(true);
    setNotice(null);
    const plan = buildRoadmap(selectedMatch);
    const createdAt = new Date().toISOString();
    const draft: RoadmapRecord = {
      id: crypto.randomUUID(),
      sourceMatchId: selectedMatch.id,
      role: selectedMatch.title,
      company: selectedMatch.company,
      progress: 0,
      createdAt,
      updatedAt: createdAt,
      plan,
    };
    try {
      if (userId && supabase) {
        const { data, error } = await supabase.from("skill_roadmaps").insert({
          user_id: userId,
          source_job_match_id: selectedMatch.id,
          job_title: draft.role,
          company_name: draft.company || null,
          roadmap: plan,
          progress: 0,
        }).select("id,source_job_match_id,job_title,company_name,roadmap,progress,created_at,updated_at").single();
        if (error) throw error;
        const saved = mapRoadmap(data);
        setRoadmaps((items) => [saved, ...items].slice(0, 20));
        setSelectedRoadmapId(saved.id);
        setNotice({ tone: "success", title: "Roadmap saved to your account", body: "Your four-week plan and progress are now stored in your private ProofMatch workspace." });
      } else {
        const next = [draft, ...roadmaps].slice(0, 20);
        writeLocal(ROADMAP_KEY, next);
        setRoadmaps(next);
        setSelectedRoadmapId(draft.id);
        setNotice({ tone: "success", title: "Roadmap saved on this device", body: "Your plan and progress are stored in this browser only." });
      }
    } catch (error) {
      setNotice({ tone: "warning", title: "Could not save roadmap", body: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(task: RoadmapTask) {
    if (!current || saving) return;
    const nextPlan: RoadmapPlan = {
      ...current.plan,
      tasks: current.plan.tasks.map((item) => item.id === task.id ? { ...item, completed: !item.completed } : item),
    };
    const now = new Date().toISOString();
    const updated: RoadmapRecord = {
      ...current,
      plan: nextPlan,
      progress: roadmapProgress(nextPlan),
      updatedAt: now,
    };
    setSaving(true);
    try {
      if (userId && supabase) {
        const { error } = await supabase.from("skill_roadmaps").update({
          roadmap: nextPlan,
          progress: updated.progress,
          updated_at: now,
        }).eq("id", current.id).eq("user_id", userId);
        if (error) throw error;
      } else {
        const next = roadmaps.map((item) => item.id === updated.id ? updated : item);
        writeLocal(ROADMAP_KEY, next);
      }
      setRoadmaps((items) => items.map((item) => item.id === updated.id ? updated : item));
      setNotice({ tone: "success", title: updated.progress === 100 ? "Roadmap completed" : "Progress saved", body: updated.progress === 100 ? "You completed every roadmap task. Keep your evidence and project links ready for interviews." : "Your progress has been saved." });
    } catch (error) {
      setNotice({ tone: "warning", title: "Progress was not saved", body: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteRoadmap(record: RoadmapRecord) {
    if (userId && supabase) {
      const { error } = await supabase.from("skill_roadmaps").delete().eq("id", record.id).eq("user_id", userId);
      if (error) {
        setNotice({ tone: "warning", title: "Could not delete roadmap", body: error.message });
        return;
      }
    } else writeLocal(ROADMAP_KEY, roadmaps.filter((item) => item.id !== record.id));
    const next = roadmaps.filter((item) => item.id !== record.id);
    if (!userId || !supabase) writeLocal(ROADMAP_KEY, next);
    setRoadmaps(next);
    if (selectedRoadmapId === record.id) setSelectedRoadmapId("");
    setNotice({ tone: "success", title: "Roadmap deleted", body: "The saved roadmap and progress were removed." });
  }

  function exportRoadmap() {
    if (!current) return;
    const lines = [
      "# " + current.role + " — Skill Roadmap",
      current.company ? "Company: " + current.company : "",
      "",
      current.plan.summary,
      "",
      "## Portfolio project",
      current.plan.projectTitle,
      current.plan.projectBrief,
      "",
      "## Tasks",
      ...[1,2,3,4].flatMap((week) => [
        "### Week " + week + " — " + taskWeekLabel(week),
        ...current.plan.tasks.filter((task) => task.week === week).map((task) =>
          "- [" + (task.completed ? "x" : " ") + "] " + task.title + " (" + task.estimatedHours + "h)\n  " + task.description + "\n  Deliverable: " + task.deliverable
        ),
        "",
      ]),
    ].filter((line) => line !== undefined);
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "proofmatch-skill-roadmap.md";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <div className="roadmap-page page-enter"><div className="roadmap-loading"><RefreshCw className="roadmap-spin" size={18}/> Preparing your learning roadmap...</div></div>;

  return (
    <div className="roadmap-page page-enter">
      <div className="page-heading roadmap-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line"/> PERSONALIZED SKILL DEVELOPMENT</div>
          <h1>Skill roadmap</h1>
          <p className="page-subtitle">Turn job requirements into weekly practice, portfolio proof and interview-ready evidence.</p>
        </div>
        <div className="roadmap-privacy-chip"><ShieldCheck size={14}/> Private progress tracking</div>
      </div>

      {notice && <div className={"roadmap-notice roadmap-notice-"+notice.tone} role="status">
        <div>{notice.tone==="success"?<CheckCircle2 size={17}/>:notice.tone==="warning"?<Target size={17}/>:<Sparkles size={17}/>}</div>
        <div><strong>{notice.title}</strong><p>{notice.body}</p></div>
        <button onClick={()=>setNotice(null)} aria-label="Dismiss"><X size={15}/></button>
      </div>}

      {!matches.length ? (
        <section className="roadmap-empty panel-card">
          <div className="roadmap-empty-icon"><BriefcaseBusiness size={22}/></div>
          <h3>Start with a real job comparison</h3>
          <p>Phase 4 builds a learning plan from your saved Phase 3 job matches. Create a job comparison first, then return here to turn its skill gaps into a weekly plan.</p>
          <button className="button button-dark" onClick={onOpenJobs}>Open Job matches <ArrowRight size={15}/></button>
        </section>
      ) : (
        <section className="roadmap-create panel-card">
          <div className="roadmap-create-copy">
            <div className="roadmap-step"><span>CREATE A PLAN</span><span>{matches.length} saved comparison{matches.length===1?"":"s"}</span></div>
            <h2>Choose the role you want to grow into.</h2>
            <p>Select a saved job match. ProofMatch will prioritise its missing required skills and turn the first few into a practical four-week plan.</p>
          </div>
          <div className="roadmap-create-controls">
            <label className="roadmap-field"><span>Source job comparison</span>
              <select value={selectedMatchId} onChange={(event)=>setSelectedMatchId(event.target.value)}>
                {matches.map((match)=><option key={match.id} value={match.id}>{match.title}{match.company?" · "+match.company:""}{match.score===null?"":" · "+match.score+"/100"}</option>)}
              </select>
            </label>
            <button className="button button-dark" onClick={()=>void createRoadmap()} disabled={!selectedMatch||saving}>
              {saving?<><RefreshCw className="roadmap-spin" size={15}/> Building...</>:<>Generate four-week roadmap <ArrowRight size={15}/></>}
            </button>
          </div>
        </section>
      )}

      {roadmaps.length>0 && (
        <section className="roadmap-saved panel-card">
          <div className="roadmap-section-title"><div><h3>Your saved roadmaps</h3><p>Open a plan to continue where you left off.</p></div><span>{roadmaps.length} saved</span></div>
          <div className="roadmap-saved-list">
            {roadmaps.map((record)=><button key={record.id} className={"roadmap-saved-item "+(selectedRoadmapId===record.id?"active":"")} onClick={()=>setSelectedRoadmapId(record.id)}>
              <span className="roadmap-saved-icon"><BookOpen size={16}/></span>
              <span className="roadmap-saved-copy"><strong>{record.role}</strong><small>{record.company||"Company not specified"} · {dateLabel(record.updatedAt)}</small></span>
              <span className="roadmap-saved-progress">{record.progress}%</span>
            </button>)}
          </div>
        </section>
      )}

      {current && (
        <section className="roadmap-detail">
          <div className="roadmap-detail-toolbar">
            <div><div className="eyebrow"><span className="eyebrow-line"/> YOUR FOUR-WEEK PLAN</div><h2>{current.role}</h2><p>{current.company||"Company not specified"} · Based on {current.plan.focusSkills.length} focus skills</p></div>
            <div className="roadmap-actions">
              <button className="button button-quiet" onClick={exportRoadmap}><ArrowDownToLine size={14}/> Export plan</button>
              <button className="button button-quiet roadmap-delete" onClick={()=>void deleteRoadmap(current)}><Trash2 size={14}/> Delete</button>
            </div>
          </div>

          <div className="roadmap-overview-grid">
            <div className="roadmap-progress-card panel-card">
              <div className="roadmap-progress-top"><span>YOUR PROGRESS</span><strong>{current.progress}%</strong></div>
              <div className="roadmap-progress-track"><i style={{width:current.progress+"%"}}/></div>
              <div className="roadmap-progress-bottom"><span>{completedTasks} of {totalTasks} tasks complete</span><span><Clock3 size={13}/> {current.plan.estimatedHours} planned hours</span></div>
            </div>
            <div className="roadmap-goal-card panel-card">
              <div className="roadmap-goal-icon"><Target size={17}/></div>
              <span>THE OUTCOME</span><strong>{current.plan.goal}</strong><p>{current.plan.summary}</p>
            </div>
          </div>

          <div className="roadmap-project-card panel-card">
            <div className="roadmap-project-top"><div className="roadmap-project-icon"><Layers3 size={18}/></div><div><span>PORTFOLIO PROJECT</span><h3>{current.plan.projectTitle}</h3></div><span className="roadmap-project-hours">{current.plan.estimatedHours}h total plan</span></div>
            <p>{current.plan.projectBrief}</p>
            <div className="roadmap-focus-skills">{current.plan.focusSkills.map(skill=><span key={skill}>{skill}</span>)}</div>
          </div>

          <div className="roadmap-weeks">
            {[1,2,3,4].map((week)=>{
              const tasks=current.plan.tasks.filter((task)=>task.week===week);
              const done=tasks.filter((task)=>task.completed).length;
              return <section className="roadmap-week panel-card" key={week}>
                <div className="roadmap-week-head"><div><span>WEEK {week}</span><h3>{taskWeekLabel(week)}</h3><p>{done} / {tasks.length} tasks complete</p></div><div className="roadmap-week-meter"><strong>{tasks.length?Math.round(done/tasks.length*100):0}%</strong><small>{tasks.reduce((sum,task)=>sum+task.estimatedHours,0)}h planned</small></div></div>
                <div className="roadmap-task-list">
                  {tasks.map((task)=><div className={"roadmap-task "+(task.completed?"is-complete":"")} key={task.id}>
                    <button className="roadmap-task-check" onClick={()=>void toggleTask(task)} disabled={saving} aria-label={(task.completed?"Mark incomplete: ":"Mark complete: ")+task.title}>{task.completed?<CheckCircle2 size={18}/>:<Circle size={18}/>}</button>
                    <div className="roadmap-task-content"><div className="roadmap-task-meta"><span>{task.phase}</span><span>{task.skill}</span><span>{task.estimatedHours}h</span></div><h4>{task.title}</h4><p>{task.description}</p><div className="roadmap-deliverable"><Flag size={13}/><span><b>Deliverable:</b> {task.deliverable}</span></div></div>
                  </div>)}
                </div>
              </section>;
            })}
          </div>

          {current.plan.laterSkills.length>0 && <div className="roadmap-later panel-card"><strong>Save these for your next cycle</strong><p>These additional detected gaps are not ignored; this four-week plan prioritises the first five so the workload stays manageable.</p><div>{current.plan.laterSkills.map(skill=><span key={skill}>{skill}</span>)}</div></div>}
          <div className="roadmap-method-note"><LockKeyhole size={13}/> Your roadmap is saved to your private account history. Complete tasks only when you have produced the stated evidence.</div>
        </section>
      )}

      <section className="roadmap-ethics">
        <div><ShieldCheck size={15}/><p><strong>Evidence over checklists.</strong> A completed task means you produced the deliverable. Do not add a skill to your resume until you can explain and demonstrate it.</p></div>
      </section>
    </div>
  );
}
