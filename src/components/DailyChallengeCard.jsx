import { useState } from "react";
import { getThemeTokens } from "./PortalLayout.jsx";
import { getLocalDateKey, getOffsetDateKey } from "../data/store.js";

const TASK_TEMPLATES = [
  (skill) => `Learn 1 core concept in ${skill} and write 3 bullet notes`,
  (skill) => `Practice 1 mini hands-on exercise focused on ${skill}`,
  (skill) => `Review 3 common interview questions about ${skill}`,
  (skill) => `Build a tiny 15-minute snippet or demo using ${skill}`,
  (skill) => `Read official documentation for 1 key ${skill} feature`,
  (skill) => `Refactor an old project note to include ${skill} best practices`,
  (skill) => `Explain ${skill} out loud as if answering a technical interviewer`,
];

const CONFETTI_PIECES = [
  { color: "#6366f1", dx: "-55px", dy: "-48px", rot: "220deg", left: "48%" },
  { color: "#0ea5e9", dx: "52px", dy: "-52px", rot: "-240deg", left: "50%" },
  { color: "#10b981", dx: "-80px", dy: "-20px", rot: "310deg", left: "46%" },
  { color: "#f59e0b", dx: "78px", dy: "-24px", rot: "-280deg", left: "54%" },
  { color: "#ec4899", dx: "-30px", dy: "-65px", rot: "180deg", left: "49%" },
  { color: "#38bdf8", dx: "28px", dy: "-68px", rot: "-200deg", left: "52%" },
  { color: "#a78bfa", dx: "-68px", dy: "16px", rot: "360deg", left: "47%" },
  { color: "#34d399", dx: "66px", dy: "14px", rot: "-320deg", left: "53%" },
  { color: "#fbbf24", dx: "-14px", dy: "-74px", rot: "260deg", left: "50%" },
  { color: "#818cf8", dx: "18px", dy: "-58px", rot: "-190deg", left: "51%" },
  { color: "#fb7185", dx: "-44px", dy: "-32px", rot: "300deg", left: "48%" },
  { color: "#2dd4bf", dx: "44px", dy: "-36px", rot: "-260deg", left: "52%" },
];

function hashString(input) {
  let h = 2166136261;
  const str = String(input || "");
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getDailyTask({ user, report, dateKey }) {
  const missingSkills = Array.isArray(report?.missing_skills) ? report.missing_skills : [];
  const roadmapActions = Array.isArray(report?.roadmap)
    ? report.roadmap.flatMap((phase) =>
        Array.isArray(phase.actions)
          ? phase.actions.map((action) => ({
              label: action,
              tag: (phase.skills && phase.skills[0]) || report?.target_role || "Roadmap",
            }))
          : [],
      )
    : [];

  const skillPool =
    missingSkills.length > 0
      ? missingSkills
      : Array.isArray(user?.skills) && user.skills.length > 0
        ? user.skills
        : ["Problem Solving"];

  const generated = skillPool.flatMap((skill) =>
    TASK_TEMPLATES.map((fn) => ({ label: fn(skill), tag: skill })),
  );

  const combinedPool = [...roadmapActions, ...generated];
  const index = hashString(`${dateKey}|${user?.id || "anon"}`) % combinedPool.length;
  return combinedPool[index];
}

function getLast7Days(completedDates = [], baseDate = new Date()) {
  const completedSet = new Set(completedDates);
  const todayKey = getLocalDateKey(baseDate);
  const days = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
    d.setDate(d.getDate() + offset);
    const key = getLocalDateKey(d);
    const dayLabel = d.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 2);
    const dayNum = d.getDate();
    days.push({
      key,
      dayLabel,
      dayNum,
      isToday: key === todayKey,
      completed: completedSet.has(key),
    });
  }
  return days;
}

