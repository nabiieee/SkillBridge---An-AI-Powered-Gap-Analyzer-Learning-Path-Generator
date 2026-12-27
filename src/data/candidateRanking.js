function percent(value) {
  const score = Number(value);
  return Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0;
}

function latestFirst(left, right) {
  return new Date(right.created_at || 0).getTime() - new Date(left.created_at || 0).getTime();
}

function latestResumeReport(reports, userId, jobTitle) {
  const candidateReports = reports
    .filter((report) => report.user_id === userId)
    .sort(latestFirst);
  const normalizedTitle = String(jobTitle || "").trim().toLowerCase();
  return (
    candidateReports.find((report) => {
      const targetRole = String(report.target_role || "").trim().toLowerCase();
      return targetRole && normalizedTitle && (targetRole.includes(normalizedTitle) || normalizedTitle.includes(targetRole));
    }) || candidateReports[0]
  );
}

function getRoadmapProgress(roadmapState) {
  const roadmap = Array.isArray(roadmapState?.roadmap) ? roadmapState.roadmap : [];
  const completedSteps = Array.isArray(roadmapState?.completedSteps)
    ? roadmapState.completedSteps
    : [];
  const totalSteps = roadmap.length || completedSteps.length;
  if (totalSteps === 0) return 0;
  return percent(
    (completedSteps.slice(0, totalSteps).filter(Boolean).length / totalSteps) * 100,
  );
}

function getInterviewScore(interviewPrep) {
  if (
    interviewPrep?.readiness_percent !== undefined &&
    interviewPrep?.readiness_percent !== null &&
    interviewPrep?.readiness_percent !== ""
  ) {
    return percent(interviewPrep.readiness_percent);
  }
  const totalQuestions = Number(interviewPrep?.total_questions);
  if (!Number.isFinite(totalQuestions) || totalQuestions <= 0) return 0;
  return percent((Number(interviewPrep?.last_score) / totalQuestions) * 100);
}

function isPlaceholderName(name) {
  return ["", "guest", "learner", "user"].includes(String(name || "").trim().toLowerCase());
}

export function calculateCandidateRankings({
  applications,
  users,
  jobs,
  reports,
  jobId = "all",
}) {
  const usersById = new Map(users.map((user) => [user.id, user]));
  const jobsById = new Map(jobs.map((job) => [job.id, job]));

  return applications
    .filter((application) => jobId === "all" || application.jobId === jobId)
    .map((application) => {
      const user = usersById.get(application.userId);
      const job = jobsById.get(application.jobId);
      const jobTitle = job?.title || application.jobTitle || "Removed Job";
      const candidateSkills = Array.isArray(user?.skills) ? user.skills : [];
      const requiredSkills = Array.from(
        new Map(
          (job?.requiredSkills || [])
            .map((skill) => String(skill || "").trim())
            .filter(Boolean)
            .map((skill) => [skill.toLowerCase(), skill]),
        ).values(),
      );
      const candidateSkillSet = new Set(candidateSkills.map((skill) => String(skill).trim().toLowerCase()));
      const matchedSkills = requiredSkills.filter((skill) => candidateSkillSet.has(skill.toLowerCase()));
      const skillsMatchedPercent = requiredSkills.length
        ? (matchedSkills.length / requiredSkills.length) * 100
        : 0;
      const report = latestResumeReport(reports, application.userId, jobTitle);
      const resumeMatch = percent(report?.match_percent);
      const roadmapProgress = getRoadmapProgress(user?.roadmapState);
      const interviewScore = getInterviewScore(user?.interviewPrep);
      const scoreBreakdown = {
        resume: resumeMatch * 0.5,
        skills: skillsMatchedPercent * 0.3,
        roadmap: roadmapProgress * 0.1,
        interview: interviewScore * 0.1,
      };
      const aiScore = Math.round(
        (scoreBreakdown.resume + scoreBreakdown.skills + scoreBreakdown.roadmap + scoreBreakdown.interview) * 10,
      ) / 10;
      const storedName = String(application.userName || "").trim();

      return {
        applicationId: application.id,
        userId: application.userId,
        userName: !isPlaceholderName(storedName) ? storedName : user?.fullName || "Applicant",
        userEmail: application.userEmail || user?.email || "",
        jobId: application.jobId,
        jobTitle,
        status: application.status || "Pending",
        appliedAt: application.appliedAt || "",
        skills: candidateSkills,
        matchedSkills,
        requiredSkillCount: requiredSkills.length,
        resumeMatch,
        skillsMatchedPercent: percent(skillsMatchedPercent),
        roadmapProgress: percent(roadmapProgress),
        interviewScore: percent(interviewScore),
        scoreBreakdown,
        aiScore: percent(aiScore),
      };
    })
    .sort(
      (left, right) =>
        right.aiScore - left.aiScore ||
        new Date(right.appliedAt || 0).getTime() - new Date(left.appliedAt || 0).getTime() ||
        left.userName.localeCompare(right.userName),
    )
    .map((candidate, index) => ({ ...candidate, rank: index + 1 }));
}
