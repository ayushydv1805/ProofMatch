import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen,
  BriefcaseBusiness, Check, CheckCircle2, ChevronDown, CircleHelp,
  ClipboardList, Cloud, Code2, Compass, FileCheck2, FileSearch, FileText,
  Github, GraduationCap, LayoutDashboard, LogOut, Menu, MoreHorizontal,
  PencilLine, Plus, Search, Settings, ShieldCheck, Sparkles, Target,
  TrendingUp, UserRound, Users, X, Zap, Timer,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { EMPTY_PROFILE, readLocalProfile, writeLocalProfile } from "./lib/profile";
import type { Profile } from "./lib/profile";
const ResumeWorkspace = lazy(() => import("./features/resume/ResumeWorkspace"));
const JobMatcher = lazy(() => import("./features/jobs/JobMatcher"));
const SkillRoadmap = lazy(() => import("./features/roadmap/SkillRoadmap"));
const InterviewPrep = lazy(() => import("./features/interviews/InterviewPrep"));
const MockSimulator = lazy(() => import("./features/simulator/MockSimulator"));
const DSAPractice = lazy(() => import("./features/dsa/DSAPractice"));

type View = "overview" | "profile" | "workspace" | "jobs" | "roadmap" | "interviews" | "simulator" | "dsa" | "settings";
type Notice = { title: string; message: string; tone?: "success" | "info" | "warning" };

const navigation = [
  { key: "overview" as View, label: "Overview", icon: LayoutDashboard, group: "WORKSPACE" },
  { key: "workspace" as View, label: "Resume workspace", icon: FileSearch, group: "WORKSPACE" },
  { key: "jobs" as View, label: "Job matches", icon: Target, group: "WORKSPACE", badge: "LIVE" },
  { key: "roadmap" as View, label: "Skill roadmap", icon: BookOpen, group: "GROWTH", badge: "LIVE" },
  { key: "interviews" as View, label: "Interview prep", icon: Users, group: "GROWTH", badge: "LIVE" },
  { key: "simulator" as View, label: "Mock simulator", icon: Timer, group: "GROWTH", badge: "LIVE" },
  { key: "dsa" as View, label: "DSA practice", icon: Code2, group: "GROWTH", badge: "LIVE" },
  { key: "profile" as View, label: "Career profile", icon: UserRound, group: "ACCOUNT" },
  { key: "settings" as View, label: "Settings", icon: Settings, group: "ACCOUNT" },
];

const initialProfile = readLocalProfile();

