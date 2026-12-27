import { useEffect, useState } from "react";
import { getThemeTokens } from "./PortalLayout.jsx";
import { generateInterviewQuestions } from "../data/interviewQuestions.js";

function computeDistribution(questions) {
  const counts = {};
  questions.forEach((item) => {
    counts[item.skill] = (counts[item.skill] || 0) + 1;
  });
  return Object.entries(counts);
}

export default function InterviewPrepSection({
  dark,
  user,
  report,
  savedPrep,
  onSavePrep,
}) {
  const t = getThemeTokens(dark);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [expanded, setExpanded] = useState(true);

  const missingSkills = report?.missing_skills || [];
  const targetRole = report?.target_role || savedPrep?.target_role || "";

  useEffect(() => {
    if (!user) return;
    if (!targetRole) {
      setQuestions([]);
      setAnswers({});
      return;
    }

    const savedQuestions = Array.isArray(savedPrep?.questions) ? savedPrep.questions : [];
    const sameContext =
      savedQuestions.length === 15 &&
      savedPrep?.target_role === targetRole &&
      JSON.stringify(savedPrep?.missing_skills || []) === JSON.stringify(missingSkills);

    if (sameContext) {
      setQuestions(savedQuestions);
      setAnswers(savedPrep.answers && typeof savedPrep.answers === "object" ? savedPrep.answers : {});
      return;
    }

    // Generate a fresh 15-question set tailored to this user's missing skills & target role
    const fresh = generateInterviewQuestions({
      missingSkills,
      targetRole,
      seed: `${user.id}-${targetRole}-initial`,
    });
    setQuestions(fresh);
    setAnswers({});
    onSavePrep({
      target_role: targetRole,
      missing_skills: missingSkills,
      questions: fresh,
      answers: {},
      last_score: savedPrep?.last_score ?? 0,
      total_questions: 15,
      readiness_percent: savedPrep?.readiness_percent ?? 0,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, targetRole, JSON.stringify(missingSkills)]);

  if (!user) return null;
  if (!targetRole) {
    return (
      <section className={`rounded-2xl border p-6 sm:p-7 ${t.card}`}>
        <h2 className={`font-display text-lg font-600 ${t.heading}`}>Interview Preparation</h2>
        <p className={`text-sm mt-2 ${t.muted}`}>
          Analyze a resume to generate interview questions based on your target role and skill gaps.
        </p>
      </section>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.reduce((sum, item) => {
    return sum + (answers[item.id] === item.correctIndex ? 1 : 0);
  }, 0);
  const totalCount = questions.length || 15;
  const readinessPercent = Math.round((correctCount / totalCount) * 100);
  const distribution = computeDistribution(questions);

  function handleSelectOption(questionItem, optionIndex) {
    if (Object.prototype.hasOwnProperty.call(answers, questionItem.id)) return;
    const nextAnswers = { ...answers, [questionItem.id]: optionIndex };
    const nextScore = questions.reduce((sum, item) => {
      return sum + (nextAnswers[item.id] === item.correctIndex ? 1 : 0);
    }, 0);
    const nextReadiness = Math.round((nextScore / totalCount) * 100);
    setAnswers(nextAnswers);
    onSavePrep({
      target_role: targetRole,
      missing_skills: missingSkills,
      questions,
      answers: nextAnswers,
      last_score: nextScore,
      total_questions: totalCount,
      readiness_percent: nextReadiness,
    });
  }

  function handleRetake() {
    const fresh = generateInterviewQuestions({
      missingSkills,
      targetRole,
      seed: `${user.id}-${Date.now()}-${Math.random()}`,
    });
    setQuestions(fresh);
    setAnswers({});
    setExpanded(true);
    onSavePrep({
      target_role: targetRole,
      missing_skills: missingSkills,
      questions: fresh,
      answers: {},
      last_score: correctCount,
      total_questions: 15,
      readiness_percent: readinessPercent,
    });
  }

  return (
    <section
      aria-labelledby="interview-prep-title"
      className={`rounded-2xl border p-6 sm:p-7 ${t.card}`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full border border-indigo-500/30 bg-indigo-500/10">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
              <span className="font-mono text-[10px] tracking-widest text-indigo-400">
                INTERVIEW PREP · 15 MCQS
              </span>
            </span>
            {report ? (
              <span className={`font-mono text-[10px] ${t.muted}`}>
                Tailored for {targetRole}
              </span>
            ) : (
              <span className={`font-mono text-[10px] ${t.muted}`}>
                General readiness set (analyze resume to personalize)
              </span>
            )}
          </div>
          <h2 id="interview-prep-title" className={`font-display text-xl sm:text-2xl font-700 ${t.heading}`}>
            Interview Prep
          </h2>
          {distribution.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {distribution.map(([skill, count]) => (
                <span
                  key={skill}
                  className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                    dark
                      ? "border-sky-500/25 bg-sky-500/10 text-sky-300"
                      : "border-sky-200 bg-sky-50 text-sky-700"
                  }`}
                >
                  {skill}: {count} Q{count > 1 ? "s" : ""}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className={`rounded-xl border px-4 py-3 min-w-44 ${t.subtleBox}`}>
            <div className={`font-mono text-[10px] tracking-widest ${t.muted}`}>
              SCORE &amp; READINESS
            </div>
            <div className={`font-display text-lg font-700 mt-0.5 ${t.heading}`}>
              You scored {correctCount}/{totalCount}
            </div>
            <div className="text-xs font-mono text-sky-400 mt-0.5">
              Interview Readiness: {readinessPercent}%
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={handleRetake}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-display font-600 transition-colors cursor-pointer glow-primary"
            >
              Retake / New 15 Questions
            </button>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${t.outlineBtn}`}
            >
              {expanded ? "Collapse" : "Expand"}
            </button>
          </div>
        </div>
      </div>

      {/* Progress Strip */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-xs font-mono mb-1.5">
          <span className={t.muted}>
            Answered {answeredCount} of {totalCount}
          </span>
          {typeof savedPrep?.last_score === "number" && answeredCount === 0 && savedPrep.last_score > 0 && (
            <span className={t.muted}>
              Last saved score: {savedPrep.last_score}/{savedPrep.total_questions || 15} ({savedPrep.readiness_percent || 0}%)
            </span>
          )}
        </div>
        <div className={`h-1.5 w-full rounded-full overflow-hidden ${dark ? "bg-[#1a2540]" : "bg-slate-200"}`}>
          <div
            className="h-full progress-bar"
            style={{ width: `${Math.round((answeredCount / totalCount) * 100)}%` }}
          />
        </div>
      </div>

      {expanded && (
        <div className="grid md:grid-cols-2 gap-4">
          {questions.map((item, qIndex) => {
            const selected = answers[item.id];
            const isAnswered = typeof selected === "number";
            const isCorrect = isAnswered && selected === item.correctIndex;

            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 flex flex-col gap-3.5 ${
                  !isAnswered
                    ? t.subtleBox
                    : isCorrect
                      ? dark
                        ? "border-emerald-500/40 bg-emerald-500/5"
                        : "border-emerald-300 bg-emerald-50/50"
                      : dark
                        ? "border-red-500/40 bg-red-500/5"
                        : "border-red-300 bg-red-50/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10px] px-2 py-0.5 rounded border ${
                    dark
                      ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
                      : "border-indigo-200 bg-indigo-50 text-indigo-700"
                  }`}>
                    Q{qIndex + 1} · {item.skill}
                  </span>
                  {isAnswered && (
                    <span className={`font-mono text-[10px] font-medium px-2 py-0.5 rounded border ${
                      isCorrect
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                        : "border-red-500/40 bg-red-500/15 text-red-400"
                    }`}>
                      {isCorrect ? "Correct ✓" : "Wrong ✕"}
                    </span>
                  )}
                </div>

                <h3 className={`font-display text-sm sm:text-[15px] font-600 leading-snug ${t.heading}`}>
                  {item.question}
                </h3>

                <div className="space-y-2">
                  {item.options.map((option, optIndex) => {
                    const isPicked = selected === optIndex;
                    const isRightOption = optIndex === item.correctIndex;

                    let optionClasses = dark
                      ? "border-[#1e2a4a] bg-[#0f1628] hover:border-indigo-500/60 text-[#c9d1e8]"
                      : "border-slate-200 bg-white hover:border-indigo-400 text-slate-700";

                    if (isAnswered) {
                      if (isRightOption) {
                        optionClasses = dark
                          ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200 font-medium"
                          : "border-emerald-400 bg-emerald-50 text-emerald-900 font-medium";
                      } else if (isPicked && !isRightOption) {
                        optionClasses = dark
                          ? "border-red-500/60 bg-red-500/15 text-red-200"
                          : "border-red-400 bg-red-50 text-red-900";
                      } else {
                        optionClasses = dark
                          ? "border-[#1e2a4a]/60 bg-[#0f1628]/50 text-[#5b6787]"
                          : "border-slate-200 bg-slate-50 text-slate-400";
                      }
                    }

                    return (
                      <button
                        key={option}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(item, optIndex)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors flex items-start gap-2.5 ${
                          isAnswered ? "cursor-default" : "cursor-pointer"
                        } ${optionClasses}`}
                      >
                        <span className="font-mono text-[10px] mt-0.5 shrink-0 opacity-75">
                          {String.fromCharCode(65 + optIndex)}.
                        </span>
                        <span className="flex-1">{option}</span>
                      </button>
                    );
                  })}
                </div>

                {isAnswered && item.explanation && (
                  <p className={`text-xs leading-relaxed pt-2 border-t border-dashed ${
                    dark ? "border-[#1e2a4a] text-[#a8b0cc]" : "border-slate-200 text-slate-600"
                  }`}>
                    <strong className={isCorrect ? "text-emerald-400" : "text-amber-400"}>
                      Explanation:
                    </strong>{" "}
                    {item.explanation}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
