import { useEffect, useState } from "react";
import { TARGET_ROLES } from "../resumeAnalysis.js";
import { downloadResumePdf, formatResumeAsText } from "../utils/resumePdf.js";

function buildInitialDraft(user, savedResume, skillReport) {
  if (savedResume && typeof savedResume === "object") {
    return {
      name: savedResume.name || user?.fullName || "",
      email: savedResume.email || user?.email || "",
      phone: savedResume.phone || user?.phone || "",
      location: savedResume.location || "",
      targetRole: savedResume.targetRole || skillReport?.target_role || TARGET_ROLES[0],
      summary: savedResume.summary || "",
      skills: Array.isArray(savedResume.skills) ? savedResume.skills : [...(user?.skills || [])],
      experience: Array.isArray(savedResume.experience) ? savedResume.experience : [],
      education: Array.isArray(savedResume.education) ? savedResume.education : [],
      projects: Array.isArray(savedResume.projects) ? savedResume.projects : [],
    };
  }

  const defaultRole = skillReport?.target_role || TARGET_ROLES[0];
  const initialSkills = Array.isArray(user?.skills) ? [...user.skills] : [];
  return {
    name: user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    location: "",
    targetRole: defaultRole,
    summary: `Results-driven ${defaultRole} with hands-on experience in ${initialSkills.slice(0, 4).join(", ") || "modern software development"}. Focused on shipping reliable, user-centered solutions.`,
    skills: initialSkills,
    experience: [
      {
        id: "exp-1",
        role: "",
        company: "",
        duration: "",
        highlights: "",
      },
    ],
    education: [
      {
        id: "edu-1",
        degree: "",
        institution: "",
        year: "",
        score: "",
      },
    ],
    projects: [
      {
        id: "proj-1",
        title: "",
        techStack: initialSkills.slice(0, 3).join(", "),
        description: "",
      },
    ],
  };
}

