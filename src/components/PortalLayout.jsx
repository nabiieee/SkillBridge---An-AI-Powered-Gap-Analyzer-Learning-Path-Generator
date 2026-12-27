import { Link } from "../router.jsx"

export function getThemeTokens(dark) {
  return dark
    ? {
        page: "bg-[#080c18] text-[#e8eaf2]",
        nav: "border-[#1e2a4a] bg-[#080c18]/90",
        navLink: "text-[#6b7899] hover:text-[#e8eaf2]",
        sectionAlt: "bg-[#0a0f1f]",
        border: "border-[#1e2a4a]",
        card: "bg-[#0f1628] border-[#1e2a4a]",
        input:
          "bg-[#0a0f1f] border-[#1e2a4a] text-[#e8eaf2] placeholder-[#4a5878] focus:border-indigo-500",
        heading: "text-white",
        body: "text-[#a8b0cc]",
        muted: "text-[#6b7899]",
        dimmed: "text-[#3d4f72]",
        outlineBtn:
          "border-[#1e2a4a] hover:border-[#2d3a5e] text-[#a8b0cc] hover:text-white",
        toggleTrack: "bg-indigo-600/30 border-indigo-500/50",
        toggleThumb: "translate-x-6 bg-indigo-400",
        subtleBox: "bg-[#0a0f1f] border-[#1e2a4a]",
        divider: "bg-[#1e2a4a]",
      }
    : {
        page: "bg-[#f5f6fa] text-[#111827]",
        nav: "border-slate-200 bg-white/90",
        navLink: "text-slate-500 hover:text-slate-900",
        sectionAlt: "bg-white",
        border: "border-slate-200",
        card: "bg-white border-slate-200",
        input:
          "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500",
        heading: "text-slate-900",
        body: "text-slate-600",
        muted: "text-slate-500",
        dimmed: "text-slate-400",
        outlineBtn:
          "border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-900",
        toggleTrack: "bg-slate-200 border-slate-300",
        toggleThumb: "translate-x-0 bg-white",
        subtleBox: "bg-slate-50 border-slate-200",
        divider: "bg-slate-200",
      }
}

export const JOB_TYPE_BADGES = {
  "Full-time": "text-indigo-400 bg-indigo-500/10 border-indigo-500/30",
  "Part-time": "text-amber-400 bg-amber-500/10 border-amber-500/30",
  Remote: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
}

export const APPLICATION_STATUS_BADGES = {
  Pending: "text-amber-400 bg-amber-500/10 border-amber-500/35",
  Shortlisted: "text-sky-400 bg-sky-500/10 border-sky-500/35",
  Accepted: "text-emerald-400 bg-emerald-500/10 border-emerald-500/35",
  Rejected: "text-red-400 bg-red-500/10 border-red-500/35",
  Hired: "text-emerald-300 bg-emerald-500/15 border-emerald-400/40",
  "Hired 🎉": "text-emerald-300 bg-emerald-500/15 border-emerald-400/40",
  "Interview Rejected": "text-rose-300 bg-rose-500/10 border-rose-400/35",
  "On Hold": "text-amber-300 bg-amber-500/10 border-amber-400/35",
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return "Open"
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function isDeadlineExpired(dateStr) {
  if (!dateStr) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const deadline = new Date(`${dateStr}T23:59:59`)
  if (Number.isNaN(deadline.getTime())) return false
  return deadline < today
}

export function PortalLayout({ dark, setDark, badge, rightActions, children }) {
  const t = getThemeTokens(dark)

  return (
    <div
      className={`min-h-screen font-body transition-colors duration-300 ${t.page}`}
    >
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-300 ${t.nav}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center">
                <span className="text-indigo-400 text-sm font-bold font-display">
                  S
                </span>
              </div>
              <span className="font-display font-700 text-lg tracking-tight">
                Skill<span className="text-indigo-500">Bridge</span>
              </span>
            </Link>
            {badge && (
              <span className="hidden sm:inline-flex font-mono text-[10px] tracking-widest px-2.5 py-0.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
                {badge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setDark(!dark)}
              aria-label="Toggle theme"
              className={`relative w-12 h-6 rounded-full border transition-all duration-300 flex items-center px-0.5 ${t.toggleTrack}`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shadow text-[11px] transition-transform duration-300 ${t.toggleThumb}`}
              >
                {dark ? "🌙" : "☀️"}
              </span>
            </button>
            <div className={`w-px h-4 ${t.divider}`} />
            {rightActions}
          </div>
        </div>
      </header>

      <main>{children}</main>
    </div>
  )
}
