import { useState, useEffect } from "react";
import ResumeAnalyzer from "./ResumeAnalyzer.jsx";
import { RouterProvider, Link, useRouter } from "./router.jsx";
import { clearSession, ensureStoreInitialized, getSession, subscribeStore } from "./data/store.js";
import {
  fetchSupabaseUserData,
  saveSupabaseUserData,
  supabaseConfigured,
} from "./data/cloudStore.js";
import UserSignUp from "./pages/UserSignUp.jsx";
import UserLogin from "./pages/UserLogin.jsx";
import UserDashboard from "./pages/UserDashboard.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";

const NAV_LINKS = ["How It Works", "Features", "Learning Path", "For Who", "FAQ"];

const STEPS = [
  {
    num: "01",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
      </svg>
    ),
    title: "Upload Your Resume",
    desc: "Choose a PDF, DOCX, or text resume. SkillBridge extracts its text in your browser before analysis.",
    tag: "NLP Extraction",
    color: "#6366f1",
  },
  {
    num: "02",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0 1 12 15a9.065 9.065 0 0 0-6.23-.693L5 14.5m14.8.8 1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0 1 12 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
      </svg>
    ),
    title: "Compare Role Skills",
    desc: "Choose a target role or let the analysis infer one from your resume, then review the skills it identifies.",
    tag: "Role Matching",
    color: "#0ea5e9",
  },
  {
    num: "03",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z" />
      </svg>
    ),
    title: "View Your Skill Gap Report",
    desc: "Review the match score, strengths, missing skills, and summary returned by the analysis.",
    tag: "Gap Analysis",
    color: "#10b981",
  },
  {
    num: "04",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c-.317-.159.69-.159 1.006 0l4.994 2.497c.317.159.69.159 1.006 0Z" />
      </svg>
    ),
    title: "Follow Your Learning Path",
    desc: "Get a learning roadmap generated from the analysis result.",
    tag: "Adaptive Path",
    color: "#f59e0b",
  },
];

const FEATURES = [
  { icon: "⚡", title: "Resume Parsing", desc: "Extract text from PDF, DOCX, and plain-text resumes in the browser." },
  { icon: "🧠", title: "AI Gap Analysis", desc: "Compare extracted resume content with the requested or inferred target role." },
  { icon: "🗺️", title: "Learning Roadmap", desc: "Review phases and suggested actions returned by the resume analysis." },
  { icon: "📈", title: "Progress Tracking", desc: "Track completed roadmap actions in your dashboard." },
  { icon: "🎯", title: "Role Selection", desc: "Choose a supported target role or have one inferred from the resume." },
  { icon: "📚", title: "Interview Preparation", desc: "Practice questions connected to your analysis and identified skill gaps." },
];

const AUDIENCES = [
  { label: "Students", icon: "🎓", desc: "Prepare for placements by comparing the skills in your resume with a target role." },
  { label: "Professionals", icon: "💼", desc: "Identify skills to focus on when exploring a role change or promotion." },
  { label: "Lifelong Learners", icon: "🌱", desc: "Use a skill-gap report to add structure to your self-paced learning." },
];

const FAQS = [
  { q: "How accurate is the AI gap analysis?", a: "The report is an AI-generated estimate based on text extracted from your resume. Review the suggested skills and roadmap before using them to guide your learning." },
  { q: "What resume formats are supported?", a: "PDF, DOCX, and plain text." },
  { q: "How is my learning path created?", a: "The configured analysis service returns a roadmap based on the resume and target role." },
  { q: "Are the learning resources free?", a: "The roadmap suggests learning actions. Any third-party resources you choose to use may have their own pricing." },
  { q: "Can I target multiple roles at once?", a: "Run separate analyses for the target roles you want to compare." },
];