export default function DailyChallengeCard({
  dark,
  user,
  report,
  streakData,
  onCompleteToday,
}) {
  const t = getThemeTokens(dark);
  const [celebrating, setCelebrating] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  if (!user) return null;

  const todayKey = getLocalDateKey();
  const yesterdayKey = getOffsetDateKey(-1);
  const task = getDailyTask({ user, report, dateKey: todayKey });
  const days = getLast7Days(streakData?.completedDates || []);
  const streak = streakData?.streak ?? 0;
  const completedToday = Boolean(streakData?.completedToday);
  const missedYesterday =
    !completedToday &&
    streakData?.lastCompletedDate &&
    streakData.lastCompletedDate !== yesterdayKey &&
    streak === 0;

  function handleComplete() {
    if (completedToday) return;
    const next = onCompleteToday();
    setCelebrating(true);
    setSuccessMsg(`Awesome! You hit a Day ${next?.streak ?? streak + 1} Streak 🔥`);
    window.setTimeout(() => setCelebrating(false), 1300);
  }

  return (
    <section
      aria-labelledby="daily-challenge-title"
      className={`relative overflow-hidden rounded-2xl border p-5 sm:p-6 ${t.card} ${
        dark ? "shadow-[0_0_40px_rgba(245,158,11,0.08)]" : ""
      }`}
    >
      {/* Subtle celebratory confetti */}
      {celebrating && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className="confetti-piece absolute bottom-1/2 w-2 h-2 rounded-xs"
              style={{
                backgroundColor: piece.color,
                left: piece.left,
                "--dx": piece.dx,
                "--dy": piece.dy,
                "--rot": piece.rot,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0">
          <div className="w-12 h-12 rounded-2xl border border-amber-500/35 bg-amber-500/15 flex items-center justify-center text-2xl shrink-0">
            🔥
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h2 id="daily-challenge-title" className={`font-display text-lg font-700 ${t.heading}`}>
                Daily Challenge 🔥
              </h2>
              <span
                className={`font-mono text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                  streak > 0
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-400"
                    : `${t.border} ${t.muted}`
                }`}
              >
                Day {streak} Streak
              </span>
              {task?.tag && (
                <span
                  className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                    dark
                      ? "border-sky-500/25 bg-sky-500/10 text-sky-300"
                      : "border-sky-200 bg-sky-50 text-sky-700"
                  }`}
                >
                  {task.tag}
                </span>
              )}
            </div>
            <p className={`text-sm ${t.body}`}>
              <span className={`font-medium ${t.muted}`}>Today&apos;s Task:</span>{" "}
              <span className={t.heading}>{task.label}</span>
            </p>
            {missedYesterday && (
              <p className="text-xs text-amber-400 mt-1">
                You missed a day, so your streak reset to 0. Complete today&apos;s task to restart!
              </p>
            )}
            {successMsg && (
              <p role="status" className="text-xs text-emerald-400 font-medium mt-1">
                {successMsg}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
          {/* Last 7 Days Calendar */}
          <div className={`rounded-xl border px-3 py-2 ${t.subtleBox}`}>
            <div className={`font-mono text-[9px] tracking-widest mb-1.5 text-center ${t.muted}`}>
              LAST 7 DAYS
            </div>
            <div className="flex items-center gap-1.5">
              {days.map((day) => (
                <div
                  key={day.key}
                  title={`${day.key}${day.completed ? " (Completed)" : day.isToday ? " (Today)" : " (Missed)"}`}
                  className="flex flex-col items-center gap-1"
                >
                  <span className={`font-mono text-[9px] ${day.isToday ? "text-indigo-400 font-semibold" : t.muted}`}>
                    {day.dayLabel}
                  </span>
                  <span
                    className={`w-6 h-6 rounded-lg border flex items-center justify-center text-[11px] font-bold transition-colors ${
                      day.completed
                        ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-400"
                        : day.isToday
                          ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-400"
                          : dark
                            ? "border-[#1e2a4a] bg-[#0f1628] text-red-400/70"
                            : "border-slate-200 bg-white text-red-400"
                    }`}
                  >
                    {day.completed ? "✓" : day.isToday ? "•" : "×"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={completedToday}
            onClick={handleComplete}
            className={`px-5 py-3 rounded-xl font-display font-600 text-xs sm:text-sm transition-all whitespace-nowrap ${
              completedToday
                ? "bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 cursor-default"
                : "bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer glow-primary"
            }`}
          >
            {completedToday ? "Completed Today ✓" : "Mark Today's Challenge Complete"}
          </button>
        </div>
      </div>
    </section>
  );
}
