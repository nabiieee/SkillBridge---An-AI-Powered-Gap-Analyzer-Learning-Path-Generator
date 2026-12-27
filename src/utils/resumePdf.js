// Pure-JS, zero-dependency PDF 1.4 generator + plain text formatter for SkillBridge Resume Builder.

function sanitizePdfText(value) {
  return String(value || "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfString(text) {
  return sanitizePdfText(text)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text, maxChars) {
  const clean = sanitizePdfText(text);
  if (!clean) return [];
  const words = clean.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function formatResumeAsText(resume) {
  const parts = [];
  if (resume.name) parts.push(resume.name);
  if (resume.targetRole) parts.push(`Target Role: ${resume.targetRole}`);
  const contact = [resume.email, resume.phone, resume.location].filter(Boolean).join(" | ");
  if (contact) parts.push(contact);

  if (resume.summary?.trim()) {
    parts.push("\nSummary:");
    parts.push(resume.summary.trim());
  }

  if (Array.isArray(resume.skills) && resume.skills.length > 0) {
    parts.push("\nSkills:");
    parts.push(resume.skills.join(", "));
  }

  if (Array.isArray(resume.experience) && resume.experience.length > 0) {
    parts.push("\nExperience:");
    resume.experience.forEach((exp) => {
      if (!exp.role && !exp.company && !exp.highlights) return;
      const heading = [exp.role, exp.company].filter(Boolean).join(" at ");
      parts.push(`- ${heading}${exp.duration ? ` (${exp.duration})` : ""}`);
      if (exp.highlights?.trim()) parts.push(`  ${exp.highlights.trim()}`);
    });
  }

  if (Array.isArray(resume.projects) && resume.projects.length > 0) {
    parts.push("\nProjects:");
    resume.projects.forEach((proj) => {
      if (!proj.title && !proj.description) return;
      parts.push(`- ${proj.title || "Project"}${proj.techStack ? ` [${proj.techStack}]` : ""}`);
      if (proj.description?.trim()) parts.push(`  ${proj.description.trim()}`);
    });
  }

  if (Array.isArray(resume.education) && resume.education.length > 0) {
    parts.push("\nEducation:");
    resume.education.forEach((edu) => {
      if (!edu.degree && !edu.institution) return;
      const line = [edu.degree, edu.institution, edu.year, edu.score].filter(Boolean).join(" - ");
      parts.push(`- ${line}`);
    });
  }

  return parts.join("\n");
}

function buildPdfBytes(resume) {
  const pageWidth = 595.28; // A4 pt
  const pageHeight = 841.89;
  const marginX = 46;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = 50;

  const pages = [[]];
  let pageIndex = 0;
  let y = pageHeight - 54;

  const pushCmd = (cmd) => pages[pageIndex].push(cmd);

  const ensureSpace = (needed) => {
    if (y - needed < bottomLimit) {
      pages.push([]);
      pageIndex += 1;
      y = pageHeight - 54;
    }
  };

  const addText = (text, { font = "F1", size = 10, color = "0.15 0.18 0.25", x = marginX, lineHeight = 14, indent = 0 } = {}) => {
    const avgCharWidth = size * (font === "F2" ? 0.54 : 0.49);
    const maxChars = Math.max(20, Math.floor((contentWidth - indent) / avgCharWidth));
    const lines = wrapText(text, maxChars);
    lines.forEach((line) => {
      ensureSpace(lineHeight);
      pushCmd(`BT /${font} ${size} Tf ${color} rg ${x + indent} ${y.toFixed(2)} Td (${escapePdfString(line)}) Tj ET`);
      y -= lineHeight;
    });
  };

  const addSectionHeading = (title) => {
    y -= 8;
    ensureSpace(28);
    pushCmd(`BT /F2 10.5 Tf 0.26 0.28 0.78 rg ${marginX} ${y.toFixed(2)} Td (${escapePdfString(title.toUpperCase())}) Tj ET`);
    y -= 5;
    pushCmd(`0.82 0.85 0.92 RG 0.8 w ${marginX} ${y.toFixed(2)} m ${(pageWidth - marginX).toFixed(2)} ${y.toFixed(2)} l S`);
    y -= 13;
  };

  // Header
  addText(resume.name || "Your Name", { font: "F2", size: 22, color: "0.07 0.09 0.15", lineHeight: 26 });
  if (resume.targetRole) {
    addText(resume.targetRole, { font: "F2", size: 11.5, color: "0.31 0.27 0.9", lineHeight: 16 });
  }
  const contact = [resume.email, resume.phone, resume.location].filter(Boolean).join("  |  ");
  if (contact) {
    addText(contact, { font: "F1", size: 9.5, color: "0.35 0.4 0.48", lineHeight: 14 });
  }
  y -= 4;
  pushCmd(`0.31 0.27 0.9 RG 1.4 w ${marginX} ${y.toFixed(2)} m ${(pageWidth - marginX).toFixed(2)} ${y.toFixed(2)} l S`);
  y -= 10;

  if (resume.summary?.trim()) {
    addSectionHeading("Professional Summary");
    addText(resume.summary.trim(), { size: 9.8, lineHeight: 14 });
  }

  if (Array.isArray(resume.skills) && resume.skills.length > 0) {
    addSectionHeading("Skills");
    addText(resume.skills.join("  •  "), { size: 9.8, color: "0.1 0.14 0.22", lineHeight: 14 });
  }

  const experience = (resume.experience || []).filter((e) => e.role || e.company || e.highlights);
  if (experience.length > 0) {
    addSectionHeading("Experience");
    experience.forEach((exp) => {
      ensureSpace(32);
      const titleLine = [exp.role, exp.company].filter(Boolean).join(" — ");
      addText(titleLine || "Role", { font: "F2", size: 10.5, color: "0.08 0.1 0.18", lineHeight: 14 });
      if (exp.duration) {
        addText(exp.duration, { size: 9, color: "0.38 0.43 0.52", lineHeight: 12 });
      }
      if (exp.highlights?.trim()) {
        exp.highlights
          .split(/\n+/)
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach((bullet) => {
            addText(`- ${bullet.replace(/^[-•*]\s*/, "")}`, { size: 9.6, lineHeight: 13.5, indent: 8 });
          });
      }
      y -= 5;
    });
  }

  const projects = (resume.projects || []).filter((p) => p.title || p.description);
  if (projects.length > 0) {
    addSectionHeading("Projects");
    projects.forEach((proj) => {
      ensureSpace(30);
      addText(proj.title || "Project", { font: "F2", size: 10.5, color: "0.08 0.1 0.18", lineHeight: 14 });
      if (proj.techStack) {
        addText(`Tech Stack: ${proj.techStack}`, { size: 9, color: "0.31 0.27 0.9", lineHeight: 12 });
      }
      if (proj.description?.trim()) {
        addText(proj.description.trim(), { size: 9.6, lineHeight: 13.5, indent: 8 });
      }
      y -= 5;
    });
  }

  const education = (resume.education || []).filter((e) => e.degree || e.institution);
  if (education.length > 0) {
    addSectionHeading("Education");
    education.forEach((edu) => {
      ensureSpace(24);
      const line = [edu.degree, edu.institution].filter(Boolean).join(" — ");
      addText(line || "Education", { font: "F2", size: 10.2, color: "0.08 0.1 0.18", lineHeight: 14 });
      const meta = [edu.year, edu.score].filter(Boolean).join("  |  ");
      if (meta) {
        addText(meta, { size: 9.2, color: "0.38 0.43 0.52", lineHeight: 13 });
      }
      y -= 3;
    });
  }

  // Assemble PDF objects
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  const fontRegularId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const fontBoldId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  const pageIds = [];
  const pagesNodeIdPlaceholder = objects.length + 1;
  addObj(""); // placeholder for /Pages

  pages.forEach((commands) => {
    const stream = commands.join("\n");
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pId = addObj(
      `<< /Type /Page /Parent ${pagesNodeIdPlaceholder} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pId);
  });

  objects[pagesNodeIdPlaceholder - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesNodeIdPlaceholder} 0 R >>`);

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((body, idx) => {
    offsets.push(pdf.length);
    pdf += `${idx + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

export function downloadResumePdf(resume) {
  const blob = buildPdfBytes(resume);
  const safeName = String(resume.name || "SkillBridge")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "") || "SkillBridge";
  const fileName = `${safeName}_Resume.pdf`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}
