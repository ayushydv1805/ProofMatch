import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, CSSProperties } from "react";
import {
  Activity, AlertCircle, ArrowDownToLine, ArrowRight, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleAlert, CloudUpload, FileCheck2, FileText,
  FileType2, FolderOpen, Github, History, Info, Lightbulb, LockKeyhole,
  RefreshCw, ShieldCheck, Sparkles, Target, Trash2, UploadCloud, X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { analyzeResume } from "./analyzer";
import type { ResumeAnalysis, ResumeCheck } from "./analyzer";
import { extractResumeText } from "./extract";
import "./resume.css";

type ResumeFormat = "PDF" | "DOCX";
interface ResumeReport {
  id: string;
  fileName: string;
  fileType: ResumeFormat;
  fileSize: number;
  createdAt: string;
  analysis: ResumeAnalysis;
}
type Props = { userId: string | null };

const HISTORY_KEY = "proofmatch.resume-history.v1";
const MAX_BYTES = 8 * 1024 * 1024;

function readLocalHistory(): ResumeReport[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as ResumeReport[]) : [];
  } catch {
    return [];
  }
}
function writeLocalHistory(reports: ResumeReport[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(reports.slice(0, 12)));
}
function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}
function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}
function statusLabel(status: ResumeCheck["status"]): string {
  if (status === "good") return "Looking good";
  if (status === "missing") return "Missing";
  return "Needs attention";
}
function statusIcon(status: ResumeCheck["status"]) {
  if (status === "good") return <CheckCircle2 size={17} />;
  if (status === "missing") return <CircleAlert size={17} />;
  return <AlertCircle size={17} />;
}

