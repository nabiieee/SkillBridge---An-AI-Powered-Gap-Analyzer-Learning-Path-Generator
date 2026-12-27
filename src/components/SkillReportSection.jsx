import { getThemeTokens } from "./PortalLayout.jsx";

const WEEK_LABELS = [
  "Week 1–2",
  "Week 3–4",
  "Week 5–6",
  "Week 7–8",
];

function formatAnalyzedDate(isoString) {
  if (!isoString) return "";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function CircularProgress({ percent, dark, t }) {
  const safePercent = Math.max(0, Math.min(100, Number(percent) || 0));
  const size = 148;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safePercent / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="skillbridge-match-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="55%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={dark ? "#1e2a4a" : "#e2e8f0"}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#skillbridge-match-grad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 0.7s ease",
            filter: dark ? "drop-shadow(0 0 8px rgba(14, 165, 233, 0.45))" : "none",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`font-display text-4xl font-700 leading-none ${t.heading}`}>
          {safePercent}%
        </span>
        <span className={`font-mono text-[10px] tracking-widest mt-1.5 ${t.muted}`}>
          ROLE MATCH
        </span>
      </div>
    </div>
  );
}

function getPriorityStyles(priority, dark) {
  const level = String(priority || "medium").toLowerCase();
  if (level === "high") {
    return dark
      ? "text-red-400 bg-red-500/10 border-red-500/30"
      : "text-red-600 bg-red-50 border-red-200";
  }
  return dark
    ? "text-amber-400 bg-amber-500/10 border-amber-500/30"
    : "text-amber-700 bg-amber-50 border-amber-200";
}

function getMissingPillStyles(priority, dark) {
  const level = String(priority || "medium").toLowerCase();
  if (level === "high") {
    return dark
      ? "border-red-500/35 bg-red-500/10 text-red-300"
      : "border-red-200 bg-red-50 text-red-700";
  }
  return dark
    ? "border-orange-500/35 bg-orange-500/10 text-orange-300"
    : "border-orange-200 bg-orange-50 text-orange-700";
}

function normalizeSkillEntries(richList, fallbackNames, defaultFound) {
  if (Array.isArray(richList) && richList.length > 0) {
    return richList.map((item) =>
      typeof item === "string"
        ? { name: item, priority: "medium", found: defaultFound }
        : {
            name: item?.name || "",
            priority: item?.priority || "medium",
            found: typeof item?.found === "boolean" ? item.found : defaultFound,
          },
    ).filter((item) => item.name);
  }
  if (Array.isArray(fallbackNames)) {
    return fallbackNames
      .filter(Boolean)
      .map((name) => ({ name: String(name), priority: "medium", found: defaultFound }));
  }
  return [];
}