function App() {
  const [view, setView] = useState<View>("overview");
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [userEmail, setUserEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sessionUser, setSessionUser] = useState<{ id: string; email: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user) {
        setSessionUser({ id: user.id, email: user.email ?? "" });
        setUserEmail(user.email ?? "");
        setProfile(EMPTY_PROFILE);
        writeLocalProfile(EMPTY_PROFILE);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user;
      setSessionUser(user ? { id: user.id, email: user.email ?? "" } : null);
      if (user) {
        setUserEmail(user.email ?? "");
        setProfile({ ...EMPTY_PROFILE, email: user.email ?? "" });
        writeLocalProfile(EMPTY_PROFILE);
      } else if (event === "SIGNED_OUT") {
        setProfile(EMPTY_PROFILE);
        writeLocalProfile(EMPTY_PROFILE);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (sessionUser?.id) void loadCloudProfile(sessionUser.id);
  }, [sessionUser?.id]);

  async function loadCloudProfile(userId: string) {
    if (!supabase) return;
    const { data, error } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
    if (error) {
      setNotice({ title: "Profile sync unavailable", message: "Your account is signed in, but the profiles table is not ready yet.", tone: "warning" });
      return;
    }
    if (data) {
      const cloudProfile: Profile = {
        full_name: data.full_name ?? "",
        email: data.email || userEmail,
        college: data.college ?? "",
        degree: data.degree ?? "B.Tech",
        branch: data.branch ?? "",
        graduation_year: data.graduation_year ? String(data.graduation_year) : "",
        experience_level: data.experience_level ?? "Student / Fresher",
        target_roles: data.target_roles ?? ["Software Development Engineer"],
        preferred_location: data.preferred_location ?? "India",
      };
      setProfile(cloudProfile);
    } else {
      setProfile({ ...EMPTY_PROFILE, email: userEmail });
    }
  }

  async function saveProfile(nextProfile: Profile) {
    setSaving(true);
    try {
      if (sessionUser && supabase) {
        const { error } = await supabase.from("profiles").upsert({
          user_id: sessionUser.id,
          ...nextProfile,
          graduation_year: nextProfile.graduation_year ? Number(nextProfile.graduation_year) : null,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
        setProfile(nextProfile);
        setNotice({ title: "Profile synced", message: "Your career profile has been saved to your ProofMatch account.", tone: "success" });
      } else {
        setProfile(nextProfile);
        writeLocalProfile(nextProfile);
        setNotice({ title: "Saved on this device", message: "Your demo profile is stored in this browser. Sign in with Supabase later to sync across devices.", tone: "success" });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Please try again.";
      setNotice({ title: "Couldn't save profile", message, tone: "warning" });
    } finally {
      setSaving(false);
    }
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setNotice({ title: "Cloud sign-in isn't connected", message: "Connect a dedicated ProofMatch Supabase project to enable real accounts. Demo mode remains available.", tone: "info" });
      return;
    }
    setSaving(true);
    try {
      if (authMode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: userEmail,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setNotice({ title: "Check your email", message: "Confirm your email address to finish creating your ProofMatch account. The confirmation link will return you to this site.", tone: "success" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: userEmail, password });
        if (error) throw error;
        setAuthOpen(false);
        setNotice({ title: "Welcome back", message: "You're signed in to ProofMatch.", tone: "success" });
      }
    } catch (error) {
      setNotice({ title: "Authentication failed", message: error instanceof Error ? error.message : "Please try again.", tone: "warning" });
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    if (supabase && sessionUser) await supabase.auth.signOut();
    setSessionUser(null);
    setProfile(EMPTY_PROFILE);
    setNotice({ title: "Signed out", message: "Your local demo profile remains saved in this browser.", tone: "info" });
  }

  const displayName = profile.full_name.trim().split(" ")[0] || "there";
  const isDemo = !sessionUser;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><span>p</span><i /></div>
          <div><div className="brand-name">proofmatch<span>.</span></div><div className="brand-caption">CAREER INTELLIGENCE</div></div>
          <button className="icon-button sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-avatar">PM</div>
          <div className="workspace-copy"><strong>Personal workspace</strong><span>{sessionUser ? "Synced account" : "Local demo space"}</span></div>
          <ChevronDown size={15} className="muted-icon" />
        </div>

        {["WORKSPACE", "GROWTH", "ACCOUNT"].map((group) => (
          <div className="nav-group" key={group}>
            <div className="nav-label">{group}</div>
            {navigation.filter((item) => item.group === group).map((item) => {
              const Icon = item.icon;
              return <button key={item.key} className={`nav-item ${view === item.key ? "active" : ""}`} onClick={() => { setView(item.key); setMenuOpen(false); }}>
                <Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{item.badge && <em>{item.badge}</em>}
              </button>;
            })}
          </div>
        ))}

        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><strong>Need a hand?</strong><p>Upload your resume and review your starting point.</p><button onClick={() => setView("workspace")}>Open resume workspace <ArrowRight size={13} /></button></div>
          <div className="sidebar-user">
            <div className="avatar">{(profile.full_name || userEmail || "PM").slice(0, 1).toUpperCase()}</div>
            <div className="user-copy"><strong>{profile.full_name || (sessionUser ? "Your account" : "Demo user")}</strong><span>{sessionUser?.email || "Local workspace"}</span></div>
            <button className="icon-button user-more" onClick={() => setView("settings")} aria-label="Account settings"><MoreHorizontal size={18} /></button>
          </div>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
            <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{navigation.find((item) => item.key === view)?.label ?? "Overview"}</strong></div>
          </div>
          <div className="topbar-right">
            <div className="search-box"><Search size={16} /><input aria-label="Search" placeholder="Search anything..." onKeyDown={(event) => { if (event.key === "Enter") setNotice({ title: "Search is coming soon", message: "Global search will arrive with the resume and job modules.", tone: "info" }); }} /><kbd>⌘ K</kbd></div>
            <button className="icon-button notification-button" onClick={() => setNotice({ title: "You're all caught up", message: "New activity and reminders will appear here.", tone: "info" })} aria-label="Notifications"><Bell size={18} /><i /></button>
            <button className="top-avatar" onClick={() => setView("profile")} aria-label="Open profile">{(profile.full_name || "P").slice(0, 1).toUpperCase()}</button>
            {!sessionUser && <button className="button button-dark top-signin" onClick={() => setAuthOpen(true)}>Sign in <ArrowRight size={14} /></button>}
            {sessionUser && <button className="button button-quiet top-signin" onClick={signOut}><LogOut size={14} /> Sign out</button>}
          </div>
        </header>

        <div className="content-wrap">
          {isDemo && <div className="demo-banner"><span className="demo-dot" /><span><strong>Demo workspace</strong> — changes are saved in this browser only.</span><button onClick={() => setAuthOpen(true)}>Connect account <ArrowRight size={13} /></button></div>}
          {view === "overview" && <Dashboard profile={profile} displayName={displayName} onEdit={() => setView("profile")} onResume={() => setView("workspace")} onNotice={setNotice} />}
          {view === "profile" && <ProfilePage profile={profile} onSave={saveProfile} saving={saving} />}
          {view === "workspace" && <Suspense fallback={<div className="panel-card resume-loading"><Sparkles size={18} /> Preparing your resume workspace...</div>}><ResumeWorkspace userId={sessionUser?.id ?? null} /></Suspense>}
          {view === "jobs" && <Suspense fallback={<div className="panel-card resume-loading"><Sparkles size={18} /> Preparing your job matcher...</div>}><JobMatcher /></Suspense>}
          {view === "roadmap" && <Suspense fallback={<div className="panel-card resume-loading"><Sparkles size={18} /> Preparing your skill roadmap...</div>}><SkillRoadmap onOpenJobs={() => setView("jobs")} /></Suspense>}
          {view === "interviews" && <Suspense fallback={<div className="panel-card resume-loading"><Sparkles size={18} /> Preparing interview practice...</div>}><InterviewPrep onOpenJobs={() => setView("jobs")} /></Suspense>}
          {view === "simulator" && <Suspense fallback={<div className="panel-card resume-loading"><Sparkles size={18} /> Preparing mock simulator...</div>}><MockSimulator onOpenPrep={() => setView("interviews")} /></Suspense>}
          {view === "dsa" && <Suspense fallback={<div className="panel-card resume-loading"><Sparkles size={18} /> Preparing DSA practice...</div>}><DSAPractice userId={sessionUser?.id ?? null} /></Suspense>}
          {view !== "overview" && view !== "profile" && view !== "workspace" && view !== "jobs" && view !== "roadmap" && view !== "interviews" && view !== "simulator" && view !== "dsa" && <ComingSoon view={view} onBack={() => setView("overview")} />}
        </div>
        <footer className="app-footer"><span>© 2026 ProofMatch</span><span><ShieldCheck size={13} /> Your data stays yours</span><span>Built for better career decisions</span></footer>
      </main>

      {authOpen && <AuthModal mode={authMode} setMode={setAuthMode} email={userEmail} setEmail={setUserEmail} password={password} setPassword={setPassword} onSubmit={handleAuth} onClose={() => setAuthOpen(false)} saving={saving} configured={isSupabaseConfigured} />}
      {notice && <div className={`toast toast-${notice.tone ?? "info"}`} role="status"><div className="toast-symbol">{notice.tone === "success" ? <CheckCircle2 size={18} /> : <Sparkles size={18} />}</div><div><strong>{notice.title}</strong><p>{notice.message}</p></div><button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={16} /></button></div>}
    </div>
  );
}

function Dashboard({ profile, displayName, onEdit, onResume, onNotice }: { profile: Profile; displayName: string; onEdit: () => void; onResume: () => void; onNotice: (notice: Notice) => void }) {
  const completed = [profile.full_name, profile.college, profile.branch, profile.graduation_year, profile.target_roles.length ? "role" : ""].filter(Boolean).length;
  const completion = Math.round((completed / 5) * 100);
  const formattedDate = new Intl.DateTimeFormat("en-IN", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return <div className="page-enter">
    <div className="page-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> YOUR CAREER, IN FOCUS</div><h1>Good morning, {displayName}<span className="wave">✳</span></h1><p className="page-subtitle">A clearer picture of where you stand — and what to do next.</p></div>
      <div className="date-chip"><span className="date-dot" />{formattedDate}</div>
    </div>

    <section className="hero-panel">
      <div className="hero-content"><div className="hero-kicker"><Sparkles size={14} /> YOUR CAREER SNAPSHOT</div><h2>Build a career story<br /><em>that speaks for itself.</em></h2><p>Bring your experience, skills and ambitions into one place. ProofMatch will help you turn them into your next opportunity.</p><div className="hero-actions"><button className="button button-white" onClick={onResume}>Analyse your resume <ArrowRight size={15} /></button><button className="button button-quiet" onClick={onEdit}>Career profile</button><span><ShieldCheck size={14} /> Private by design</span></div></div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="art-center"><div className="art-spark"><Sparkles size={25} /></div><span>YOUR NEXT<br />CHAPTER</span></div><div className="float-card float-card-top"><div className="float-icon green"><Check size={13} /></div><span><b>Career profile</b><small>Taking shape</small></span></div><div className="float-card float-card-bottom"><div className="float-icon blue"><Target size={13} /></div><span><b>Clear direction</b><small>One step at a time</small></span></div><div className="art-star star-a">✳</div><div className="art-star star-b">✧</div></div>
    </section>

    <div className="section-heading"><div><h3>Your workspace</h3><p>The essentials to get started.</p></div><button className="text-button" onClick={onEdit}>Edit profile <ArrowRight size={14} /></button></div>
    <section className="metric-grid">
      <div className="metric-card readiness-card"><div className="metric-top"><span>PROFILE COMPLETENESS</span><MoreHorizontal size={17} /></div><div className="readiness-row"><div className="progress-ring" style={{ "--progress": `${completion * 3.6}deg` } as CSSProperties}><div><strong>{completion}%</strong><small>complete</small></div></div><div className="metric-copy"><strong>{completion >= 80 ? "Looking good." : "A strong start."}</strong><p>{completion >= 80 ? "Your career profile is taking shape." : "A few details will make your profile more useful."}</p><button onClick={onEdit}>Finish setup <ArrowRight size={13} /></button></div></div><div className="metric-foot"><span><span className="legend-dot" /> Profile details</span><span>{completed} of 5 added</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>CAREER DIRECTION</span><div className="metric-icon purple"><Compass size={17} /></div></div><div className="metric-main-value">{profile.target_roles[0] || "Not set"}</div><p className="metric-description">Your current target role</p><div className="metric-foot"><span className="soft-pill">{profile.experience_level}</span><button className="arrow-link" onClick={onEdit}><ArrowUpRight size={16} /></button></div></div>
      <div className="metric-card"><div className="metric-top"><span>PROFILE STATUS</span><div className="metric-icon mint"><Activity size={17} /></div></div><div className="metric-main-value status-value"><span className="status-pulse" />Getting started</div><p className="metric-description">Your career workspace is ready</p><div className="metric-foot"><span className="soft-pill">Phase 1 foundation</span><span className="foot-muted">Just now</span></div></div>
    </section>

    <div className="lower-grid">
      <section className="panel-card setup-panel">
        <div className="panel-heading"><div><h3>Your first steps</h3><p>Build a useful foundation in a few minutes.</p></div><span className="step-counter">{completed}/5</span></div>
        <div className="setup-list">
          {[
            { title: "Add your basic details", desc: "Name, college and graduation year", done: Boolean(profile.full_name && profile.college && profile.graduation_year), icon: UserRound },
            { title: "Choose your target role", desc: "Tell ProofMatch where you want to go", done: profile.target_roles.length > 0, icon: Target },
            { title: "Set your career preferences", desc: "Experience level and preferred location", done: Boolean(profile.experience_level && profile.preferred_location), icon: Compass },
            { title: "Add your first resume", desc: "Upload and review your resume", done: false, icon: FileText },
            { title: "Explore your job matches", desc: "Role matching unlocks in Phase 3", done: false, disabled: true, icon: BriefcaseBusiness },
          ].map((item, index) => { const Icon = item.icon; return <div className={`setup-item ${item.done ? "done" : ""} ${item.disabled ? "disabled" : ""}`} key={item.title}><div className="setup-check">{item.done ? <Check size={14} /> : <Icon size={15} />}</div><div className="setup-copy"><strong>{item.title}</strong><span>{item.desc}</span></div>{item.disabled ? <span className="locked-label">UP NEXT</span> : item.done ? <span className="done-label">DONE</span> : <button className="mini-arrow" onClick={item.title === "Add your first resume" ? onResume : onEdit}><ArrowRight size={15} /></button>}</div>; })}
        </div>
      </section>

      <section className="panel-card next-panel">
        <div className="panel-heading"><div><h3>Coming into focus</h3><p>What we're building for you.</p></div><div className="sparkle-badge"><Sparkles size={15} /></div></div>
        <div className="feature-preview"><div className="feature-icon feature-lilac"><Target size={18} /></div><div><strong>Evidence-based job fit</strong><p>Compare your resume with a role requirement by requirement.</p></div><span className="feature-status">PHASE 3</span></div>
        <div className="feature-preview"><div className="feature-icon feature-peach"><TrendingUp size={18} /></div><div><strong>Skill gap roadmap</strong><p>Turn missing evidence into practical learning steps.</p></div><span className="feature-status">PHASE 4</span></div>
        <div className="feature-preview"><div className="feature-icon feature-mint"><Users size={18} /></div><div><strong>Interview readiness</strong><p>Practice questions grounded in your resume and target role.</p></div><span className="feature-status">PHASE 5</span></div>
        <button className="roadmap-link" onClick={() => onNotice({ title: "Product roadmap", message: "Resume intelligence, job matching and evidence mapping are planned for the next development phases.", tone: "info" })}>Explore product roadmap <ArrowRight size={14} /></button>
      </section>
    </div>
  </div>;
}

function ProfilePage({ profile, onSave, saving }: { profile: Profile; onSave: (profile: Profile) => Promise<void>; saving: boolean }) {
  const [draft, setDraft] = useState<Profile>(profile);
  const [roleInput, setRoleInput] = useState("");
  useEffect(() => setDraft(profile), [profile]);
  const update = (key: keyof Profile, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const addRole = () => {
    const role = roleInput.trim();
    if (role && !draft.target_roles.includes(role)) setDraft((current) => ({ ...current, target_roles: [...current.target_roles, role] }));
    setRoleInput("");
  };
  const removeRole = (role: string) => setDraft((current) => ({ ...current, target_roles: current.target_roles.filter((item) => item !== role) }));

  return <div className="page-enter profile-page">
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR FOUNDATION</div><h1>Career profile</h1><p className="page-subtitle">A little context helps ProofMatch make better recommendations.</p></div><div className="profile-save-note"><ShieldCheck size={15} /> Only you can see this</div></div>
    <div className="profile-layout">
      <div className="profile-main panel-card">
        <div className="form-section-head"><div className="section-icon"><UserRound size={17} /></div><div><h3>Personal details</h3><p>How should we know you?</p></div></div>
        <div className="form-grid">
          <label className="field"><span>Full name</span><input value={draft.full_name} onChange={(e) => update("full_name", e.target.value)} placeholder="Your name" /></label>
          <label className="field"><span>Email address</span><input value={draft.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" type="email" /></label>
          <label className="field field-wide"><span>College / university</span><input value={draft.college} onChange={(e) => update("college", e.target.value)} placeholder="Your institution" /></label>
        </div>
        <div className="form-divider" />
        <div className="form-section-head"><div className="section-icon section-icon-purple"><GraduationCap size={17} /></div><div><h3>Education</h3><p>Your academic background.</p></div></div>
        <div className="form-grid">
          <label className="field"><span>Degree</span><select value={draft.degree} onChange={(e) => update("degree", e.target.value)}><option>B.Tech</option><option>B.E.</option><option>BCA</option><option>MCA</option><option>M.Tech</option><option>B.Sc.</option><option>Other</option></select></label>
          <label className="field"><span>Graduation year</span><select value={draft.graduation_year} onChange={(e) => update("graduation_year", e.target.value)}>{Array.from({ length: 12 }, (_, i) => 2025 + i).map((year) => <option key={year}>{year}</option>)}</select></label>
          <label className="field field-wide"><span>Branch / specialization</span><input value={draft.branch} onChange={(e) => update("branch", e.target.value)} placeholder="e.g. Computer Science & Engineering" /></label>
        </div>
        <div className="form-divider" />
        <div className="form-section-head"><div className="section-icon section-icon-green"><Compass size={17} /></div><div><h3>Career preferences</h3><p>What kind of opportunity are you looking for?</p></div></div>
        <div className="form-grid">
          <label className="field"><span>Current experience level</span><select value={draft.experience_level} onChange={(e) => update("experience_level", e.target.value)}><option>Student / Fresher</option><option>Looking for internship</option><option>0–1 years</option><option>1–3 years</option><option>3–5 years</option><option>5+ years</option></select></label>
          <label className="field"><span>Preferred location</span><input value={draft.preferred_location} onChange={(e) => update("preferred_location", e.target.value)} placeholder="e.g. India, Remote, Bengaluru" /></label>
          <div className="field field-wide"><span>Target roles</span><div className="role-chips">{draft.target_roles.map((role) => <span className="role-chip" key={role}>{role}<button onClick={() => removeRole(role)} aria-label={`Remove ${role}`}><X size={12} /></button></span>)}</div><div className="role-add"><input value={roleInput} onChange={(e) => setRoleInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addRole(); } }} placeholder="Add a role, e.g. Backend Developer" /><button onClick={addRole} type="button"><Plus size={14} /> Add role</button></div></div>
        </div>
        <div className="profile-form-footer"><span><ShieldCheck size={14} /> Your details are private and editable anytime.</span><button className="button button-dark" onClick={() => void onSave(draft)} disabled={saving}>{saving ? "Saving..." : "Save changes"} <Check size={15} /></button></div>
      </div>
      <aside className="profile-side">
        <div className="profile-progress-card"><div className="progress-card-head"><span>PROFILE COMPLETENESS</span><Sparkles size={16} /></div><div className="progress-big">Your story<br /><em>starts here.</em></div><p>Complete the details that help us understand your goals and experience.</p><div className="thin-progress"><i style={{ width: `${[draft.full_name, draft.email, draft.college, draft.branch, draft.graduation_year, draft.target_roles.length ? "yes" : ""].filter(Boolean).length / 6 * 100}%` }} /></div><small>{[draft.full_name, draft.email, draft.college, draft.branch, draft.graduation_year, draft.target_roles.length ? "yes" : ""].filter(Boolean).length} of 6 details added</small></div>
        <div className="privacy-card"><div className="privacy-icon"><ShieldCheck size={18} /></div><strong>Your information stays yours.</strong><p>ProofMatch uses your profile to personalize recommendations. We don't sell your personal information.</p><span><LockIcon /> Private by default</span></div>
        <div className="tip-card"><div><Zap size={16} /></div><p><strong>A helpful tip</strong> Add your target role first. It will shape the resume and job-fit tools we'll build next.</p></div>
      </aside>
    </div>
  </div>;
}

function LockIcon() { return <ShieldCheck size={13} />; }

function ComingSoon({ view, onBack }: { view: View; onBack: () => void }) {
  const content: Record<string, { title: string; subtitle: string; icon: typeof FileSearch; phase: string; items: string[] }> = {
    workspace: { title: "Resume workspace", subtitle: "A clearer, more confident way to tell your professional story.", icon: FileSearch, phase: "PHASE 2", items: ["Upload PDF and DOCX resumes", "Readable structure and content checks", "AI-assisted, truthful improvements"] },
    jobs: { title: "Job matches", subtitle: "See how your experience lines up with the work you want to do.", icon: Target, phase: "PHASE 3", items: ["Job description analysis", "Evidence-backed requirement matching", "Clear skill and experience gaps"] },
    roadmap: { title: "Skill roadmap", subtitle: "Turn your next career step into a plan you can actually follow.", icon: BookOpen, phase: "PHASE 4", items: ["Personalized learning milestones", "Projects mapped to skill gaps", "Progress tracking and weekly goals"] },
    interviews: { title: "Interview prep", subtitle: "Practice with questions grounded in your resume and target role.", icon: Users, phase: "PHASE 5", items: ["Technical and behavioural questions", "Project-based interview practice", "Actionable answer feedback"] },
    settings: { title: "Settings", subtitle: "Manage your account, privacy and workspace preferences.", icon: Settings, phase: "PHASE 1", items: ["Account connection", "Data and privacy controls", "Appearance preferences"] },
  };
  const item = content[view] ?? content.workspace;
  const Icon = item.icon;
  return <div className="coming-page page-enter"><div className="coming-card"><div className="coming-icon"><Icon size={26} /></div><span className="phase-pill">{item.phase}</span><h1>{item.title}</h1><p>{item.subtitle}</p><div className="coming-list">{item.items.map((entry) => <div key={entry}><CheckCircle2 size={16} />{entry}</div>)}</div><button className="button button-dark" onClick={onBack}>Back to overview <ArrowRight size={15} /></button><div className="coming-decoration decoration-one" /><div className="coming-decoration decoration-two" /></div></div>;
}

function AuthModal({ mode, setMode, email, setEmail, password, setPassword, onSubmit, onClose, saving, configured }: { mode: "signin" | "signup"; setMode: (mode: "signin" | "signup") => void; email: string; setEmail: (email: string) => void; password: string; setPassword: (password: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onClose: () => void; saving: boolean; configured: boolean }) {
  return <div className="modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="auth-modal"><button className="modal-close icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button><div className="auth-mark"><div className="brand-mark"><span>p</span><i /></div></div><div className="auth-eyebrow">YOUR NEXT CHAPTER STARTS HERE</div><h2>{mode === "signin" ? "Welcome back." : "Create your space."}</h2><p>{mode === "signin" ? "Sign in to pick up where you left off." : "Create an account to keep your career journey in sync."}</p>{!configured && <div className="auth-config-note"><Cloud size={16} /><span>Cloud accounts are not connected yet. You can explore the local demo while the dedicated database is set up.</span></div>}<form onSubmit={onSubmit}><label className="field"><span>Email address</span><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label><label className="field"><span>Password</span><input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" /></label><button className="button button-dark auth-submit" disabled={saving}>{saving ? "Please wait..." : mode === "signin" ? "Sign in" : "Create account"} <ArrowRight size={15} /></button></form><div className="auth-switch">{mode === "signin" ? "New to ProofMatch?" : "Already have an account?"} <button onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Create account" : "Sign in"}</button></div><div className="auth-foot"><ShieldCheck size={13} /> Your data is private and protected.</div></div></div>;
}

export default App;