export default function ResumeWorkspace({ userId }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [current, setCurrent] = useState<ResumeReport | null>(null);
  const [previewText, setPreviewText] = useState("");
  const [history, setHistory] = useState<ResumeReport[]>([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showText, setShowText] = useState(false);
  const [notice, setNotice] = useState<{ tone: "good" | "warn" | "info"; title: string; body: string } | null>(null);

  useEffect(() => {
    if (!userId || !supabase) {
      setHistory(readLocalHistory());
      return;
    }
    let active = true;
    setHistoryLoading(true);
    supabase.from("resume_analyses")
      .select("id, file_name, file_type, file_size, score, resume_profile, analysis, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setNotice({ tone: "warn", title: "History could not load", body: error.message });
          setHistory([]);
        } else {
          const rows: ResumeReport[] = (data ?? []).map((row: any) => ({
            id: row.id,
            fileName: row.file_name,
            fileType: row.file_type,
            fileSize: row.file_size,
            createdAt: row.created_at,
            analysis: row.analysis as ResumeAnalysis,
          }));
          setHistory(rows);
        }
        setHistoryLoading(false);
      });
    return () => { active = false; };
  }, [userId]);

  const readiness = useMemo(() => current?.analysis.score ?? 0, [current]);

  function validateFile(candidate: File): boolean {
    const name = candidate.name.toLowerCase();
    if (!name.endsWith(".pdf") && !name.endsWith(".docx")) {
      setNotice({ tone: "warn", title: "Unsupported file", body: "Choose a PDF or DOCX resume. Older DOC files are not supported." });
      return false;
    }
    if (candidate.size > MAX_BYTES) {
      setNotice({ tone: "warn", title: "File is too large", body: "The maximum supported file size is 8 MB." });
      return false;
    }
    if (candidate.size === 0) {
      setNotice({ tone: "warn", title: "This file is empty", body: "Choose a resume that contains readable content." });
      return false;
    }
    setFile(candidate);
    setCurrent(null);
    setPreviewText("");
    setShowText(false);
    setNotice(null);
    return true;
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const candidate = event.target.files?.[0];
    if (candidate) validateFile(candidate);
    event.target.value = "";
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const candidate = event.dataTransfer.files?.[0];
    if (candidate) validateFile(candidate);
  }

  async function runAnalysis() {
    if (!file) return;
    setBusy(true);
    setNotice(null);
    try {
      const format: ResumeFormat = file.name.toLowerCase().endsWith(".pdf") ? "PDF" : "DOCX";
      const extracted = await extractResumeText(file);
      if (extracted.text.trim().length < 35) {
        throw new Error("We couldn't find enough selectable text. This may be a scanned/image-only PDF. Try a text-based PDF or DOCX; OCR is not enabled in this privacy-first version.");
      }
      const analysis = analyzeResume(extracted.text, format, extracted.pageCount, extracted.warnings);
      const report: ResumeReport = {
        id: crypto.randomUUID(),
        fileName: file.name,
        fileType: format,
        fileSize: file.size,
        createdAt: new Date().toISOString(),
        analysis,
      };
      setCurrent(report);
      setPreviewText(extracted.text);
      setNotice({ tone: "good", title: "Resume analysed", body: "Your file was processed in this browser. The original document was not uploaded." });
    } catch (error) {
      setNotice({
        tone: "warn",
        title: "Could not analyse this file",
        body: error instanceof Error ? error.message : "Please try another PDF or DOCX file.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function saveReport() {
    if (!current) return;
    setSaving(true);
    try {
      if (userId && supabase) {
        const { data, error } = await supabase.from("resume_analyses").insert({
          user_id: userId,
          file_name: current.fileName,
          file_type: current.fileType,
          file_size: current.fileSize,
          score: current.analysis.score,
          resume_profile: current.analysis.contact,
          analysis: current.analysis,
        }).select("id, file_name, file_type, file_size, analysis, created_at").single();
        if (error) throw error;
        const saved: ResumeReport = {
          id: data.id,
          fileName: data.file_name,
          fileType: data.file_type,
          fileSize: data.file_size,
          createdAt: data.created_at,
          analysis: data.analysis as ResumeAnalysis,
        };
        setHistory((items) => [saved, ...items.filter((item) => item.id !== saved.id)].slice(0, 12));
        setCurrent(saved);
        setNotice({ tone: "good", title: "Saved to your account", body: "The extracted report and analysis are now in your private ProofMatch history. The original file and full document text were not stored." });
      } else {
        const next = [current, ...history.filter((item) => item.id !== current.id)].slice(0, 12);
        writeLocalHistory(next);
        setHistory(next);
        setNotice({ tone: "good", title: "Saved on this device", body: "This report is stored in this browser only. Sign in to keep history synced to your account." });
      }
    } catch (error) {
      setNotice({ tone: "warn", title: "Could not save report", body: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  async function deleteReport(report: ResumeReport) {
    if (userId && supabase) {
      const { error } = await supabase.from("resume_analyses").delete().eq("id", report.id).eq("user_id", userId);
      if (error) {
        setNotice({ tone: "warn", title: "Could not delete report", body: error.message });
        return;
      }
    } else {
      const next = history.filter((item) => item.id !== report.id);
      writeLocalHistory(next);
    }
    setHistory((items) => items.filter((item) => item.id !== report.id));
    if (current?.id === report.id) {
      setCurrent(null);
      setPreviewText("");
    }
    setNotice({ tone: "good", title: "Report deleted", body: "The saved analysis has been removed from your history." });
  }

  function exportReport() {
    if (!current) return;
    const report = {
      product: "ProofMatch",
      fileName: current.fileName,
      analyzedAt: current.analysis.analyzedAt,
      score: current.analysis.score,
      scoreLabel: current.analysis.scoreLabel,
      note: "This is a transparent rule-based resume readiness estimate, not an ATS pass guarantee.",
      contact: current.analysis.contact,
      skills: current.analysis.skills,
      sections: current.analysis.sections,
      checks: current.analysis.checks,
      breakdown: current.analysis.breakdown,
      strengths: current.analysis.strengths,
      priorities: current.analysis.priorities,
      warnings: current.analysis.warnings,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "proofmatch-" + current.fileName.replace(/\.[^.]+$/, "") + "-report.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function openHistory(report: ResumeReport) {
    setCurrent(report);
    setFile(null);
    setPreviewText("");
    setShowText(false);
  }

  function startNew() {
    setFile(null);
    setCurrent(null);
    setPreviewText("");
    setShowText(false);
    setNotice(null);
  }

  return (
    <div className="resume-page page-enter">
      <div className="page-heading resume-page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> RESUME INTELLIGENCE</div>
          <h1>Resume workspace</h1>
          <p className="page-subtitle">Understand how clearly your experience, projects and skills come through.</p>
        </div>
        <div className="resume-privacy-chip"><ShieldCheck size={14} /> Processed in your browser</div>
      </div>

      {notice && (
        <div className={"resume-notice resume-notice-" + notice.tone} role="status">
          <div>{notice.tone === "good" ? <CheckCircle2 size={17} /> : notice.tone === "warn" ? <AlertCircle size={17} /> : <Info size={17} />}</div>
          <div><strong>{notice.title}</strong><p>{notice.body}</p></div>
          <button onClick={() => setNotice(null)} aria-label="Dismiss message"><X size={15} /></button>
        </div>
      )}

      {!current && (
        <section className="resume-intro-card">
          <div className="resume-intro-copy">
            <span className="resume-overline"><Sparkles size={13} /> A CLEARER FIRST IMPRESSION</span>
            <h2>Your resume, understood.<br /><em>Your next move, clearer.</em></h2>
            <p>Upload a text-based PDF or DOCX. ProofMatch extracts the content locally, then checks structure, readability, skills and impact writing.</p>
            <div className="resume-intro-points">
              <span><Check size={14} /> PDF and DOCX</span>
              <span><Check size={14} /> No automatic file upload</span>
              <span><Check size={14} /> Actionable feedback</span>
            </div>
          </div>
          <div className="resume-intro-art" aria-hidden="true">
            <div className="resume-art-sheet"><div className="resume-art-head" /><div className="resume-art-line long" /><div className="resume-art-line" /><div className="resume-art-section" /><div className="resume-art-line long" /><div className="resume-art-line medium" /><div className="resume-art-section" /><div className="resume-art-line long" /><div className="resume-art-line short" /></div>
            <div className="resume-art-check"><CheckCircle2 size={22} /><span><b>Clearer story</b><small>One step at a time</small></span></div>
            <div className="resume-art-star">✳</div>
          </div>
        </section>
      )}

      {!current && (
        <section className="resume-upload-layout">
          <div className="resume-upload-card">
            <div className="resume-card-heading">
              <div><h3>Upload your resume</h3><p>One file at a time · Maximum size 8 MB</p></div>
              <span className="resume-step-pill">STEP 1 OF 1</span>
            </div>
            <div
              className={"resume-dropzone " + (dragging ? "is-dragging" : "") + (file ? " has-file" : "")}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") inputRef.current?.click(); }}
            >
              <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={onInputChange} hidden />
              <div className="resume-upload-icon">{file ? <FileCheck2 size={25} /> : <CloudUpload size={26} />}</div>
              {file ? (
                <>
                  <strong>{file.name}</strong>
                  <span>{formatBytes(file.size)} · {file.name.toLowerCase().endsWith(".pdf") ? "PDF document" : "Word document"}</span>
                  <em>Choose a different file</em>
                </>
              ) : (
                <>
                  <strong>Drop your resume here</strong>
                  <span>or click to browse files from your device</span>
                  <em>PDF or DOCX · Up to 8 MB</em>
                </>
              )}
            </div>
            <div className="resume-upload-actions">
              <span><LockKeyhole size={13} /> Your original file stays on this device.</span>
              <button className="button button-dark" onClick={runAnalysis} disabled={!file || busy}>
                {busy ? <><RefreshCw className="spin-icon" size={15} /> Analysing...</> : <>Analyse resume <ArrowRight size={15} /></>}
              </button>
            </div>
            <div className="resume-upload-foot">
              <div><FileText size={17} /><span><b>PDF</b><small>Text-based documents</small></span></div>
              <div><FileType2 size={17} /><span><b>DOCX</b><small>Word documents</small></span></div>
              <div><ShieldCheck size={17} /><span><b>Private</b><small>Processed locally</small></span></div>
            </div>
          </div>
          <aside className="resume-how-card">
            <div className="resume-how-icon"><Target size={18} /></div>
            <h3>What gets checked?</h3>
            <div className="resume-how-list">
              <div><span>01</span><p><b>Contact and structure</b><small>Recognized sections and useful contact details.</small></p></div>
              <div><span>02</span><p><b>Skills and projects</b><small>Skills, projects and practical evidence in the text.</small></p></div>
              <div><span>03</span><p><b>Impact and clarity</b><small>Action verbs, measurable outcomes and document length.</small></p></div>
            </div>
            <div className="resume-how-note"><Info size={14} /><span>The score is a transparent checklist estimate, not a guarantee of passing an employer's ATS.</span></div>
          </aside>
        </section>
      )}

      {current && (
        <div className="resume-results page-enter">
          <div className="resume-result-toolbar">
            <div className="resume-result-file"><div className="resume-file-icon">{current.fileType === "PDF" ? <FileText size={18} /> : <FileType2 size={18} />}</div><div><strong>{current.fileName}</strong><span>Analysed {formatDate(current.analysis.analyzedAt)} · {formatBytes(current.fileSize)}</span></div></div>
            <div className="resume-result-actions">
              <button className="button button-quiet" onClick={exportReport}><ArrowDownToLine size={14} /> Export report</button>
              <button className="button button-quiet" onClick={startNew}><RefreshCw size={14} /> New analysis</button>
            </div>
          </div>

          <div className="resume-score-grid">
            <section className="resume-score-card">
              <div className="resume-card-heading"><div><h3>Resume readiness</h3><p>A rules-based estimate from the content we could read.</p></div><span className="resume-score-tag">YOUR REPORT</span></div>
              <div className="resume-score-main">
                <div className="resume-score-ring" style={{ "--score-angle": (readiness * 3.6) + "deg" } as CSSProperties}>
                  <div><strong>{readiness}</strong><small>out of 100</small></div>
                </div>
                <div className="resume-score-copy"><span className="resume-score-label">{current.analysis.scoreLabel}</span><h2>{readiness >= 70 ? "Good momentum." : "A few changes can help."}</h2><p>This score reflects structure and writing signals detected in your document. It is not an employer ATS result.</p></div>
              </div>
              <div className="resume-score-stats">
                <div><strong>{current.analysis.wordCount}</strong><span>Words found</span></div>
                <div><strong>{current.analysis.sections.filter((section) => section.found).length}/7</strong><span>Sections found</span></div>
                <div><strong>{current.analysis.skills.length}</strong><span>Skills detected</span></div>
                <div><strong>{current.analysis.bulletCount}</strong><span>Bullet points</span></div>
              </div>
            </section>
            <section className="resume-score-card resume-breakdown-card">
              <div className="resume-card-heading"><div><h3>Score breakdown</h3><p>Where this estimate comes from.</p></div><Activity size={17} /></div>
              <div className="resume-breakdown-list">
                {current.analysis.breakdown.map((item) => (
                  <div className="resume-breakdown-row" key={item.label}>
                    <div className="resume-breakdown-title"><b>{item.label}</b><strong>{item.score}<small>/{item.max}</small></strong></div>
                    <div className="resume-breakdown-track"><i style={{ width: (item.score / item.max * 100) + "%" }} /></div>
                    <p>{item.detail}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="resume-detail-grid">
            <section className="resume-detail-card">
              <div className="resume-card-heading"><div><h3>What is already working</h3><p>Signals identified in the document.</p></div><span className="resume-count-pill">{current.analysis.strengths.length}</span></div>
              <div className="resume-feedback-list good-list">{current.analysis.strengths.map((item) => <div key={item}><CheckCircle2 size={16} /><span>{item}</span></div>)}</div>
              <div className="resume-card-subheading"><Lightbulb size={16} /><b>Recommended next steps</b></div>
              <div className="resume-feedback-list priority-list">{current.analysis.priorities.map((item) => <div key={item}><ArrowRight size={15} /><span>{item}</span></div>)}</div>
            </section>

            <section className="resume-detail-card resume-contact-card">
              <div className="resume-card-heading"><div><h3>Extracted candidate details</h3><p>Detected from the document text.</p></div><ShieldCheck size={17} /></div>
              <div className="resume-contact-list">
                <div><span>Name</span><strong>{current.analysis.contact.name || "Not detected"}</strong></div>
                <div><span>Email</span><strong>{current.analysis.contact.email || "Not detected"}</strong></div>
                <div><span>Phone</span><strong>{current.analysis.contact.phone || "Not detected"}</strong></div>
                <div><span>LinkedIn</span><strong>{current.analysis.contact.linkedin || "Not detected"}</strong></div>
                <div><span>Website / GitHub</span><strong>{current.analysis.contact.website || "Not detected"}</strong></div>
              </div>
              <div className="resume-privacy-foot"><LockKeyhole size={13} /> These details are only saved when you choose to save this report.</div>
            </section>
          </div>

          <section className="resume-detail-card resume-checks-card">
            <div className="resume-card-heading"><div><h3>Resume quality checks</h3><p>Each check includes the signal we found and a practical recommendation.</p></div><span className="resume-count-pill">{current.analysis.checks.filter((check) => check.status === "good").length} passed</span></div>
            <div className="resume-check-grid">
              {current.analysis.checks.map((check) => (
                <article className={"resume-check-item check-" + check.status} key={check.id}>
                  <div className="resume-check-top"><div className="resume-check-icon">{statusIcon(check.status)}</div><span>{statusLabel(check.status)}</span></div>
                  <h4>{check.title}</h4>
                  <p>{check.detail}</p>
                  <div className="resume-check-recommendation"><b>Next step</b><span>{check.recommendation}</span></div>
                </article>
              ))}
            </div>
          </section>

          <div className="resume-detail-grid resume-bottom-grid">
            <section className="resume-detail-card">
              <div className="resume-card-heading"><div><h3>Detected skills</h3><p>Recognized technical terms in your resume text.</p></div><span className="resume-count-pill">{current.analysis.skills.length}</span></div>
              {current.analysis.skills.length ? <div className="resume-skill-chips">{current.analysis.skills.map((skill) => <span key={skill}>{skill}</span>)}</div> : <div className="resume-empty-inline">No terms from the current technical vocabulary were recognized. Check your Skills section and spelling.</div>}
              <p className="resume-disclaimer">Skill detection checks for text matches only. It does not verify proficiency or project ownership.</p>
            </section>
            <section className="resume-detail-card">
              <div className="resume-card-heading"><div><h3>Section recognition</h3><p>Common resume headings found in your file.</p></div><span className="resume-count-pill">{current.analysis.sections.filter((section) => section.found).length}/7</span></div>
              <div className="resume-section-list">
                {current.analysis.sections.map((section) => <div key={section.key} className={section.found ? "section-found" : ""}><span>{section.found ? <Check size={13} /> : <X size={13} />}</span><b>{section.label}</b><small>{section.found ? section.lineCount + " content lines" : "Not detected"}</small></div>)}
              </div>
            </section>
          </div>

          {current.analysis.warnings.length > 0 && <section className="resume-warning-card"><div><AlertCircle size={17} /><b>Extraction notes</b></div>{current.analysis.warnings.map((warning) => <p key={warning}>{warning}</p>)}</section>}

          {previewText && <section className="resume-detail-card resume-preview-card">
            <button className="resume-preview-toggle" onClick={() => setShowText((value) => !value)}><div><h3>Parsed text preview</h3><p>Review a small excerpt of what the parser could read. This text is not stored in report history.</p></div>{showText ? <ChevronDown size={18} /> : <ChevronRight size={18} />}</button>
            {showText && <pre>{previewText.slice(0, 3500)}{previewText.length > 3500 ? "\n\n… preview shortened …" : ""}</pre>}
          </section>}

          <div className="resume-save-strip">
            <div><div className="resume-save-icon"><History size={18} /></div><div><b>{userId ? "Keep this report in your account" : "Keep this report on this device"}</b><p>{userId ? "Save extracted contact details and analysis to your private ProofMatch history. The original document and full text are not uploaded." : "Save a local report summary in this browser. Sign in to sync history across devices."}</p></div></div>
            <button className="button button-dark" onClick={saveReport} disabled={saving}>{saving ? "Saving..." : userId ? "Save to account" : "Save on device"} <ArrowRight size={14} /></button>
          </div>
        </div>
      )}

      <section className="resume-history-section">
        <div className="resume-card-heading"><div><h3>Analysis history</h3><p>{userId ? "Reports saved to your private account." : "Reports saved in this browser."}</p></div><span className="resume-count-pill">{history.length} saved</span></div>
        {historyLoading ? <div className="resume-history-empty"><RefreshCw size={17} className="spin-icon" /> Loading your saved reports...</div> :
          history.length === 0 ? <div className="resume-history-empty"><FolderOpen size={20} /><div><b>No saved reports yet</b><span>After analysing a resume, save its report here to revisit it later.</span></div></div> :
          <div className="resume-history-list">
            {history.map((report) => (
              <div className="resume-history-row" key={report.id}>
                <div className="resume-history-file">{report.fileType === "PDF" ? <FileText size={17} /> : <FileType2 size={17} />}</div>
                <button className="resume-history-main" onClick={() => openHistory(report)}><b>{report.fileName}</b><span>{formatDate(report.createdAt)} · {formatBytes(report.fileSize)}</span></button>
                <div className="resume-history-score"><strong>{report.analysis.score}</strong><small>/100</small></div>
                <button className="resume-history-open" onClick={() => openHistory(report)} aria-label="Open saved analysis"><ChevronRight size={18} /></button>
                <button className="resume-history-delete" onClick={() => void deleteReport(report)} aria-label="Delete saved report"><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
        }
      </section>
      <p className="resume-method-note"><ShieldCheck size={13} /> ProofMatch processes resume files locally. Its readiness indicator uses transparent text-based checks and does not guarantee ATS acceptance, interview selection or employment.</p>
    </div>
  );
}
