import { useEffect, useMemo, useState } from "react";
import type { FormEvent, CSSProperties } from "react";
import { AlertCircle, ArrowDownToLine, ArrowRight, BriefcaseBusiness, CheckCircle2, FileText, History, Info, Layers3, LockKeyhole, Plus, RefreshCw, ShieldCheck, Sparkles, Target, Trash2, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import type { ResumeAnalysis } from "../resume/analyzer";
import { matchJobToResume } from "./matcher";
import type { JobMatchResult } from "./matcher";
import "./jobs.css";

interface SavedResume { id:string;fileName:string;fileType:"PDF"|"DOCX";createdAt:string;analysis:ResumeAnalysis; }
interface MatchRecord { id:string;title:string;company:string;description:string;score:number|null;createdAt:string;resumeName:string;result:JobMatchResult; }
const RESUME_KEY="proofmatch.resume-history.v1", MATCH_KEY="proofmatch.job-matches.v1", MAX_DESCRIPTION=30000;
function readLocal<T>(key:string):T[]{try{const raw=localStorage.getItem(key);return raw?JSON.parse(raw) as T[]:[];}catch{return[];}}
function writeLocal<T>(key:string,value:T[]){try{localStorage.setItem(key,JSON.stringify(value.slice(0,20)));}catch{/* Keep current analysis visible if browser storage is full. */}}
function dateLabel(value:string){return new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric"}).format(new Date(value));}
function resumeRow(row:any):SavedResume{return{id:row.id,fileName:row.file_name,fileType:row.file_type,createdAt:row.created_at,analysis:row.analysis as ResumeAnalysis};}
function matchRow(row:any):MatchRecord{return{id:row.id,title:row.job_title,company:row.company_name??"",description:row.job_description,score:row.matching_score??null,createdAt:row.created_at,resumeName:row.resume_file_name??"Saved resume",result:row.match_result as JobMatchResult};}

export default function JobMatcher(){
  const [userId,setUserId]=useState<string|null>(null),[resumes,setResumes]=useState<SavedResume[]>([]),[history,setHistory]=useState<MatchRecord[]>([]);
  const [selectedId,setSelectedId]=useState(""),[title,setTitle]=useState(""),[company,setCompany]=useState(""),[description,setDescription]=useState("");
  const [current,setCurrent]=useState<MatchRecord|null>(null),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false);
  const [notice,setNotice]=useState<{tone:"success"|"warning"|"info";title:string;body:string}|null>(null);

  useEffect(()=>{
    let active=true;
    const hydrate=async(id:string|null)=>{
      setLoading(true);setUserId(id);
      if(id&&supabase){
        const [rr,mr]=await Promise.all([
          supabase.from("resume_analyses").select("id,file_name,file_type,analysis,created_at").eq("user_id",id).order("created_at",{ascending:false}).limit(12),
          supabase.from("job_matches").select("id,job_title,company_name,job_description,matching_score,resume_file_name,match_result,created_at").eq("user_id",id).order("created_at",{ascending:false}).limit(20),
        ]);
        if(!active)return;
        if(rr.error){setResumes([]);setNotice({tone:"warning",title:"Resume history unavailable",body:rr.error.message});}else setResumes((rr.data??[]).map(resumeRow));
        if(mr.error){setHistory([]);setNotice({tone:"warning",title:"Match history unavailable",body:mr.error.message});}else setHistory((mr.data??[]).map(matchRow));
      }else{
        if(!active)return;setResumes(readLocal<SavedResume>(RESUME_KEY));setHistory(readLocal<MatchRecord>(MATCH_KEY));
      }
      if(active)setLoading(false);
    };
    if(!supabase){void hydrate(null);return()=>{active=false;};}
    supabase.auth.getSession().then(({data})=>{if(active)void hydrate(data.session?.user.id??null);});
    const {data:listener}=supabase.auth.onAuthStateChange((_event,session)=>{void hydrate(session?.user.id??null);});
    return()=>{active=false;listener.subscription.unsubscribe();};
  },[]);
  useEffect(()=>{
    if(!selectedId&&resumes.length)setSelectedId(resumes[0].id);
    else if(selectedId&&!resumes.some(r=>r.id===selectedId))setSelectedId(resumes[0]?.id??"");
  },[resumes,selectedId]);
  const selected=useMemo(()=>resumes.find(r=>r.id===selectedId)??null,[resumes,selectedId]);

  async function runMatch(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!selected){setNotice({tone:"warning",title:"Choose a saved resume",body:"Analyse and save a resume in Resume workspace before matching it to a job."});return;}
    if(description.trim().length<80){setNotice({tone:"warning",title:"Add more of the job description",body:"Paste at least 80 characters so the matcher has enough context."});return;}
    setSaving(true);setNotice(null);
    const result=matchJobToResume(description.trim(),selected.analysis);
    const draft:MatchRecord={id:crypto.randomUUID(),title:title.trim()||"Untitled role",company:company.trim(),description:description.trim(),score:result.score,createdAt:new Date().toISOString(),resumeName:selected.fileName,result};
    setCurrent(draft);
    try{
      if(userId&&supabase){
        const {data,error}=await supabase.from("job_matches").insert({
          user_id:userId,resume_analysis_id:selected.id,resume_file_name:selected.fileName,job_title:draft.title,
          company_name:draft.company||null,job_description:draft.description,matching_score:result.score,match_result:result,
        }).select("id,job_title,company_name,job_description,matching_score,resume_file_name,match_result,created_at").single();
        if(error)throw error;
        const saved=matchRow(data);setCurrent(saved);setHistory(items=>[saved,...items.filter(item=>item.id!==saved.id)].slice(0,20));
        setNotice({tone:"success",title:"Match saved to your account",body:"Your result is in private history. The original resume file and full extracted resume text were not stored."});
      }else{
        const next=[draft,...history.filter(item=>item.id!==draft.id)].slice(0,20);writeLocal(MATCH_KEY,next);setHistory(next);
        setNotice({tone:"success",title:"Match saved on this device",body:"This result is stored in this browser only. Sign in to sync it across devices."});
      }
    }catch(error){setNotice({tone:"warning",title:"Result created but not saved",body:error instanceof Error?error.message:"Your result is visible now; please try again."});}
    finally{setSaving(false);}
  }
  function openMatch(record:MatchRecord){setCurrent(record);setTitle(record.title);setCompany(record.company);setDescription(record.description);}
  async function deleteMatch(record:MatchRecord){
    if(userId&&supabase){const {error}=await supabase.from("job_matches").delete().eq("id",record.id).eq("user_id",userId);if(error){setNotice({tone:"warning",title:"Could not delete this match",body:error.message});return;}}
    else writeLocal(MATCH_KEY,history.filter(item=>item.id!==record.id));
    setHistory(items=>items.filter(item=>item.id!==record.id));if(current?.id===record.id)setCurrent(null);
    setNotice({tone:"success",title:"Match deleted",body:"The saved job description and result were removed from history."});
  }
  function exportMatch(){if(!current)return;const blob=new Blob([JSON.stringify({product:"ProofMatch",jobTitle:current.title,company:current.company,resumeFile:current.resumeName,createdAt:current.createdAt,result:current.result,disclaimer:"Explainable text-based matching estimate, not an employer ATS score or hiring prediction."},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="proofmatch-job-match.json";a.click();URL.revokeObjectURL(url);}
  function newMatch(){setCurrent(null);setTitle("");setCompany("");setDescription("");setNotice(null);}

  if(loading)return <div className="job-page page-enter"><div className="job-loading"><RefreshCw className="job-spin" size={18}/> Loading resumes and match history...</div></div>;
  return <div className="job-page page-enter">
    <div className="page-heading job-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> JOB DESCRIPTION INTELLIGENCE</div><h1>Job matches</h1><p className="page-subtitle">Compare a real role with evidence in your saved resume. See the gaps before you apply.</p></div><div className="job-privacy-chip"><ShieldCheck size={14}/> Private analysis</div></div>
    {notice&&<div className={"job-notice job-notice-"+notice.tone} role="status"><div>{notice.tone==="success"?<CheckCircle2 size={17}/>:notice.tone==="warning"?<AlertCircle size={17}/>:<Info size={17}/>}</div><div><strong>{notice.title}</strong><p>{notice.body}</p></div><button onClick={()=>setNotice(null)} aria-label="Dismiss"><X size={15}/></button></div>}
    <section className="job-intro-card"><div className="job-intro-copy"><span className="job-overline"><Sparkles size={13}/> TURN A JOB POST INTO A CLEAR PLAN</span><h2>Know what the role asks.<br/><em>Know what your resume proves.</em></h2><p>Paste a job description and choose a saved resume. ProofMatch checks skills, preferred requirements and supporting resume sections.</p><div className="job-intro-points"><span><CheckCircle2 size={14}/> Required vs preferred</span><span><CheckCircle2 size={14}/> Evidence and skill gaps</span><span><CheckCircle2 size={14}/> Action plan</span></div></div><div className="job-intro-art" aria-hidden="true"><div className="job-art-doc"><div/><div/><div/><i/><div/><div/><i/><div/><div/></div><div className="job-art-match"><Target size={18}/><span><b>Role fit</b><small>Evidence first</small></span></div><div className="job-art-spark">✳</div></div></section>

    {!resumes.length?<section className="job-empty panel-card"><div className="job-empty-icon"><FileText size={22}/></div><h3>No saved resume found</h3><p>Open Resume workspace, analyse a PDF or DOCX, then choose <strong>Save report</strong>. Your saved analysis will appear here.</p><div className="job-empty-note"><LockKeyhole size={14}/> The original resume file never leaves your device.</div></section>:
    <section className="job-layout">
      <form className="job-form panel-card" onSubmit={runMatch}>
        <div className="job-card-heading"><div><span className="job-step">STEP 01</span><h3>Choose your resume</h3><p>Use a saved Phase 2 analysis as your evidence base.</p></div><span className="job-resume-count">{resumes.length} saved</span></div>
        <label className="job-field"><span>Resume to compare</span><select value={selectedId} onChange={e=>setSelectedId(e.target.value)}>{resumes.map(resume=><option key={resume.id} value={resume.id}>{resume.fileName} · {resume.fileType}</option>)}</select></label>
        {selected&&<div className="job-resume-summary"><span className="job-resume-icon"><FileText size={17}/></span><div><strong>{selected.fileName}</strong><small>{selected.analysis.skills.length} detected skills · {selected.analysis.score}/100 resume readiness</small></div><small>{dateLabel(selected.createdAt)}</small></div>}
        <div className="job-divider"/><div className="job-card-heading job-heading-tight"><div><span className="job-step">STEP 02</span><h3>Add the job description</h3><p>Paste the complete role description for a more useful comparison.</p></div></div>
        <div className="job-form-grid">
          <label className="job-field"><span>Target role <small>Optional</small></span><input value={title} onChange={e=>setTitle(e.target.value)} maxLength={140} placeholder="e.g. Software Development Engineer"/></label>
          <label className="job-field"><span>Company <small>Optional</small></span><input value={company} onChange={e=>setCompany(e.target.value)} maxLength={140} placeholder="e.g. Example Technologies"/></label>
          <label className="job-field job-field-wide"><span>Job description</span><textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={MAX_DESCRIPTION} rows={11} placeholder={"Paste responsibilities, required qualifications and preferred skills here...\n\nInclude the complete description, not only the job title."} required/></label>
        </div>
        <div className="job-form-footer"><span><LockKeyhole size={13}/> {description.length.toLocaleString("en-IN")} / 30,000 characters</span><button className="button button-dark" type="submit" disabled={saving||!selected||description.trim().length<80}>{saving?<><RefreshCw className="job-spin" size={15}/> Matching...</>:<>Analyse job fit <ArrowRight size={15}/></>}</button></div>
        <p className="job-privacy-note"><ShieldCheck size={13}/> The pasted job description and result are saved to your private history. The original resume file and full extracted resume text remain on your device.</p>
      </form>
      <aside className="job-side"><div className="job-how-card panel-card"><div className="job-how-icon"><Layers3 size={18}/></div><h3>How the match is calculated</h3><div className="job-weight-row"><span>Required skill coverage</span><strong>70%</strong></div><div className="job-weight-row"><span>Preferred skill coverage</span><strong>10%</strong></div><div className="job-weight-row"><span>Resume evidence sections</span><strong>15%</strong></div><div className="job-weight-row"><span>Impact writing signals</span><strong>5%</strong></div><p>No paid AI model call. This is a transparent, local rules engine.</p></div><div className="job-side-tip"><Sparkles size={16}/><p><strong>Keep it honest</strong> A missing skill is a practice target, not a keyword to add without evidence.</p></div><div className="job-side-privacy"><LockKeyhole size={14}/> Signed-in history is protected with database row-level security.</div></aside>
    </section>}

    {current&&<section className="job-results">
      <div className="job-result-toolbar"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR ROLE COMPARISON</div><h2>{current.title}</h2><p>{current.company||"Company not specified"} · Compared with {current.resumeName}</p></div><div className="job-result-actions"><button className="button button-quiet" onClick={exportMatch}><ArrowDownToLine size={14}/> Export JSON</button><button className="button button-dark" onClick={newMatch}><Plus size={14}/> New match</button></div></div>
      <div className="job-score-layout">
        <div className="job-score-card panel-card"><div className="job-score-ring" style={{"--score-angle":((current.result.score??0)*3.6)+"deg"} as CSSProperties}><div><strong>{current.result.score===null?"—":current.result.score}</strong><small>match estimate</small></div></div><div className="job-score-copy"><span className="job-score-label">{current.result.label}</span><h3>Evidence before assumptions.</h3><p>{current.result.detectedCount} role skills detected. Confidence: <strong>{current.result.confidence}</strong>.</p></div><div className="job-score-stats"><div><strong>{current.result.matchedRequired}/{current.result.requiredCount}</strong><small>Required found</small></div><div><strong>{current.result.matchedPreferred}/{current.result.preferredCount}</strong><small>Preferred found</small></div><div><strong>{current.result.evidenceSections.length}/3</strong><small>Evidence sections</small></div><div><strong>{current.result.detectedCount}</strong><small>Skills detected</small></div></div></div>
        <div className="job-evidence-card panel-card"><div className="job-card-heading"><div><h3>Resume evidence</h3><p>Signals in the saved Phase 2 report.</p></div><ShieldCheck size={18}/></div><div className="job-evidence-chips">{current.result.evidenceSections.length?current.result.evidenceSections.map(item=><span key={item}><CheckCircle2 size={13}/> {item}</span>):<small>No Projects, Experience or Education sections found.</small>}</div><div className="job-evidence-notes">{current.result.evidenceNotes.map(item=><p key={item}><Info size={13}/> {item}</p>)}</div></div>
      </div>
      {current.result.detectedCount>0&&<div className="job-requirement-grid">
        <div className="job-requirement-card panel-card"><div className="job-card-heading"><div><h3>Skill-by-skill comparison</h3><p>Detected requirements and their status in your saved resume.</p></div></div><div className="job-skill-list">{current.result.skills.map(skill=><div className="job-skill-row" key={skill.name}><span className={"job-skill-status "+(skill.matched?"is-matched":"is-missing")}>{skill.matched?<CheckCircle2 size={15}/>:<AlertCircle size={15}/>}</span><div className="job-skill-name"><strong>{skill.name}</strong><small>{skill.category} · {skill.preferred?"Preferred":"Required"}</small></div><span className="job-skill-evidence">{skill.evidence}</span><b className={"job-skill-pill "+(skill.matched?"pill-matched":"pill-missing")}>{skill.matched?"Detected":"Not detected"}</b></div>)}</div></div>
        <div className="job-gap-card panel-card"><div className="job-card-heading"><div><h3>Priority gaps</h3><p>Start with the requirements that matter most.</p></div><Target size={18}/></div>{current.result.missingRequired.length?<div className="job-gap-list">{current.result.missingRequired.map(item=><div key={item}><span/><strong>{item}</strong><small>Required skill not detected</small></div>)}</div>:<p className="job-no-gaps"><CheckCircle2 size={18}/> No required-skill gaps detected. Review manually.</p>}{current.result.missingPreferred.length>0&&<div className="job-preferred-gaps"><strong>Preferred gaps</strong><span>{current.result.missingPreferred.join(" · ")}</span></div>}</div>
      </div>}
      <div className="job-recommendation-card panel-card"><div className="job-card-heading"><div><h3>Your next actions</h3><p>Practical steps based on this comparison.</p></div><Sparkles size={18}/></div><ol>{current.result.recommendations.map(item=><li key={item}>{item}</li>)}</ol></div>
      <div className="job-limitations">{current.result.limitations.map(item=><p key={item}><Info size={13}/> {item}</p>)}</div>
    </section>}

    <section className="job-history-card panel-card"><div className="job-card-heading"><div><h3>Recent job comparisons</h3><p>Pick up where you left off.</p></div><span className="job-resume-count">{history.length} saved</span></div>{!history.length?<div className="job-history-empty"><History size={19}/><div><strong>No comparisons yet</strong><small>Your saved role analyses appear here.</small></div></div>:<div className="job-history-list">{history.map(record=><div className="job-history-row" key={record.id}><button className="job-history-open" onClick={()=>openMatch(record)}><BriefcaseBusiness size={16}/><span><strong>{record.title}</strong><small>{record.company||"Company not specified"} · {dateLabel(record.createdAt)}</small></span><b>{record.score===null?"—":record.score+"/100"}</b></button><button className="job-history-delete" onClick={()=>void deleteMatch(record)} aria-label={"Delete "+record.title}><Trash2 size={15}/></button></div>)}</div>}</section>
    <p className="job-method-note"><LockKeyhole size={13}/> Match scores help prioritise preparation; they do not guarantee ATS passage, interviews or hiring outcomes.</p>
  </div>;
}