export function SkillReportCard({ dark, report, onOpenAnalyzer }) {
  const t = getThemeTokens(dark);

  if (!report) {
    return (
      <section
        aria-labelledby="my-skill-report-title"
        className={`relative overflow-hidden rounded-2xl border p-6 sm:p-8 ${t.card} ${
          dark ? "shadow-[0_0_50px_rgba(14,165,233,0.08)]" : ""
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-sky-500/10 blur-3xl"
        />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0 glow-accent">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="w-8 h-8" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M6.75 3.75h7.5L18 7.5v12.75H6.75V3.75Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 3.75V7.5H18" />
              </svg>
            </div>
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border border-sky-500/30 bg-sky-500/10 mb-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span className="font-mono text-[10px] tracking-widest text-sky-400">
                  MY SKILL REPORT
                </span>
              </div>
              <h2 id="my-skill-report-title" className={`font-display text-2xl font-700 ${t.heading}`}>
                No report yet
              </h2>
              <p className={`text-sm mt-1.5 max-w-xl leading-relaxed ${t.muted}`}>
                Upload your resume to get your personal Role Match score, detected and missing skills, strengths &amp; gaps, and an interactive 6–8 weeks learning roadmap.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAnalyzer}
            className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3.5 rounded-xl font-display font-600 text-sm transition-all glow-primary cursor-pointer"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-4 h-4" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v3.75c0 .966.784 1.75 1.75 1.75h10.5A1.75 1.75 0 0 0 19 18.25V14.5" />
            </svg>
            Analyze My Resume
          </button>
        </div>
      </section>
    );
  }

  const strengths = normalizeSkillEntries(report.strengths, report.detected_skills, true);
  const gaps = normalizeSkillEntries(report.gaps, report.missing_skills, false);
  const detectedNames = strengths.map((s) => s.name);
  const analyzedDate = formatAnalyzedDate(report.created_at);

  return (
    <section
      aria-labelledby="my-skill-report-title"
      className={`relative overflow-hidden rounded-2xl border p-6 sm:p-7 ${t.card} ${
        dark ? "shadow-[0_0_50px_rgba(14,165,233,0.1)]" : ""
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-12 w-72 h-72 rounded-full bg-sky-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-16 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <div className="relative space-y-6">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border border-sky-500/30 bg-sky-500/10">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span className="font-mono text-[10px] tracking-widest text-sky-400">
                  MY SKILL REPORT
                </span>
              </span>
              {analyzedDate && (
                <span className={`font-mono text-[10px] ${t.muted}`}>
                  Analyzed {analyzedDate}
                </span>
              )}
              {report.file_name && (
                <span
                  className={`font-mono text-[10px] px-2 py-0.5 rounded border truncate max-w-[220px] ${t.border} ${t.muted}`}
                  title={report.file_name}
                >
                  {report.file_name}
                </span>
              )}
            </div>
            <h2 id="my-skill-report-title" className={`font-display text-2xl sm:text-3xl font-700 ${t.heading}`}>
              Target Role: <span className="gradient-text">{report.target_role}</span>
            </h2>
            {report.summary && (
              <p className={`text-sm mt-2 max-w-3xl leading-relaxed ${t.body}`}>
                {report.summary}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAnalyzer}
            className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-display font-600 text-sm transition-all glow-primary cursor-pointer"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-4 h-4" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" />
            </svg>
            Re-Analyze My Resume
          </button>
        </div>

        {/* Circular Score + Skills Pills */}
        <div className="grid lg:grid-cols-[auto_1fr] gap-6 items-center">
          <div className={`rounded-2xl border p-5 flex flex-col items-center justify-center gap-3 ${t.subtleBox}`}>
            <CircularProgress percent={report.match_percent} dark={dark} t={t} />
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-emerald-400">{strengths.length} detected</span>
              <span className={t.dimmed}>·</span>
              <span className={dark ? "text-orange-400" : "text-orange-600"}>{gaps.length} missing</span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 h-full">
            {/* Skills Detected Pills */}
            <div className={`rounded-2xl border p-5 ${t.subtleBox}`}>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-mono text-[10px] tracking-widest text-emerald-400">
                  SKILLS DETECTED
                </span>
                <span className={`font-mono text-[10px] ${t.muted}`}>{detectedNames.length}</span>
              </div>
              {detectedNames.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {detectedNames.map((skillName) => (
                    <span
                      key={skillName}
                      className={`px-3 py-1 rounded-lg border text-xs font-medium ${
                        dark
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {skillName}
                    </span>
                  ))}
                </div>
              ) : (
                <p className={`text-sm ${t.muted}`}>No core role skills detected yet.</p>
              )}
            </div>

            {/* Missing Skills Pills */}
            <div className={`rounded-2xl border p-5 ${t.subtleBox}`}>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className={`font-mono text-[10px] tracking-widest ${dark ? "text-orange-400" : "text-orange-600"}`}>
                  MISSING SKILLS
                </span>
                <span className={`font-mono text-[10px] ${t.muted}`}>{gaps.length}</span>
              </div>
              {gaps.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {gaps.map((skill) => (
                    <span
                      key={skill.name}
                      className={`px-3 py-1 rounded-lg border text-xs font-medium ${getMissingPillStyles(skill.priority, dark)}`}
                    >
                      {skill.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-emerald-400">Great work — all core role skills detected!</p>
              )}
            </div>
          </div>
        </div>

        {/* Gaps List */}
        <div className="grid gap-4">
          <div className={`rounded-2xl border p-5 ${t.subtleBox}`}>
            <div className={`font-mono text-[10px] tracking-widest mb-3 ${dark ? "text-red-400" : "text-red-600"}`}>
              GAPS TO CLOSE
            </div>
            {gaps.length > 0 ? (
              <ul className="space-y-2.5">
                {gaps.map((skill) => (
                  <li key={skill.name} className="flex items-center justify-between gap-3 text-sm">
                    <span className={`flex items-center gap-2.5 min-w-0 ${t.body}`}>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          String(skill.priority).toLowerCase() === "high"
                            ? "bg-red-500/15 text-red-400"
                            : "bg-orange-500/15 text-orange-400"
                        }`}
                      >
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} className="w-3 h-3" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M8 4.5v4m0 3h.01" />
                        </svg>
                      </span>
                      <span className="truncate font-medium">{skill.name}</span>
                    </span>
                    <span className={`font-mono text-[9px] uppercase px-2 py-0.5 rounded border shrink-0 ${getPriorityStyles(skill.priority, dark)}`}>
                      {skill.priority} priority
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-emerald-400">
                No major skill gaps detected for this target role.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function RoadmapSection({
  dark,
  report,
  onToggleStep,
  onResetRoadmap,
  unlockBanner,
  onDismissUnlock,
}) {
  const t = getThemeTokens(dark);
  const roadmap = Array.isArray(report?.roadmap) ? report.roadmap : [];
  if (!report || roadmap.length === 0) return null;

  const storedProgress = Array.isArray(report.roadmap_step_progress)
    ? report.roadmap_step_progress
    : [];
  const completedSteps = roadmap.reduce((steps, _phase, index) => {
    steps.push(Boolean(storedProgress[index]) && (index === 0 || steps[index - 1]));
    return steps;
  }, []);
  const completedCount = completedSteps.filter(Boolean).length;
  const completionPercent = Math.min(100, Math.round((completedCount / 4) * 100));

  return (
    <section
      aria-labelledby="roadmap-section-title"
      className={`rounded-2xl border p-6 sm:p-7 ${t.card}`}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="font-mono text-[10px] tracking-widest text-indigo-400 mb-1.5">
            PERSONALIZED LEARNING PATH
          </div>
          <h2 id="roadmap-section-title" className={`font-display text-xl sm:text-2xl font-700 ${t.heading}`}>
            Your Next 6-8 Weeks Roadmap
          </h2>
          <p className={`text-sm mt-1 ${t.muted}`}>
            Complete each step to unlock the next stage for <span className={t.body}>{report.target_role}</span>. Progress is saved automatically to your account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onResetRoadmap}
            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              dark
                ? "border-[#354568] text-slate-300 hover:bg-white/5"
                : "border-slate-300 text-slate-600 hover:bg-slate-50"
            }`}
          >
            Reset Roadmap
          </button>
          <div className={`rounded-xl border px-4 py-3 min-w-60 ${t.subtleBox}`}>
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className={`font-mono text-[10px] tracking-widest ${t.muted}`}>
                ROADMAP PROGRESS
              </span>
              <span className="font-mono text-xs font-medium text-sky-400">
                {completedCount} / 4 steps completed
              </span>
            </div>
            <div className={`h-2 w-full rounded-full overflow-hidden ${dark ? "bg-[#1a2540]" : "bg-slate-200"}`}>
              <div className="h-full progress-bar" style={{ width: `${completionPercent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {unlockBanner && (
        <div
          role="status"
          className="mb-5 px-4 py-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 text-sm font-medium flex items-center justify-between gap-3 animate-pulse"
        >
          <span>{unlockBanner}</span>
          {onDismissUnlock && (
            <button
              type="button"
              onClick={onDismissUnlock}
              className="text-xs font-mono opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {roadmap.map((phase, phaseIndex) => {
          const phaseId = phase.phase ?? phaseIndex + 1;
          const isComplete = completedSteps[phaseIndex];
          const isUnlocked = phaseIndex === 0 || completedSteps[phaseIndex - 1];
          const stepNumber = String(phaseIndex + 1).padStart(2, "0");
          const weekLabel = WEEK_LABELS[phaseIndex] || phase.duration || `Phase ${phaseId}`;
          const actions = Array.isArray(phase.actions) ? phase.actions : [];
          const checkboxId = `roadmap-${report.id}-step-${phaseIndex}`;

          return (
            <article
              key={`${report.id}-phase-${phaseId}`}
              aria-label={`Step ${stepNumber}, ${weekLabel}: ${phase.title}${isUnlocked ? "" : " (Locked)"}`}
              className={`relative rounded-2xl border p-5 flex flex-col transition-all overflow-hidden ${
                !isUnlocked
                  ? dark
                    ? "border-[#1e2a4a] bg-[#0a0f1f]/70 opacity-50"
                    : "border-slate-300 bg-slate-100/80 opacity-50"
                  : isComplete
                    ? dark
                      ? "border-emerald-500/50 bg-emerald-500/5"
                      : "border-emerald-400 bg-emerald-50/50"
                    : t.subtleBox
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium ${
                        !isUnlocked
                          ? dark
                            ? "border-slate-600/50 bg-slate-800/70 text-slate-400"
                            : "border-slate-300 bg-slate-200 text-slate-500"
                          : isComplete
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                            : "border-indigo-500/30 bg-indigo-500/10 text-indigo-400"
                      }`}
                    >
                      {!isUnlocked && (
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-3 h-3" aria-hidden="true">
                          <rect x="3" y="7" width="10" height="7" rx="1.5" />
                          <path strokeLinecap="round" d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                        </svg>
                      )}
                      {stepNumber}
                    </span>
                    <span className={`font-mono text-[10px] ${t.muted}`}>{weekLabel}</span>
                  </div>
                  <h3 className={`font-display text-base font-600 ${t.heading}`}>{phase.title}</h3>
                </div>
                <label
                  htmlFor={checkboxId}
                  className={`flex shrink-0 items-center gap-2 text-xs ${
                    isUnlocked ? "cursor-pointer" : "cursor-not-allowed"
                  } ${isComplete ? "text-emerald-400" : t.muted}`}
                >
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={Boolean(isComplete)}
                    disabled={!isUnlocked}
                    onChange={(event) => onToggleStep(phaseIndex, event.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span>{isComplete ? "Complete" : "Done"}</span>
                </label>
              </div>

              {!isUnlocked && (
                <div
                  className={`mb-3 px-3 py-2 rounded-xl border text-[11px] flex items-center gap-2 ${
                    dark
                      ? "border-slate-700/70 bg-slate-900/70 text-slate-300"
                      : "border-slate-300 bg-white/80 text-slate-600"
                  }`}
                >
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.7} className="w-3.5 h-3.5 shrink-0 text-amber-400" aria-hidden="true">
                    <rect x="3" y="7" width="10" height="7" rx="1.5" />
                    <path strokeLinecap="round" d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                  </svg>
                  <span>Complete previous step to unlock</span>
                </div>
              )}

              {Array.isArray(phase.skills) && phase.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {phase.skills.map((skill) => (
                    <span
                      key={skill}
                      className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                        dark
                          ? "border-sky-500/25 bg-sky-500/10 text-sky-300"
                          : "border-sky-200 bg-sky-50 text-sky-700"
                      }`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}

              <ul className={`space-y-2.5 mt-auto pt-3 border-t border-dashed ${
                dark ? "border-[#1e2a4a]" : "border-slate-200"
              }`}>
                {actions.map((action, actionIndex) => (
                  <li key={`${phaseId}-${actionIndex}`} className={`flex items-start gap-2.5 text-xs leading-relaxed ${t.body}`}>
                    <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-indigo-400" />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