function HomePage({ dark, setDark }) {
  const [openFaq, setOpenFaq] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [analyzerOpen, setAnalyzerOpen] = useState(false);
  const [session, setSession] = useState(() => getSession());

  useEffect(() => {
    setSession(getSession());
    return subscribeStore(() => setSession(getSession()));
  }, []);

  function handleLogout() {
    clearSession();
    setSession(null);
    setMobileMenuOpen(false);
  }

  const t = dark
    ? {
        page: "bg-[#080c18] text-[#e8eaf2]",
        nav: "border-[#1e2a4a] bg-[#080c18]/90",
        navLink: "text-[#6b7899] hover:text-[#e8eaf2]",
        navMobile: "border-[#1e2a4a] bg-[#080c18]",
        sectionAlt: "bg-[#0a0f1f]",
        border: "border-[#1e2a4a]",
        card: "bg-[#0f1628] border-[#1e2a4a]",
        heading: "text-white",
        body: "text-[#a8b0cc]",
        muted: "text-[#6b7899]",
        dimmed: "text-[#3d4f72]",
        skillBar: "bg-[#1e2a4a]",
        skillBarInner: "bg-[#1a2240]",
        tabInactive: "border-[#1e2a4a] text-[#6b7899] hover:text-white",
        stepNum: "text-[#1e2a4a]",
        resourceDone: "border-emerald-500/20 bg-emerald-500/5",
        resourcePending: "border-[#1e2a4a] bg-[#0a0f1f] hover:border-[#2d3a5e]",
        resourceConnector: "bg-[#1e2a4a]",
        outlineBtn: "border-[#1e2a4a] hover:border-[#2d3a5e] text-[#a8b0cc] hover:text-white",
        aiBox: "bg-indigo-500/10 border-indigo-500/20",
        faqBorder: "border-[#1e2a4a] bg-[#0f1628]",
        faqOpen: "border-indigo-500/30 bg-[#0f1628]",
        toggleTrack: "bg-indigo-600/30 border-indigo-500/50",
        toggleThumb: "translate-x-6 bg-indigo-400",
        toggleThumbMob: "translate-x-5 bg-indigo-400",
        techDot: "bg-indigo-500/60",
        techText: "text-[#6b7899]",
        footerText: "text-[#3d4f72]",
        skillText: "text-[#c8cde0]",
        divider: "bg-[#1e2a4a]",
      }
    : {
        page: "bg-[#f5f6fa] text-[#111827]",
        nav: "border-slate-200 bg-white/90",
        navLink: "text-slate-500 hover:text-slate-900",
        navMobile: "border-slate-200 bg-white",
        sectionAlt: "bg-white",
        border: "border-slate-200",
        card: "bg-white border-slate-200",
        heading: "text-slate-900",
        body: "text-slate-600",
        muted: "text-slate-400",
        dimmed: "text-slate-300",
        skillBar: "bg-slate-200",
        skillBarInner: "bg-slate-100",
        tabInactive: "border-slate-200 text-slate-400 hover:text-slate-700",
        stepNum: "text-slate-200",
        resourceDone: "border-emerald-500/20 bg-emerald-50",
        resourcePending: "border-slate-200 bg-slate-50 hover:border-slate-300",
        resourceConnector: "bg-slate-200",
        outlineBtn: "border-slate-200 hover:border-slate-300 text-slate-500 hover:text-slate-900",
        aiBox: "bg-indigo-50 border-indigo-200",
        faqBorder: "border-slate-200 bg-white",
        faqOpen: "border-indigo-300 bg-indigo-50/50",
        toggleTrack: "bg-slate-200 border-slate-300",
        toggleThumb: "translate-x-0 bg-white",
        toggleThumbMob: "translate-x-0 bg-white",
        techDot: "bg-indigo-400/60",
        techText: "text-slate-400",
        footerText: "text-slate-400",
        skillText: "text-slate-600",
        divider: "bg-slate-200",
      };

  return (
    <div className={`min-h-screen font-body transition-colors duration-300 ${t.page}`}>

      {/* NAV */}
      <nav className={`fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-md transition-colors duration-300 ${t.nav}`}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-10">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center">
              <span className="text-indigo-400 text-sm font-bold font-display">S</span>
            </div>
            <span className="font-display font-700 text-lg tracking-tight">
              Skill<span className="text-indigo-500">Bridge</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 flex-1 justify-center">
            {NAV_LINKS.map((link) => (
              <a key={link} href={`#${link.toLowerCase().replace(/\s+/g, "-")}`}
                className={`text-sm transition-colors whitespace-nowrap ${t.navLink}`}>
                {link}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            <button
              onClick={() => setDark(!dark)}
              aria-label="Toggle theme"
              className={`relative w-12 h-6 rounded-full border transition-all duration-300 flex items-center px-0.5 ${t.toggleTrack}`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center shadow text-[11px] transition-transform duration-300 ${t.toggleThumb}`}>
                {dark ? "🌙" : "☀️"}
              </span>
            </button>
            <div className={`w-px h-4 ${t.divider}`} />
            {session?.role === "user" ? (
              <>
                <Link
                  to="/user/dashboard"
                  className="text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-lg font-medium transition-colors"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`text-sm transition-colors px-3 py-2 ${t.navLink}`}
                >
                  Logout
                </button>
              </>
            ) : session?.role === "admin" ? (
              <>
                <Link
                  to="/admin/dashboard"
                  className="text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-lg font-medium transition-colors"
                >
                  Admin Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`text-sm transition-colors px-3 py-2 ${t.navLink}`}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className={`text-sm transition-colors px-3 py-2 ${t.navLink}`}>
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-lg font-medium transition-colors"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <div className="md:hidden flex items-center gap-3">
            <button
              onClick={() => setDark(!dark)}
              aria-label="Toggle theme"
              className={`relative w-10 h-5 rounded-full border transition-all duration-300 flex items-center px-0.5 ${t.toggleTrack}`}
            >
              <span className={`w-4 h-4 rounded-full flex items-center justify-center shadow text-[9px] transition-transform duration-300 ${t.toggleThumbMob}`}>
                {dark ? "🌙" : "☀️"}
              </span>
            </button>
            <button className={t.navLink} onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className={`md:hidden border-t px-6 py-4 flex flex-col gap-4 transition-colors ${t.navMobile}`}>
            {NAV_LINKS.map((link) => (
              <a key={link} href={`#${link.toLowerCase().replace(/\s+/g, "-")}`}
                className={`text-sm transition-colors ${t.navLink}`}
                onClick={() => setMobileMenuOpen(false)}>
                {link}
              </a>
            ))}
            {session?.role === "user" ? (
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to="/user/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`w-full text-sm border px-5 py-2.5 rounded-lg font-medium transition-colors ${t.outlineBtn}`}
                >
                  Logout
                </button>
              </div>
            ) : session?.role === "admin" ? (
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to="/admin/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
                >
                  Admin Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`w-full text-sm border px-5 py-2.5 rounded-lg font-medium transition-colors ${t.outlineBtn}`}
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full text-center text-sm border px-5 py-2.5 rounded-lg font-medium transition-colors ${t.outlineBtn}`}
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        )}
      </nav>

      {/* HERO */}
      <section className="relative pt-28 pb-20 px-6 grid-bg overflow-hidden">
        <div className="absolute top-20 left-1/4 w-96 h-96 rounded-full bg-indigo-600/8 blur-3xl pointer-events-none" />
        <div className="absolute top-40 right-1/4 w-64 h-64 rounded-full bg-sky-500/6 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 mb-6">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                <span className="font-mono text-xs text-indigo-400">AI-Powered · NLP-Driven · Adaptive</span>
              </div>

              <h1 className={`font-display text-5xl lg:text-6xl font-800 leading-[1.05] tracking-tight mb-6 ${t.heading}`}>
                Close Every<br />
                <span className="gradient-text">Skill Gap.</span><br />
                Faster.
              </h1>

              <p className={`text-lg leading-relaxed mb-8 max-w-lg ${t.body}`}>
                SkillBridge scans your resume, runs AI assessments, and generates a
                personalized learning roadmap that adapts as you grow. Stop guessing what to learn next.
              </p>

              <div className="flex flex-wrap gap-3 mb-10">
                <button onClick={() => setAnalyzerOpen(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-lg font-display font-600 text-base transition-all glow-primary hover:scale-[1.02]">
                  Analyze My Skills →
                </button>
                <a href="#how-it-works" className={`border px-6 py-3 rounded-lg font-display font-500 text-base transition-colors ${t.outlineBtn}`}>
                  How It Works
                </a>
              </div>
            </div>

            <div className={`rounded-2xl p-5 shadow-2xl shadow-indigo-500/10 sm:p-6 ${dark ? "bg-[#0f1628]/95" : "bg-white/90"}`}>
              <div className={`flex flex-wrap items-start justify-between gap-3 border-b pb-4 ${dark ? "border-[#1e2a4a]" : "border-slate-200/70"}`}>
                <div>
                  <div className="font-mono text-[10px] tracking-[0.2em] text-slate-400">SKILL GAP REPORT</div>
                  <h2 className={`mt-1.5 font-display text-lg font-700 sm:text-xl ${t.heading}`}>
                    Priya Sharma — ML Engineer
                  </h2>
                </div>
                <span className={`inline-flex items-center gap-2 rounded-full bg-amber-400/10 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-widest ${dark ? "text-amber-300" : "text-amber-600"}`}>
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  DEMO
                </span>
              </div>

              <div className="space-y-4 py-5">
                {[
                  { name: "Machine Learning", level: "HIGH", current: 35, target: 85 },
                  { name: "React & TypeScript", level: "MED", current: 72, target: 90 },
                  { name: "System Design", level: "HIGH", current: 20, target: 80 },
                  { name: "Python", level: "MED", current: 68, target: 85 },
                  { name: "SQL & Databases", level: "LOW", current: 55, target: 75 },
                  { name: "Cloud (AWS/GCP)", level: "HIGH", current: 15, target: 70 },
                ].map((skill) => (
                  <div key={skill.name}>
                    <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={`min-w-0 flex-1 text-xs font-medium sm:text-sm ${t.skillText}`}>{skill.name}</span>
                      <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider ${
                        skill.level === "HIGH"
                          ? "bg-rose-500/10 text-rose-500"
                          : skill.level === "MED"
                            ? `bg-amber-500/10 ${dark ? "text-amber-300" : "text-amber-600"}`
                            : `bg-emerald-500/10 ${dark ? "text-emerald-300" : "text-emerald-600"}`
                      }`}>
                        {skill.level}
                      </span>
                      <span className={`w-[4.5rem] text-right font-mono text-[10px] ${t.muted}`}>
                        {skill.current}%→{skill.target}%
                      </span>
                    </div>
                    <div className={`relative h-2 overflow-hidden rounded-full ${t.skillBar}`}>
                      <div
                        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-indigo-500 to-sky-400"
                        style={{ width: `${skill.current}%` }}
                      />
                      <div
                        className="absolute inset-y-0 w-0.5 bg-slate-500/50"
                        style={{ left: `${skill.target}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className={`flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between ${dark ? "border-[#1e2a4a]" : "border-slate-200/70"}`}>
                <div className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 ${t.aiBox}`}>
                  <span aria-hidden="true" className="text-lg">🧠</span>
                  <div>
                    <div className="font-mono text-[9px] tracking-[0.2em] text-indigo-400">AI INSIGHT</div>
                    <p className={`mt-0.5 text-xs font-semibold ${t.heading}`}>
                      System Design: top gap for SDE-2
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAnalyzerOpen(true)}
                  className="shrink-0 self-end font-display text-xs font-semibold text-indigo-500 transition-colors hover:text-indigo-400 sm:self-auto"
                >
                  Generate Path →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className={`py-24 px-6 border-t transition-colors duration-300 ${t.border}`}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="font-mono text-xs text-indigo-500 mb-3 tracking-widest">HOW IT WORKS</div>
            <h2 className={`font-display text-4xl font-700 tracking-tight mb-4 ${t.heading}`}>
              From Resume to Roadmap<br />
              <span className={t.muted}>in Four Steps</span>
            </h2>
            <p className={`max-w-xl mx-auto ${t.body}`}>
              SkillBridge automates the entire process — from skill extraction to curated learning sequences.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, i) => (
              <div key={step.num} className={`relative rounded-xl border p-6 card-hover transition-colors duration-300 ${t.card}`}>
                {i < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-10 -right-3 w-6 h-px bg-gradient-to-r from-slate-300/30 to-transparent z-10" />
                )}
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: `${step.color}15`, color: step.color, border: `1px solid ${step.color}30` }}>
                    {step.icon}
                  </div>
                  <span className={`font-mono text-3xl font-600 ${t.stepNum}`}>{step.num}</span>
                </div>
                <div className="font-mono text-[10px] px-2 py-0.5 rounded border inline-block mb-3"
                  style={{ color: step.color, borderColor: `${step.color}30`, backgroundColor: `${step.color}10` }}>
                  {step.tag}
                </div>
                <h3 className={`font-display font-600 text-base mb-2 ${t.heading}`}>{step.title}</h3>
                <p className={`text-sm leading-relaxed ${t.muted}`}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className={`py-24 px-6 border-t transition-colors duration-300 ${t.sectionAlt} ${t.border}`}>
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-[1fr_2fr] gap-16 items-start">
            <div className="lg:sticky lg:top-24">
              <div className="font-mono text-xs text-sky-500 mb-3 tracking-widest">FEATURES</div>
              <h2 className={`font-display text-4xl font-700 tracking-tight mb-4 ${t.heading}`}>
                Built for<br />
                <span className="text-sky-500">Precision</span><br />
                Learning
              </h2>
              <p className={`leading-relaxed mb-6 ${t.body}`}>
                Every component of SkillBridge is designed to minimize wasted learning time and
                maximize skill acquisition velocity.
              </p>
              <button onClick={() => setAnalyzerOpen(true)} className="bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-600 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors">
                Analyze a Resume →
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {FEATURES.map((f) => (
                <div key={f.title} className={`rounded-xl border p-5 card-hover transition-colors duration-300 ${t.card}`}>
                  <div className="text-2xl mb-3">{f.icon}</div>
                  <h3 className={`font-display font-600 text-sm mb-2 ${t.heading}`}>{f.title}</h3>
                  <p className={`text-sm leading-relaxed ${t.muted}`}>{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* LEARNING PATH */}
      <section id="learning-path" className={`py-24 px-6 border-t transition-colors duration-300 ${t.border}`}>
        <div className="max-w-3xl mx-auto text-center">
          <div className="font-mono text-xs text-emerald-500 mb-3 tracking-widest">LEARNING PATH</div>
          <h2 className={`font-display text-4xl font-700 tracking-tight mb-4 ${t.heading}`}>
            Your Personalized Roadmap
          </h2>
          <p className={`max-w-xl mx-auto mb-7 ${t.body}`}>
            Learning paths are generated from an individual resume analysis. Analyze your resume to view your recommendations here.
          </p>
          <button onClick={() => setAnalyzerOpen(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-lg font-display font-600 text-base transition-all glow-primary">
            Analyze a Resume
          </button>
        </div>
      </section>

      {/* FOR WHO */}
      <section id="for-who" className={`py-24 px-6 border-t transition-colors duration-300 ${t.sectionAlt} ${t.border}`}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="font-mono text-xs text-amber-500 mb-3 tracking-widest">FOR WHO</div>
            <h2 className={`font-display text-4xl font-700 tracking-tight mb-4 ${t.heading}`}>
              Built for Every<br />
              <span className="text-amber-500">Kind of Learner</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {AUDIENCES.map((a) => (
              <div key={a.label} className={`rounded-xl border p-8 card-hover text-center transition-colors duration-300 ${t.card}`}>
                <div className="text-5xl mb-5">{a.icon}</div>
                <div className={`font-display font-700 text-xl mb-3 ${t.heading}`}>{a.label}</div>
                <p className={`text-sm leading-relaxed ${t.body}`}>{a.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TECH STRIP */}
      <section className={`py-12 px-6 border-t transition-colors duration-300 ${t.border}`}>
        <div className="max-w-7xl mx-auto">
          <div className={`font-mono text-[10px] text-center mb-8 tracking-widest ${t.dimmed}`}>POWERED BY</div>
          <div className="flex flex-wrap justify-center gap-8">
            {["Natural Language Processing", "Transformer Models", "Adaptive Learning Algorithms", "Knowledge Graph Reasoning", "Collaborative Filtering", "Bayesian Skill Inference"].map((tech) => (
              <div key={tech} className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${t.techDot}`} />
                <span className={`font-mono text-xs ${t.techText}`}>{tech}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className={`py-24 px-6 border-t transition-colors duration-300 ${t.sectionAlt} ${t.border}`}>
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <div className="font-mono text-xs text-violet-500 mb-3 tracking-widest">FAQ</div>
            <h2 className={`font-display text-4xl font-700 tracking-tight ${t.heading}`}>Common Questions</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, i) => (
              <div key={i} className={`rounded-xl border transition-colors duration-200 ${openFaq === i ? t.faqOpen : t.faqBorder}`}>
                <button className="w-full text-left px-6 py-5 flex items-center justify-between gap-4"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span className={`font-display font-500 text-sm ${t.heading}`}>{faq.q}</span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
                    className={`w-4 h-4 flex-shrink-0 transition-transform ${t.muted} ${openFaq === i ? "rotate-180" : ""}`}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m19 9-7 7-7-7" />
                  </svg>
                </button>
                {openFaq === i && (
                  <div className="px-6 pb-5">
                    <p className={`text-sm leading-relaxed ${t.body}`}>{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className={`py-24 px-6 border-t transition-colors duration-300 ${t.border}`}>
        <div className="max-w-4xl mx-auto text-center">
          <div className="w-20 h-20 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center mx-auto mb-8 glow-primary">
            <span className="text-3xl">🚀</span>
          </div>
          <h2 className={`font-display text-5xl font-800 tracking-tight mb-4 ${t.heading}`}>
            Ready to Bridge<br />
            <span className="gradient-text">Your Skill Gap?</span>
          </h2>
          <p className={`text-lg mb-10 max-w-lg mx-auto ${t.body}`}>
            Submit a resume to generate a personalized skill-gap report.
          </p>
          <div className="flex flex-wrap justify-center gap-4 mb-12">
            <button onClick={() => setAnalyzerOpen(true)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 rounded-xl font-display font-600 text-lg transition-all glow-primary hover:scale-[1.02]">
              Start Free Analysis
            </button>
            <Link to="/signup" className={`border px-8 py-4 rounded-xl font-display font-500 text-lg transition-colors ${t.outlineBtn}`}>
              Create an Account
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-6 text-sm">
            {["No resume file is stored", "Only analysis results are saved"].map((item) => (
              <div key={item} className={`flex items-center gap-1.5 ${t.muted}`}>
                <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5 text-emerald-500">
                  <path d="M3 8l3.5 3.5 6.5-7" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className={`border-t py-10 px-6 transition-colors duration-300 ${t.border}`}>
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
              <span className="text-indigo-500 text-xs font-bold font-display">S</span>
            </div>
            <span className="font-display font-600 text-sm">
              Skill<span className="text-indigo-500">Bridge</span>
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-6">
            {["Privacy", "Terms", "Contact", "GitHub"].map((link) => (
              <a key={link} href="#" className={`font-mono text-xs transition-colors ${t.muted} hover:text-indigo-500`}>{link}</a>
            ))}
            <Link to="/admin/login" className={`font-mono text-xs transition-colors ${t.muted} hover:text-indigo-500`}>Admin</Link>
          </div>
          <div className={`font-mono text-[10px] ${t.footerText}`}>© 2025 SkillBridge · BE Final Year Project</div>
        </div>
      </footer>
      {analyzerOpen && <ResumeAnalyzer dark={dark} onClose={() => setAnalyzerOpen(false)} />}
    </div>
  );
}

function AppRoutes({ dark, setDark }) {
  const { path } = useRouter();

  if (path === "/signup") return <UserSignUp dark={dark} setDark={setDark} />;
  if (path === "/login") return <UserLogin dark={dark} setDark={setDark} />;
  if (path === "/user/dashboard") return <UserDashboard dark={dark} setDark={setDark} />;
  if (path === "/admin/login") return <AdminLogin dark={dark} setDark={setDark} />;
  if (path === "/admin/dashboard") return <AdminDashboard dark={dark} setDark={setDark} />;
  return <HomePage dark={dark} setDark={setDark} />;
}

export default function App() {
  const [session, setSession] = useState(() => getSession());
  const [themeReadyFor, setThemeReadyFor] = useState(
    () => (!supabaseConfigured || !getSession()?.userId ? "local" : null),
  );
  const [dark, setDark] = useState(() => {
    try {
      return window.localStorage.getItem("skillbridge_theme") !== "light";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    ensureStoreInitialized();
    return subscribeStore(() => setSession(getSession()));
  }, []);

  useEffect(() => {
    if (!supabaseConfigured || !session?.userId) {
      setThemeReadyFor("local");
      return;
    }
    let active = true;
    setThemeReadyFor(null);
    fetchSupabaseUserData(session.userId, "theme")
      .then((theme) => {
        if (active && (theme === "light" || theme === "dark")) setDark(theme === "dark");
      })
      .catch((error) => {
        if (active) console.warn("Could not load the saved theme; using the browser preference.", error);
      })
      .finally(() => {
        if (active) setThemeReadyFor(session.userId);
      });
    return () => {
      active = false;
    };
  }, [session?.userId]);

  useEffect(() => {
    document.documentElement.classList.toggle("light-mode", !dark);
    if (supabaseConfigured && session?.userId && themeReadyFor !== session.userId) return;
    if (supabaseConfigured && session?.userId) {
      saveSupabaseUserData(session.userId, "theme", dark ? "dark" : "light").catch((error) => {
        console.warn("Could not sync the saved theme; storing it in this browser temporarily.", error);
        window.localStorage.setItem("skillbridge_theme", dark ? "dark" : "light");
      });
    } else {
      window.localStorage.setItem("skillbridge_theme", dark ? "dark" : "light");
    }
  }, [dark, session?.userId, themeReadyFor]);

  return (
    <RouterProvider>
      <AppRoutes dark={dark} setDark={setDark} />
    </RouterProvider>
  );
}
