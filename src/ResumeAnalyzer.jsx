import { useEffect, useRef, useState } from "react";
import { TARGET_ROLES, analyzeResume, extractResumeText, matchJobDescription } from "./resumeAnalysis.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_JOB_DESCRIPTION_LENGTH = 12000;
const ACCEPTED_EXTENSIONS = ["pdf", "docx", "txt"];

function Icon({ children, className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

export default function ResumeAnalyzer({ dark, onClose, onAnalysisComplete, initialResume }) {
  const inputRef = useRef(null);
  const autoRunRef = useRef(false);
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState(initialResume?.targetRole || "");
  const [jobDescription, setJobDescription] = useState("");
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState(initialResume?.text ? "processing" : "upload");
  const [status, setStatus] = useState(initialResume?.text ? "Analyzing your built resume" : "");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [savedToAccount, setSavedToAccount] = useState(false);
  const [saveError, setSaveError] = useState("");

  const panel = dark ? "bg-[#0f1628] border-[#243254] text-[#e8eaf2]" : "bg-white border-[#dfe3ee] text-[#111827]";
  const subtle = dark ? "bg-[#0a1020] border-[#1e2a4a]" : "bg-[#f7f8fc] border-[#e4e7ef]";
  const muted = dark ? "text-[#8a96b5]" : "text-[#667085]";

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!initialResume?.text || autoRunRef.current) return;
    autoRunRef.current = true;
    (async () => {
      try {
        setError("");
        setStage("processing");
        setStatus("Mapping skills from your built resume");
        const roleOverride = TARGET_ROLES.includes(initialResume.targetRole)
          ? initialResume.targetRole
          : "";
        const analysis = await analyzeResume(
          initialResume.text,
          roleOverride,
          initialResume.fileName || "built_resume.txt",
        );
        const fullResult = { ...analysis, jobMatch: null };
        setSaveError("");
        setSavedToAccount(false);
        if (onAnalysisComplete) {
          try {
            await onAnalysisComplete({
              ...fullResult,
              resumeText: initialResume.text,
              fileName: initialResume.fileName || "built_resume.txt",
            });
            setSavedToAccount(true);
          } catch (persistError) {
            setSaveError(
              persistError instanceof Error
                ? persistError.message
                : "Could not save this report to your account.",
            );
          }
        }
        setResult(fullResult);
        setStage("results");
      } catch (analysisError) {
        setError(analysisError instanceof Error ? analysisError.message : "Resume analysis failed.");
        setStage("upload");
      }
    })();
  }, [initialResume, onAnalysisComplete]);

  function selectFile(nextFile) {
    setError("");
    if (!nextFile) return;
    const extension = nextFile.name.split(".").pop()?.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      setError("Unsupported file type. Choose a PDF, DOCX, or TXT file.");
      return;
    }
    if (nextFile.size > MAX_FILE_SIZE) {
      setError("Your resume is larger than 10 MB. Please upload a smaller file.");
      return;
    }
    setFile(nextFile);
  }

  async function runAnalysis() {
    if (!file) {
      setError("Choose a resume before starting the analysis.");
      return;
    }

    try {
      setError("");
      setStage("processing");
      setStatus("Extracting resume content");
      const resumeText = await extractResumeText(file);
      if (resumeText.trim().length < 80) throw new Error("We could not find enough readable text in this resume.");

      setStatus("Identifying your target role");
      await new Promise((resolve) => window.setTimeout(resolve, 250));
      setStatus("Mapping skills and building your roadmap");
      const analysis = await analyzeResume(resumeText, targetRole, file.name);
      const jobMatch = jobDescription.trim()
        ? matchJobDescription(resumeText, jobDescription, targetRole)
        : null;
      const fullResult = { ...analysis, jobMatch };
      setSaveError("");
      setSavedToAccount(false);
      if (onAnalysisComplete) {
        try {
          await onAnalysisComplete({ ...fullResult, resumeText, fileName: file.name });
          setSavedToAccount(true);
        } catch (persistError) {
          setSaveError(
            persistError instanceof Error
              ? persistError.message
              : "Could not save this report to your account.",
          );
        }
      }
      setResult(fullResult);
      setStage("results");
    } catch (analysisError) {
      setError(analysisError instanceof Error ? analysisError.message : "Resume analysis failed. Please try again.");
      setStage("upload");
    }
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#030611]/80 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="resume-analyzer-title">
      <div className="min-h-full flex items-start justify-center p-4 sm:p-8">
        <div className={`w-full max-w-5xl rounded-2xl border shadow-2xl ${panel}`}>
          <header className={`flex items-center justify-between gap-4 px-5 sm:px-7 py-5 border-b ${dark ? "border-[#1e2a4a]" : "border-[#e4e7ef]"}`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center">
                <Icon>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M6.75 3.75h7.5L18 7.5v12.75H6.75V3.75Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 3.75V7.5H18" />
                </Icon>
              </div>
              <div>
                <div className="font-mono text-[10px] tracking-[0.18em] text-indigo-400">SKILLBRIDGE ANALYZER</div>
                <h2 id="resume-analyzer-title" className="font-display text-lg font-600">Resume to learning roadmap</h2>
              </div>
            </div>
            <button onClick={onClose} className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${dark ? "hover:bg-white/5 text-[#8a96b5]" : "hover:bg-slate-100 text-slate-500"}`} aria-label="Close resume analyzer">
              <Icon><path strokeLinecap="round" d="m6 6 12 12M18 6 6 18" /></Icon>
            </button>
          </header>

          {stage === "upload" && (
            <div className="grid lg:grid-cols-[1.15fr_.85fr]">
              <div className={`p-5 sm:p-8 lg:border-r ${dark ? "border-[#1e2a4a]" : "border-[#e4e7ef]"}`}>
                <div className="mb-7">
                  <div className="font-mono text-xs text-indigo-400 mb-2">STEP 1 OF 2</div>
                  <h3 className="font-display text-2xl sm:text-3xl font-700 mb-2">Upload your resume</h3>
                  <p className={`${muted} text-sm leading-relaxed`}>We’ll read your experience, infer the role you’re targeting, and map your current skills against its requirements.</p>
                </div>

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
                  onDragOver={(event) => event.preventDefault()}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    selectFile(event.dataTransfer.files[0]);
                  }}
                  className={`w-full min-h-60 rounded-2xl border border-dashed flex flex-col items-center justify-center px-6 text-center transition-all ${
                    dragging
                      ? "border-indigo-400 bg-indigo-500/10 scale-[1.01]"
                      : file
                        ? "border-emerald-500/50 bg-emerald-500/5"
                        : `${dark ? "border-[#354568] hover:border-indigo-500 bg-[#0a1020]" : "border-[#cdd3e1] hover:border-indigo-500 bg-[#f8f9fc]"}`
                  }`}
                >
                  <input
                    ref={inputRef}
                    type="file"
                    className="hidden"
                    accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    onChange={(event) => selectFile(event.target.files[0])}
                  />
                  <div className={`w-14 h-14 rounded-2xl mb-4 flex items-center justify-center ${file ? "bg-emerald-500/15 text-emerald-400" : "bg-indigo-500/15 text-indigo-400"}`}>
                    <Icon className="w-7 h-7">
                      {file ? (
                        <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v3.75c0 .966.784 1.75 1.75 1.75h10.5A1.75 1.75 0 0 0 19 18.25V14.5" />
                      )}
                    </Icon>
                  </div>
                  <div className="font-display font-600 mb-1">{file ? file.name : "Drop your resume here"}</div>
                  <div className={`text-sm ${muted}`}>
                    {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · Click to replace` : "or click to browse · PDF, DOCX, TXT · max 10 MB"}
                  </div>
                </button>

                {error && (
                  <div className="mt-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm" role="alert">{error}</div>
                )}
              </div>

              <aside className="p-5 sm:p-8 flex flex-col">
                <label htmlFor="target-role" className="font-display font-600 text-sm mb-2">Target role <span className={`font-normal ${muted}`}>(optional)</span></label>
                <select
                  id="target-role"
                  value={targetRole}
                  onChange={(event) => setTargetRole(event.target.value)}
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-indigo-500 ${subtle}`}
                >
                  <option value="">Infer from my resume</option>
                  {TARGET_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                </select>

                <label htmlFor="job-description" className="font-display font-600 text-sm mt-5 mb-2">
                  Job description <span className={`font-normal ${muted}`}>(optional)</span>
                </label>
                <textarea
                  id="job-description"
                  value={jobDescription}
                  onChange={(event) => setJobDescription(event.target.value.slice(0, MAX_JOB_DESCRIPTION_LENGTH))}
                  maxLength={MAX_JOB_DESCRIPTION_LENGTH}
                  rows={6}
                  placeholder="Paste the role description to compare its required skills with your resume."
                  className={`w-full resize-y rounded-xl border px-4 py-3 text-sm leading-relaxed outline-none focus:border-indigo-500 ${subtle}`}
                />
                <div className={`mt-1 text-right text-[10px] ${muted}`}>
                  {jobDescription.length.toLocaleString()} / {MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()}
                </div>

                <div className={`rounded-xl border p-4 mt-6 ${subtle}`}>
                  <div className="font-mono text-[10px] tracking-widest text-sky-400 mb-3">WHAT YOU’LL GET</div>
                  <ul className="space-y-4">
                    {[
                      ["Target role detection", "Based on your summary, projects, and experience"],
                      ["Skill gap report", "Strengths and priority skills mapped to the role"],
                      ["Personal roadmap", "Ordered phases with projects and clear outcomes"],
                      ["Job description match", "Compare listed requirements with skills found in your resume"],
                    ].map(([title, description]) => (
                      <li key={title} className="flex gap-3">
                        <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                          <Icon className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="m4 12 5 5L20 6" /></Icon>
                        </span>
                        <div>
                          <div className="text-sm font-medium">{title}</div>
                          <div className={`text-xs mt-0.5 leading-relaxed ${muted}`}>{description}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-auto pt-7">
                  <button
                    onClick={runAnalysis}
                    disabled={!file}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-3.5 rounded-xl font-display font-600 transition-colors"
                  >
                    Analyze my skills
                  </button>
                  <p className={`mt-3 text-center text-[11px] leading-relaxed ${muted}`}>
                    {import.meta.env.VITE_RESUME_ANALYZER_URL
                      ? "Resume text is sent to the configured analysis service. SkillBridge saves only the target role, match score, missing skills, and summary—not the resume text or contact details."
                      : "Analysis runs in this browser. The source file and extracted resume text are not saved."}
                  </p>
                </div>
              </aside>
            </div>
          )}

          {stage === "processing" && (
            <div className="min-h-[540px] flex flex-col items-center justify-center px-6 text-center">
              <div className="relative w-24 h-24 mb-8">
                <div className="absolute inset-0 rounded-full border border-indigo-500/30 animate-ping" />
                <div className="absolute inset-3 rounded-full border-2 border-indigo-500/20 border-t-indigo-400 animate-spin" />
                <div className="absolute inset-7 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
                  <Icon><path strokeLinecap="round" strokeLinejoin="round" d="M9.8 3.5 9 6.2a2 2 0 0 1-1.3 1.3L5 8.3l2.7.8A2 2 0 0 1 9 10.4l.8 2.7.8-2.7a2 2 0 0 1 1.3-1.3l2.7-.8-2.7-.8a2 2 0 0 1-1.3-1.3l-.8-2.7ZM17 13l-.5 1.7a1.5 1.5 0 0 1-1 1L14 16l1.5.5a1.5 1.5 0 0 1 1 1L17 19l.5-1.5a1.5 1.5 0 0 1 1-1L20 16l-1.5-.3a1.5 1.5 0 0 1-1-1L17 13Z" /></Icon>
                </div>
              </div>
              <div className="font-mono text-xs text-indigo-400 mb-3 tracking-widest">ANALYSIS IN PROGRESS</div>
              <h3 className="font-display text-3xl font-700 mb-3">{status}</h3>
              <p className={`max-w-md text-sm ${muted}`}>We’re turning your experience into a role-specific skills profile and practical learning sequence.</p>
              <div className={`w-full max-w-sm h-1 rounded-full mt-8 overflow-hidden ${dark ? "bg-[#1a2540]" : "bg-slate-200"}`}>
                <div className="h-full w-2/3 progress-bar animate-pulse" />
              </div>
            </div>
          )}

          {stage === "results" && result && (
            <div className="p-5 sm:p-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <div className="font-mono text-xs text-emerald-400 tracking-widest">ANALYSIS COMPLETE</div>
                    {savedToAccount && (
                      <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                        ✓ Saved to your dashboard
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl font-700">Your path to {result.targetRole}</h3>
                  <p className={`mt-3 max-w-2xl text-sm leading-relaxed ${muted}`}>{result.summary}</p>
                </div>
                <div className={`rounded-2xl border p-4 min-w-40 ${subtle}`}>
                  <div className={`font-mono text-[10px] tracking-widest ${muted}`}>ROLE MATCH</div>
                  <div className="font-display text-4xl font-700 text-indigo-400 mt-1">{result.matchScore}%</div>
                </div>
              </div>

              {saveError && (
                <div className="mb-6 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-sm text-amber-300" role="alert">
                  {saveError}
                </div>
              )}

              {result.analysisSource === "local" && (
                <div className="mb-6 px-4 py-3 rounded-xl border border-sky-500/25 bg-sky-500/8 text-sm text-sky-300">
                  Prototype analysis is running privately in your browser. Connect the secured LLM backend for richer contextual recommendations.
                </div>
              )}

              {result.jobMatch && (
                <section className={`rounded-2xl border p-5 sm:p-6 mb-8 ${subtle}`} aria-labelledby="job-match-title">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                    <div>
                      <div className="font-mono text-[10px] tracking-widest text-sky-400 mb-2">JOB DESCRIPTION MATCH</div>
                      <h4 id="job-match-title" className="font-display text-xl font-600">
                        Job requirements
                      </h4>
                      <p className={`mt-2 text-sm leading-relaxed ${muted}`}>
                        Skills are detected from a broader skills catalog, then matched by keyword against your resume. A match means a recognized term appeared in the resume; it does not verify proficiency.
                      </p>
                    </div>
                    {result.jobMatch.matchScore !== null && (
                      <div className={`rounded-xl border px-5 py-3 min-w-32 ${dark ? "border-[#2a3858] bg-[#0f1628]" : "border-slate-200 bg-white"}`}>
                        <div className={`font-mono text-[10px] tracking-widest ${muted}`}>SKILL COVERAGE</div>
                        <div className="font-display text-3xl font-700 text-indigo-400 mt-1">{result.jobMatch.matchScore}%</div>
                        <div className={`text-xs ${muted}`}>{result.jobMatch.matchedCount} of {result.jobMatch.requirements.length} listed skills</div>
                      </div>
                    )}
                  </div>

                  {result.jobMatch.requirements.length ? (
                    <ul className="mt-5 grid md:grid-cols-2 gap-3">
                      {result.jobMatch.requirements.map((skill) => (
                        <li
                          key={skill.name}
                          className={`rounded-xl border p-4 ${skill.matched
                            ? "border-emerald-500/25 bg-emerald-500/5"
                            : "border-amber-500/25 bg-amber-500/5"}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-medium">{skill.name}</span>
                            <span className={`font-mono text-[9px] uppercase px-2 py-0.5 rounded border ${
                              skill.matched
                                ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                                : "text-amber-400 border-amber-500/30 bg-amber-500/10"
                            }`}>
                              {skill.matched ? "Found" : "Gap"} · {skill.priority} priority
                            </span>
                          </div>
                          <p className={`mt-2 text-xs leading-relaxed ${muted}`}>{skill.explanation}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`mt-5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-sm ${muted}`}>
                      No recognized skills were found in this job description. Try including the role’s tools, technologies, or other specific skills.
                    </p>
                  )}
                </section>
              )}

              <div className="grid lg:grid-cols-2 gap-5 mb-8">
                <section className={`rounded-2xl border p-5 ${subtle}`}>
                  <div className="font-mono text-[10px] tracking-widest text-emerald-400 mb-4">SKILLS DETECTED</div>
                  <div className="flex flex-wrap gap-2">
                    {result.detectedSkills?.length ? result.detectedSkills.map((skill) => (
                      <span key={skill} className="px-3 py-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 text-xs">{skill}</span>
                    )) : <span className={`text-sm ${muted}`}>No recognized skills were found in the resume.</span>}
                  </div>
                </section>
                <section className={`rounded-2xl border p-5 ${subtle}`}>
                  <div className="font-mono text-[10px] tracking-widest text-amber-400 mb-4">RECOMMENDED NEXT SKILLS</div>
                  <div className="space-y-2">
                    {result.gaps.slice(0, 5).map((skill, index) => (
                      <div key={skill.name} className="flex items-center justify-between gap-3">
                        <span className="text-sm">{index + 1}. {skill.name}</span>
                        <span className={`font-mono text-[9px] uppercase px-2 py-0.5 rounded border ${skill.priority === "high" ? "text-red-400 border-red-500/30 bg-red-500/10" : "text-amber-400 border-amber-500/30 bg-amber-500/10"}`}>{skill.priority}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <section>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="font-mono text-[10px] tracking-widest text-indigo-400">PERSONALIZED ROADMAP</div>
                    <h4 className="font-display text-xl font-600 mt-1">Your next 6–8 weeks</h4>
                  </div>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {result.roadmap.map((phase) => (
                    <article key={phase.phase} className={`rounded-xl border p-5 ${subtle}`}>
                      <div className="flex items-center justify-between mb-4">
                        <span className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-400 font-mono text-xs flex items-center justify-center">0{phase.phase}</span>
                        <span className={`font-mono text-[10px] ${muted}`}>{phase.duration}</span>
                      </div>
                      <h5 className="font-display font-600 mb-2">{phase.title}</h5>
                      <div className="text-xs text-sky-400 mb-3">{phase.skills.join(" · ")}</div>
                      <ul className={`text-xs leading-relaxed space-y-2 ${muted}`}>
                        {phase.actions.map((action) => <li key={action}>— {action}</li>)}
                      </ul>
                    </article>
                  ))}
                </div>
              </section>

              <div className={`mt-8 pt-6 border-t flex flex-wrap justify-between gap-3 ${dark ? "border-[#1e2a4a]" : "border-[#e4e7ef]"}`}>
                <button onClick={() => { setStage("upload"); setResult(null); setFile(null); setSavedToAccount(false); setSaveError(""); }} className={`px-5 py-2.5 rounded-lg border text-sm transition-colors ${dark ? "border-[#2a3858] hover:bg-white/5" : "border-[#d7dce8] hover:bg-slate-50"}`}>Analyze another resume</button>
                <button onClick={onClose} className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors">
                  {onAnalysisComplete ? "View on Dashboard" : "Finish"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