export default function ResumeBuilderModal({
  dark,
  user,
  savedResume,
  skillReport,
  onSaveResume,
  onReAnalyze,
  onClose,
}) {
  const [draft, setDraft] = useState(() => buildInitialDraft(user, savedResume, skillReport));
  const [skillInput, setSkillInput] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const panel = dark ? "bg-[#0f1628] border-[#243254] text-[#e8eaf2]" : "bg-white border-slate-200 text-slate-900";
  const subtle = dark ? "bg-[#0a1020] border-[#1e2a4a]" : "bg-slate-50 border-slate-200";
  const inputCls = dark
    ? "bg-[#0f1628] border-[#243254] text-[#e8eaf2] placeholder-[#4a5878] focus:border-indigo-500"
    : "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-indigo-500";
  const muted = dark ? "text-[#8a96b5]" : "text-slate-500";

  function updateField(key, value) {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      onSaveResume(next);
      return next;
    });
  }

  function handleAddSkill(event) {
    if (event) event.preventDefault();
    const clean = skillInput.trim();
    if (!clean) return;
    if (draft.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkillInput("");
      return;
    }
    updateField("skills", [...draft.skills, clean]);
    setSkillInput("");
  }

  function handleRemoveSkill(skillToRemove) {
    updateField(
      "skills",
      draft.skills.filter((s) => s !== skillToRemove),
    );
  }

  function updateListItem(listKey, index, field, value) {
    const nextList = draft[listKey].map((item, i) =>
      i === index ? { ...item, [field]: value } : item,
    );
    updateField(listKey, nextList);
  }

  function addListItem(listKey, emptyItem) {
    updateField(listKey, [...draft[listKey], { ...emptyItem, id: `${listKey}-${Date.now()}` }]);
  }

  function removeListItem(listKey, index) {
    updateField(
      listKey,
      draft[listKey].filter((_, i) => i !== index),
    );
  }

  function handleSaveClick() {
    onSaveResume(draft);
    setFeedback("Resume saved to your account.");
    window.setTimeout(() => setFeedback(""), 3000);
  }

  function handleDownloadPdf() {
    onSaveResume(draft);
    const fileName = downloadResumePdf(draft);
    setFeedback(`Downloaded ${fileName}`);
    window.setTimeout(() => setFeedback(""), 3500);
  }

  function handleUseForAnalysis() {
    onSaveResume(draft);
    const resumeText = formatResumeAsText(draft);
    if (resumeText.trim().length < 40) {
      setFeedback("Add more details (skills, experience, or projects) before analyzing.");
      return;
    }
    const safeFileName = `${(draft.name || "my").replace(/\s+/g, "_")}_built_resume.txt`;
    onReAnalyze({
      text: resumeText,
      targetRole: draft.targetRole || "",
      fileName: safeFileName,
    });
  }

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-[#030611]/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-builder-title"
    >
      <div className="min-h-full flex items-start justify-center p-3 sm:p-6">
        <div className={`w-full max-w-[1380px] rounded-2xl border shadow-2xl overflow-hidden ${panel}`}>
          {/* Top Header */}
          <header className={`flex flex-wrap items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b ${dark ? "border-[#1e2a4a]" : "border-slate-200"}`}>
            <div>
              <div className="font-mono text-[10px] tracking-[0.18em] text-indigo-400">
                SKILLBRIDGE RESUME BUILDER
              </div>
              <h2 id="resume-builder-title" className="font-display text-lg sm:text-xl font-700">
                Build &amp; Preview Your Resume
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSaveClick}
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  dark ? "border-[#2a3858] hover:bg-white/5 text-[#c9d1e8]" : "border-slate-300 hover:bg-slate-100 text-slate-700"
                }`}
              >
                Save Resume
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-display font-600 transition-colors cursor-pointer"
              >
                Download as PDF
              </button>
              <button
                type="button"
                onClick={handleUseForAnalysis}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-display font-600 transition-colors cursor-pointer glow-primary"
              >
                Use This Resume to Re-Analyze
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close resume builder"
                className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  dark ? "border-[#2a3858] hover:bg-white/5 text-[#8a96b5]" : "border-slate-300 hover:bg-slate-100 text-slate-500"
                }`}
              >
                ✕
              </button>
            </div>
          </header>

          {feedback && (
            <div role="status" className="mx-5 sm:mx-7 mt-4 px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium">
              {feedback}
            </div>
          )}

          {/* Split Body: Editor Left, Live White Preview Right */}
          <div className="grid lg:grid-cols-[1.05fr_.95fr]">
            {/* Editor Form */}
            <div className={`p-5 sm:p-6 space-y-6 lg:max-h-[78vh] lg:overflow-y-auto lg:border-r ${dark ? "border-[#1e2a4a]" : "border-slate-200"}`}>
              {/* Basics */}
              <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${subtle}`}>
                <div className="font-mono text-[10px] tracking-widest text-indigo-400">
                  PERSONAL DETAILS
                </div>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label htmlFor="rb-name" className={`block text-xs font-medium mb-1 ${muted}`}>Full Name</label>
                    <input
                      id="rb-name"
                      type="text"
                      value={draft.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label htmlFor="rb-role" className={`block text-xs font-medium mb-1 ${muted}`}>Target Role</label>
                    <input
                      id="rb-role"
                      type="text"
                      list="rb-role-suggestions"
                      value={draft.targetRole}
                      onChange={(e) => updateField("targetRole", e.target.value)}
                      className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${inputCls}`}
                    />
                    <datalist id="rb-role-suggestions">
                      {TARGET_ROLES.map((role) => (
                        <option key={role} value={role} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label htmlFor="rb-email" className={`block text-xs font-medium mb-1 ${muted}`}>Email</label>
                    <input
                      id="rb-email"
                      type="email"
                      value={draft.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label htmlFor="rb-phone" className={`block text-xs font-medium mb-1 ${muted}`}>Phone</label>
                    <input
                      id="rb-phone"
                      type="tel"
                      value={draft.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${inputCls}`}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="rb-location" className={`block text-xs font-medium mb-1 ${muted}`}>Location (optional)</label>
                  <input
                    id="rb-location"
                    type="text"
                    placeholder="e.g. Bengaluru, India"
                    value={draft.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${inputCls}`}
                  />
                </div>
                <div>
                  <label htmlFor="rb-summary" className={`block text-xs font-medium mb-1 ${muted}`}>Professional Summary</label>
                  <textarea
                    id="rb-summary"
                    rows={3}
                    value={draft.summary}
                    onChange={(e) => updateField("summary", e.target.value)}
                    placeholder="Brief overview of your strengths and career focus..."
                    className={`w-full rounded-lg border px-3 py-2 text-sm outline-none resize-y ${inputCls}`}
                  />
                </div>
              </div>

              {/* Skills */}
              <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${subtle}`}>
                <div className="font-mono text-[10px] tracking-widest text-sky-400">
                  SKILLS ({draft.skills.length})
                </div>
                <form onSubmit={handleAddSkill} className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    placeholder="Add a skill (e.g. REST APIs, Docker)"
                    aria-label="Add a skill"
                    className={`flex-1 rounded-lg border px-3 py-2 text-sm outline-none ${inputCls}`}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-display font-600 cursor-pointer"
                  >
                    + Add
                  </button>
                </form>
                <div className="flex flex-wrap gap-2">
                  {draft.skills.map((skill) => (
                    <span
                      key={skill}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${
                        dark
                          ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
                          : "border-indigo-200 bg-indigo-50 text-indigo-700"
                      }`}
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Experience */}
              <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${subtle}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-widest text-emerald-400">
                    EXPERIENCE
                  </span>
                  <button
                    type="button"
                    onClick={() => addListItem("experience", { role: "", company: "", duration: "", highlights: "" })}
                    className="text-xs font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    + Add Experience
                  </button>
                </div>
                {draft.experience.map((exp, idx) => (
                  <div key={exp.id || idx} className={`rounded-xl border p-3.5 space-y-2.5 ${dark ? "border-[#1e2a4a] bg-[#0f1628]" : "border-slate-200 bg-white"}`}>
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-[10px] ${muted}`}>ENTRY {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeListItem("experience", idx)}
                        className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Role / Title"
                        value={exp.role}
                        onChange={(e) => updateListItem("experience", idx, "role", e.target.value)}
                        className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                      />
                      <input
                        type="text"
                        placeholder="Company"
                        value={exp.company}
                        onChange={(e) => updateListItem("experience", idx, "company", e.target.value)}
                        className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Duration (e.g. Jun 2024 – Present)"
                      value={exp.duration}
                      onChange={(e) => updateListItem("experience", idx, "duration", e.target.value)}
                      className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                    />
                    <textarea
                      rows={2}
                      placeholder="Key achievements & responsibilities (one per line)"
                      value={exp.highlights}
                      onChange={(e) => updateListItem("experience", idx, "highlights", e.target.value)}
                      className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none resize-y ${inputCls}`}
                    />
                  </div>
                ))}
              </div>

              {/* Projects */}
              <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${subtle}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-widest text-amber-400">
                    PROJECTS
                  </span>
                  <button
                    type="button"
                    onClick={() => addListItem("projects", { title: "", techStack: "", description: "" })}
                    className="text-xs font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    + Add Project
                  </button>
                </div>
                {draft.projects.map((proj, idx) => (
                  <div key={proj.id || idx} className={`rounded-xl border p-3.5 space-y-2.5 ${dark ? "border-[#1e2a4a] bg-[#0f1628]" : "border-slate-200 bg-white"}`}>
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-[10px] ${muted}`}>PROJECT {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeListItem("projects", idx)}
                        className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Project Title"
                        value={proj.title}
                        onChange={(e) => updateListItem("projects", idx, "title", e.target.value)}
                        className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                      />
                      <input
                        type="text"
                        placeholder="Tech Stack (e.g. React, Node.js)"
                        value={proj.techStack}
                        onChange={(e) => updateListItem("projects", idx, "techStack", e.target.value)}
                        className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="What you built and the measurable result..."
                      value={proj.description}
                      onChange={(e) => updateListItem("projects", idx, "description", e.target.value)}
                      className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none resize-y ${inputCls}`}
                    />
                  </div>
                ))}
              </div>

              {/* Education */}
              <div className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${subtle}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-widest text-indigo-400">
                    EDUCATION
                  </span>
                  <button
                    type="button"
                    onClick={() => addListItem("education", { degree: "", institution: "", year: "", score: "" })}
                    className="text-xs font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    + Add Education
                  </button>
                </div>
                {draft.education.map((edu, idx) => (
                  <div key={edu.id || idx} className={`rounded-xl border p-3.5 space-y-2.5 ${dark ? "border-[#1e2a4a] bg-[#0f1628]" : "border-slate-200 bg-white"}`}>
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-[10px] ${muted}`}>EDUCATION {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeListItem("education", idx)}
                        className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Degree (e.g. B.E. Computer Science)"
                        value={edu.degree}
                        onChange={(e) => updateListItem("education", idx, "degree", e.target.value)}
                        className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                      />
                      <input
                        type="text"
                        placeholder="Institution / University"
                        value={edu.institution}
                        onChange={(e) => updateListItem("education", idx, "institution", e.target.value)}
                        className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                      />
                      <input
                        type="text"
                        placeholder="Year (e.g. 2022 – 2026)"
                        value={edu.year}
                        onChange={(e) => updateListItem("education", idx, "year", e.target.value)}
                        className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                      />
                      <input
                        type="text"
                        placeholder="CGPA / Percentage"
                        value={edu.score}
                        onChange={(e) => updateListItem("education", idx, "score", e.target.value)}
                        className={`w-full rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live White Resume Preview */}
            <div className={`p-5 sm:p-6 lg:max-h-[78vh] lg:overflow-y-auto ${dark ? "bg-[#080c18]" : "bg-slate-100"}`}>
              <div className="flex items-center justify-between mb-3">
                <span className={`font-mono text-[10px] tracking-widest ${muted}`}>
                  LIVE PREVIEW (PRINT TEMPLATE)
                </span>
                <span className={`font-mono text-[10px] ${muted}`}>A4 White Layout</span>
              </div>

              <article
                className="bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 p-6 sm:p-8 space-y-5 min-h-[600px]"
                aria-label="Live resume preview"
              >
                <div className="border-b-2 border-indigo-600 pb-4">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                    {draft.name || "Your Full Name"}
                  </h1>
                  {draft.targetRole && (
                    <p className="text-sm font-semibold text-indigo-600 mt-1">
                      {draft.targetRole}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 mt-2">
                    {draft.email && <span>{draft.email}</span>}
                    {draft.phone && <span>• {draft.phone}</span>}
                    {draft.location && <span>• {draft.location}</span>}
                  </div>
                </div>

                {draft.summary?.trim() && (
                  <section>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 border-b border-slate-200 pb-1 mb-2">
                      Professional Summary
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                      {draft.summary}
                    </p>
                  </section>
                )}

                {draft.skills.length > 0 && (
                  <section>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 border-b border-slate-200 pb-1 mb-2">
                      Skills
                    </h2>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.skills.map((skill) => (
                        <span
                          key={skill}
                          className="text-[11px] px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800 font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                {draft.experience.some((e) => e.role || e.company || e.highlights) && (
                  <section>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 border-b border-slate-200 pb-1 mb-2.5">
                      Experience
                    </h2>
                    <div className="space-y-3">
                      {draft.experience.map((exp, idx) => {
                        if (!exp.role && !exp.company && !exp.highlights) return null;
                        return (
                          <div key={exp.id || idx}>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div className="text-xs font-bold text-slate-900">
                                {exp.role || "Role"}
                                {exp.company ? ` — ${exp.company}` : ""}
                              </div>
                              {exp.duration && (
                                <span className="text-[11px] text-slate-500">{exp.duration}</span>
                              )}
                            </div>
                            {exp.highlights?.trim() && (
                              <ul className="list-disc list-inside text-xs text-slate-700 mt-1 space-y-0.5">
                                {exp.highlights
                                  .split(/\n+/)
                                  .map((l) => l.trim())
                                  .filter(Boolean)
                                  .map((line, lineIdx) => (
                                    <li key={lineIdx}>{line.replace(/^[-•*]\s*/, "")}</li>
                                  ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {draft.projects.some((p) => p.title || p.description) && (
                  <section>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 border-b border-slate-200 pb-1 mb-2.5">
                      Projects
                    </h2>
                    <div className="space-y-3">
                      {draft.projects.map((proj, idx) => {
                        if (!proj.title && !proj.description) return null;
                        return (
                          <div key={proj.id || idx}>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div className="text-xs font-bold text-slate-900">
                                {proj.title || "Project Title"}
                              </div>
                              {proj.techStack && (
                                <span className="text-[10px] font-medium text-indigo-600">
                                  {proj.techStack}
                                </span>
                              )}
                            </div>
                            {proj.description?.trim() && (
                              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                                {proj.description}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {draft.education.some((e) => e.degree || e.institution) && (
                  <section>
                    <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 border-b border-slate-200 pb-1 mb-2.5">
                      Education
                    </h2>
                    <div className="space-y-2">
                      {draft.education.map((edu, idx) => {
                        if (!edu.degree && !edu.institution) return null;
                        return (
                          <div key={edu.id || idx} className="flex flex-wrap items-baseline justify-between gap-2">
                            <div>
                              <div className="text-xs font-bold text-slate-900">
                                {edu.degree || "Degree"}
                              </div>
                              <div className="text-[11px] text-slate-600">{edu.institution}</div>
                            </div>
                            <div className="text-[11px] text-slate-500 text-right">
                              {[edu.year, edu.score].filter(Boolean).join(" · ")}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </article>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
