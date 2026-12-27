import { useEffect, useState } from "react"
import { Link, useRouter } from "../router.jsx"
import {
  applyToJob,
  addLocalActivity,
  clearSession,
  completeDailyChallenge,
  getJobs,
  getLatestUserSkillReport,
  getLocalInterviews,
  getLocalDateKey,
  getMatchingJobsForUser,
  getSession,
  getUserApplications,
  getUserById,
  getUserDailyStreak,
  getUserInterviewPrep,
  getUserRoadmapState,
  getUserResume,
  getUserSavedJobIds,
  normalizeSkill,
  saveUserInterviewPrep,
  saveUserResume,
  subscribeStore,
  saveUserSkillReport,
  saveUserRoadmapState,
  toggleSaveJob,
} from "../data/store.js"
import {
  createSupabaseApplication,
  createSupabaseActivity,
  fetchUserDashboardData,
  saveSupabaseResumeAnalysis,
  saveSupabaseUserData,
  subscribeUserInterviews,
  supabaseConfigured,
} from "../data/cloudStore.js"
import {
  APPLICATION_STATUS_BADGES,
  JOB_TYPE_BADGES,
  PortalLayout,
  formatDisplayDate,
  getThemeTokens,
  isDeadlineExpired,
} from "../components/PortalLayout.jsx"
import NativeDialog from "../components/NativeDialog.jsx"
import ResumeAnalyzer from "../ResumeAnalyzer.jsx"
import {
  RoadmapSection,
  SkillReportCard,
} from "../components/SkillReportSection.jsx"
import InterviewPrepSection from "../components/InterviewPrepSection.jsx"
import ResumeBuilderModal from "../components/ResumeBuilderModal.jsx"
import DailyChallengeCard from "../components/DailyChallengeCard.jsx"
import AiMentorChat from "../components/AiMentorChat.jsx"
import { buildLearningRoadmap } from "../resumeAnalysis.js"

function formatInterviewDate(value) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ""
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

function formatInterviewTime(value) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ""
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

function getInterviewResultLabel(resultStatus) {
  if (!resultStatus || resultStatus === "Pending") return "Result Pending"
  if (resultStatus === "Pass") return "Hired"
  if (resultStatus === "Fail") return "Rejected"
  return resultStatus
}

function escapeCalendarText(value) {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\r?\n/g, "\\n")
}

function toCalendarTimestamp(value) {
  return new Date(value)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z")
}

function downloadInterviewCalendar(interview) {
  const startsAt = new Date(interview.scheduledAt)
  const endsAt = new Date(startsAt.getTime() + 30 * 60 * 1000)
  const details = [
    interview.mode === "Online"
      ? `Meeting link: ${interview.meetingDetails}`
      : "",
    interview.note ? `Note: ${interview.note}` : "",
    interview.interviewerName
      ? `Interviewer: ${interview.interviewerName}`
      : "",
  ]
    .filter(Boolean)
    .join("\n")
  const event = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SkillBridge//Interview Schedule//EN",
    "BEGIN:VEVENT",
    `UID:${escapeCalendarText(interview.id)}@skillbridge`,
    `DTSTAMP:${toCalendarTimestamp(new Date().toISOString())}`,
    `DTSTART:${toCalendarTimestamp(startsAt)}`,
    `DTEND:${toCalendarTimestamp(endsAt)}`,
    `SUMMARY:${escapeCalendarText(`${interview.jobTitle} interview - ${interview.company}`)}`,
    `DESCRIPTION:${escapeCalendarText(details)}`,
    `LOCATION:${escapeCalendarText(interview.mode === "Offline" ? interview.meetingDetails : "")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n")
  const file = new Blob([event], { type: "text/calendar;charset=utf-8" })
  const url = URL.createObjectURL(file)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = "skillbridge-interview.ics"
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function isHttpUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

export default function UserDashboard({ dark, setDark }) {
  const { navigate, routeState } = useRouter()
  const t = getThemeTokens(dark)

  const [user, setUser] = useState(null)
  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [interviews, setInterviews] = useState([])
  const [savedJobIds, setSavedJobIds] = useState([])
  const [skillReport, setSkillReport] = useState(null)
  const [interviewPrep, setInterviewPrep] = useState(null)
  const [savedResume, setSavedResume] = useState(null)
  const [streakData, setStreakData] = useState(null)
  const [analyzerOpen, setAnalyzerOpen] = useState(false)
  const [analyzerInitialResume, setAnalyzerInitialResume] = useState(null)
  const [resumeBuilderOpen, setResumeBuilderOpen] = useState(false)
  const [unlockBanner, setUnlockBanner] = useState("")
  const [activeDashboardTab, setActiveDashboardTab] = useState("interviews")
  const [activeJobTab, setActiveJobTab] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSkillFilter, setSelectedSkillFilter] = useState("ALL")
  const [activeJob, setActiveJob] = useState(null)
  const [selectedInterviewApplicationId, setSelectedInterviewApplicationId] =
    useState(null)
  const [statusMessage, setStatusMessage] = useState("")
  const [dataError, setDataError] = useState(routeState?.activityWarning || "")

  useEffect(() => {
    let active = true
    function syncData() {
      void loadData()
    }

    async function loadData() {
      const session = getSession()
      if (!session || session.role !== "user") {
        navigate("/login", { replace: true })
        return
      }
      if (supabaseConfigured) {
        try {
          const data = await fetchUserDashboardData(session.userId)
          if (!active) return
          setUser(data.user)
          setJobs(data.jobs)
          setApplications(data.applications)
          setInterviews(data.interviews)
          setSavedJobIds(data.savedJobIds)
          const cloudReport = data.reports[0] || null
          const cachedRoadmap = cloudReport
            ? getUserRoadmapState(session.userId, cloudReport.id)
            : null
          const savedRoadmap =
            data.learningRoadmap?.reportId === cloudReport?.id
              ? data.learningRoadmap
              : cachedRoadmap
          const roadmap =
            savedRoadmap?.roadmap?.length > 0
              ? savedRoadmap.roadmap
              : cloudReport
                ? cloudReport.roadmap?.length > 0
                  ? cloudReport.roadmap
                  : buildLearningRoadmap(
                      cloudReport.gaps || cloudReport.missing_skills,
                    )
                : []
          setSkillReport(
            cloudReport
              ? {
                  ...cloudReport,
                  roadmap,
                  roadmap_step_progress: savedRoadmap?.completedSteps || [],
                }
              : null,
          )
          setInterviewPrep(data.interviewPrep)
          setSavedResume(data.savedResume)
          setStreakData(data.streakData || getUserDailyStreak(session.userId))
          setDataError(routeState?.activityWarning || "")
          return
        } catch (error) {
          if (active)
            setDataError(
              `Could not load cloud data: ${error.message || "request failed"}. Showing locally cached data where available.`,
            )
        }
      }
      const currentUser = getUserById(session.userId) || session
      if (!currentUser?.id && !currentUser?.userId) {
        clearSession()
        navigate("/login", { replace: true })
        return
      }
      const userId = currentUser.id || currentUser.userId
      const normalizedUser = { ...currentUser, id: userId }
      if (!active) return
      setUser(normalizedUser)
      setJobs(getJobs())
      setApplications(getUserApplications(userId))
      setInterviews(
        getLocalInterviews().filter((interview) => interview.userId === userId),
      )
      setSavedJobIds(getUserSavedJobIds(userId))
      const localReport = getLatestUserSkillReport(userId, currentUser.email)
      const localRoadmap = localReport
        ? getUserRoadmapState(userId, localReport.id)
        : null
      const roadmap =
        localRoadmap?.roadmap?.length > 0
          ? localRoadmap.roadmap
          : localReport
            ? localReport.roadmap?.length > 0
              ? localReport.roadmap
              : buildLearningRoadmap(
                  localReport.gaps || localReport.missing_skills,
                )
            : []
      setSkillReport(
        localReport
          ? {
              ...localReport,
              roadmap,
              roadmap_step_progress: localRoadmap?.completedSteps || [],
            }
          : null,
      )
      setInterviewPrep(getUserInterviewPrep(userId))
      setSavedResume(getUserResume(userId))
      setStreakData(getUserDailyStreak(userId))
    }

    syncData()
    const unsubscribe = subscribeStore(syncData)
    const activeSession = getSession()
    const unsubscribeCloud =
      supabaseConfigured && activeSession?.role === "user"
        ? subscribeUserInterviews(activeSession.userId, syncData)
        : () => {}
    return () => {
      active = false
      unsubscribe()
      unsubscribeCloud()
    }
  }, [navigate])

  if (!user) return null

  async function recordUserActivity(action, activityType) {
    try {
      if (
        supabaseConfigured &&
        user.id &&
        !String(user.id).startsWith("usr-")
      ) {
        await createSupabaseActivity(user, action, activityType)
      } else {
        addLocalActivity(user, action, activityType)
      }
    } catch (error) {
      setDataError(
        `Could not record activity: ${error.message || "request failed"}`,
      )
    }
  }

  async function handleCopyMeetingLink(link) {
    try {
      await navigator.clipboard.writeText(link)
      setDataError("")
      setStatusMessage("Meeting link copied.")
    } catch (error) {
      setDataError(
        `Could not copy the meeting link: ${error.message || "clipboard access was denied"}`,
      )
    }
  }

  const matchedJobs = getMatchingJobsForUser(user, jobs)
  const matchedJobsById = new Map(matchedJobs.map((j) => [j.id, j]))
  const allJobsById = new Map(jobs.map((j) => [j.id, j]))
  const savedJobSet = new Set(savedJobIds)
  const appliedByJobId = new Map(applications.map((app) => [app.jobId, app]))
  const appliedJobIds = new Set(appliedByJobId.keys())
  const interviewsByApplicationId = new Map(
    interviews.map((interview) => [interview.applicationId, interview]),
  )
  const interviewApplicationRows = applications
    .filter((application) => application.userId === user.id)
    .sort((a, b) => {
      const aDate = new Date(a.appliedAt || a.createdAt || 0).getTime() || 0
      const bDate = new Date(b.appliedAt || b.createdAt || 0).getTime() || 0
      return bDate - aDate
    })
    .map((application) => ({
      application,
      job: allJobsById.get(application.jobId),
      interview: interviewsByApplicationId.get(application.id) || null,
    }))
  const selectedInterviewRow = interviewApplicationRows.find(
    (row) => row.application.id === selectedInterviewApplicationId,
  )

  const userSkillSet = new Set((user.skills || []).map(normalizeSkill))
  function enrichJob(job) {
    const existing = matchedJobsById.get(job.id)
    if (existing) return existing
    const matchedSkills = (job.requiredSkills || []).filter((req) =>
      userSkillSet.has(normalizeSkill(req)),
    )
    return { ...job, matchedSkills, matchCount: matchedSkills.length }
  }

  const savedJobsList = savedJobIds
    .map((id) => allJobsById.get(id))
    .filter(Boolean)
    .map(enrichJob)

  const appliedJobsList = applications
    .map((app) => {
      const job = allJobsById.get(app.jobId)
      if (!job) return null
      return { ...enrichJob(job), application: app }
    })
    .filter(Boolean)

  function matchesSearchQuery(job) {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return (
      job.title.toLowerCase().includes(q) ||
      job.company.toLowerCase().includes(q) ||
      job.location.toLowerCase().includes(q) ||
      (job.requiredSkills || []).some((s) => s.toLowerCase().includes(q))
    )
  }

  const filteredJobs = matchedJobs.filter((job) => {
    const matchesSkill =
      selectedSkillFilter === "ALL" ||
      job.matchedSkills.some(
        (skill) =>
          normalizeSkill(skill) === normalizeSkill(selectedSkillFilter),
      )
    return matchesSkill && matchesSearchQuery(job)
  })

  const filteredSavedJobs = savedJobsList.filter(matchesSearchQuery)
  const filteredAppliedJobs = appliedJobsList.filter(matchesSearchQuery)

  async function handleApply(job) {
    if (appliedJobIds.has(job.id) || isDeadlineExpired(job.lastDate)) return
    try {
      if (supabaseConfigured) {
        const app = await createSupabaseApplication(job, user)
        setApplications((current) => [app, ...current])
      } else {
        const app = applyToJob(job.id, user)
        if (!app) return
        setApplications(getUserApplications(user.id))
        addLocalActivity(
          user,
          `${user.fullName} applied for ${job.title}`,
          "application",
        )
      }
      setStatusMessage(
        `Application submitted for "${job.title}" at ${job.company}.`,
      )
    } catch (error) {
      if (supabaseConfigured) {
        const app = applyToJob(job.id, user)
        if (app) {
          setApplications(getUserApplications(user.id))
          addLocalActivity(
            user,
            `${user.fullName} applied for ${job.title}`,
            "application",
          )
          setDataError(
            `Could not save your application to Supabase: ${error.message || "request failed"}. It is temporarily stored in this browser.`,
          )
          return
        }
      }
      setStatusMessage(
        error instanceof Error
          ? error.message
          : "Could not submit the application.",
      )
    }
  }

  async function handleToggleSaveJob(job) {
    const exists = savedJobIds.includes(job.id)
    const nextIds = exists
      ? savedJobIds.filter((id) => id !== job.id)
      : [job.id, ...savedJobIds]
    try {
      if (supabaseConfigured)
        await saveSupabaseUserData(user.id, "saved_jobs", nextIds)
      else toggleSaveJob(job.id, user.id)
    } catch (error) {
      toggleSaveJob(job.id, user.id)
      setDataError(
        `Could not sync saved jobs: ${error.message || "request failed"}. Using this browser temporarily.`,
      )
    }
    setSavedJobIds(nextIds)
    const saved = !exists
    setStatusMessage(
      saved
        ? `Saved "${job.title}" to your Saved Jobs.`
        : `Removed "${job.title}" from Saved Jobs.`,
    )
  }

  function handleLogout() {
    clearSession()
    navigate("/login")
  }

  async function persistRoadmapState(roadmapState) {
    if (supabaseConfigured) {
      try {
        await saveSupabaseUserData(user.id, "learning_roadmap", roadmapState)
        return true
      } catch (error) {
        saveUserRoadmapState(user.id, roadmapState)
        setDataError(
          `Could not sync roadmap progress: ${error.message || "request failed"}. It is temporarily stored in this browser.`,
        )
        return false
      }
    }
    saveUserRoadmapState(user.id, roadmapState)
    return false
  }

  async function handleAnalysisComplete(payload) {
    if (!user) return
    let saved
    let savedLocally = false
    if (payload.savedToCloud && payload.analysisRecord) {
      const record = payload.analysisRecord
      saved = {
        ...payload,
        id: record.id,
        user_id: user.id,
        user_email: user.email,
        target_role: record.target_role,
        match_percent: record.match_score,
        missing_skills: record.missing_skills,
        created_at: record.created_at,
        roadmap_progress: {},
        unlocked_weeks: [1],
      }
    } else if (supabaseConfigured) {
      try {
        const record = await saveSupabaseResumeAnalysis(user, payload)
        saved = {
          ...payload,
          id: record.id,
          user_id: user.id,
          user_email: user.email,
          target_role: record.target_role,
          match_percent: record.match_score,
          missing_skills: record.missing_skills,
          created_at: record.created_at,
          roadmap_progress: {},
          unlocked_weeks: [1],
        }
      } catch (error) {
        setDataError(
          `Could not save analysis to Supabase: ${error.message || "request failed"}. The result is temporarily stored in this browser.`,
        )
        saved = saveUserSkillReport(user, payload)
        savedLocally = true
      }
    } else {
      saved = saveUserSkillReport(user, payload)
      savedLocally = true
    }
    if (savedLocally) {
      addLocalActivity(
        user,
        `${user.fullName} analyzed resume for ${saved.target_role} - ${saved.match_percent}% match`,
        "resume",
      )
    }
    const roadmap = Array.isArray(payload.roadmap) ? payload.roadmap : []
    const roadmapState = {
      reportId: saved.id,
      targetRole: saved.target_role,
      roadmap,
      completedSteps: roadmap.map(() => false),
    }
    saved = {
      ...saved,
      roadmap,
      roadmap_step_progress: roadmapState.completedSteps,
    }
    await persistRoadmapState(roadmapState)
    setSkillReport(saved)
    setUnlockBanner("")
    setStatusMessage(
      `Skill report saved for target role "${saved.target_role}" (${saved.match_percent}% match).`,
    )
  }

  function handleToggleRoadmapStep(stepIndex, checked) {
    if (!user || !skillReport || !Array.isArray(skillReport.roadmap)) return
    const currentSteps = Array.isArray(skillReport.roadmap_step_progress)
      ? skillReport.roadmap_step_progress
      : []
    if (
      stepIndex < 0 ||
      stepIndex >= skillReport.roadmap.length ||
      (stepIndex > 0 && !currentSteps[stepIndex - 1])
    ) {
      return
    }

    const completedSteps = skillReport.roadmap.map((_, index) =>
      Boolean(currentSteps[index]),
    )
    completedSteps[stepIndex] = checked
    if (!checked) {
      for (
        let index = stepIndex + 1;
        index < completedSteps.length;
        index += 1
      ) {
        completedSteps[index] = false
      }
    }

    const roadmapState = {
      reportId: skillReport.id,
      targetRole: skillReport.target_role,
      roadmap: skillReport.roadmap,
      completedSteps,
    }
    setSkillReport({ ...skillReport, roadmap_step_progress: completedSteps })
    const savedRemotely = persistRoadmapState(roadmapState)
    if (checked && !currentSteps[stepIndex]) {
      void savedRemotely.then((savedToSupabase) => {
        const action = `${user.fullName} completed roadmap step ${stepIndex + 1} for ${skillReport.target_role}`
        if (savedToSupabase) {
          void recordUserActivity(action, "roadmap")
        } else {
          addLocalActivity(user, action, "roadmap")
        }
      })
    }
    setUnlockBanner(
      checked && stepIndex < completedSteps.length - 1
        ? `Step ${String(stepIndex + 2).padStart(2, "0")} unlocked!`
        : "",
    )
  }

  function handleResetRoadmap() {
    if (!user || !skillReport || !Array.isArray(skillReport.roadmap)) return
    const roadmapState = {
      reportId: skillReport.id,
      targetRole: skillReport.target_role,
      roadmap: skillReport.roadmap,
      completedSteps: skillReport.roadmap.map(() => false),
    }
    setSkillReport({
      ...skillReport,
      roadmap_step_progress: roadmapState.completedSteps,
    })
    setUnlockBanner("")
    void persistRoadmapState(roadmapState)
  }

  async function handleSaveInterviewPrep(payload) {
    if (!user) return
    const record = {
      user_id: user.id,
      ...payload,
      updated_at: new Date().toISOString(),
    }
    try {
      if (supabaseConfigured)
        await saveSupabaseUserData(user.id, "interview_prep", record)
      else saveUserInterviewPrep(user.id, payload)
    } catch (error) {
      saveUserInterviewPrep(user.id, payload)
      setDataError(
        `Could not sync interview preparation: ${error.message || "request failed"}. Using this browser temporarily.`,
      )
    }
    setInterviewPrep(record)
  }

  async function handleSaveResume(resumeData) {
    if (!user) return
    const {
      email: _email,
      phone: _phone,
      location: _location,
      address: _address,
      aadhar: _aadhar,
      ...resumeDetails
    } = resumeData
    const record = {
      ...resumeDetails,
      user_id: user.id,
      updated_at: new Date().toISOString(),
    }
    try {
      if (supabaseConfigured)
        await saveSupabaseUserData(user.id, "resume_builder", record)
      else saveUserResume(user.id, resumeData)
    } catch (error) {
      saveUserResume(user.id, resumeData)
      setDataError(
        `Could not sync your built resume: ${error.message || "request failed"}. Using this browser temporarily.`,
      )
    }
    setSavedResume(record)
  }

  function handleReAnalyzeFromBuilder(payload) {
    setResumeBuilderOpen(false)
    setAnalyzerInitialResume(payload)
    setAnalyzerOpen(true)
  }

  async function handleCompleteDailyChallenge() {
    if (!user) return null
    if (streakData?.completedToday) return streakData
    const today = getLocalDateKey()
    const completedDates = Array.from(
      new Set([...(streakData?.completedDates || []), today]),
    ).sort()
    const nextStreak = (streakData?.streak || 0) + 1
    const updated = {
      user_id: user.id,
      streak: nextStreak,
      completedToday: true,
      lastCompletedDate: today,
      completedDates,
      updated_at: new Date().toISOString(),
    }
    let savedRemotely = false
    try {
      if (supabaseConfigured) {
        await saveSupabaseUserData(user.id, "daily_streak", updated)
        savedRemotely = true
      } else {
        completeDailyChallenge(user.id)
      }
    } catch (error) {
      const fallback = completeDailyChallenge(user.id)
      setDataError(
        `Could not sync your streak: ${error.message || "request failed"}. Using this browser temporarily.`,
      )
      if (fallback) Object.assign(updated, fallback)
    }
    if (updated) setStreakData(updated)
    if (updated?.completedToday) {
      const action = `${user.fullName} completed the daily challenge`
      if (savedRemotely) {
        void recordUserActivity(action, "challenge")
      } else {
        addLocalActivity(user, action, "challenge")
      }
    }
    return updated
  }

  return (
    <PortalLayout
      dark={dark}
      setDark={setDark}
      badge="USER DASHBOARD"
      rightActions={
        <div className="flex items-center gap-3">
          <Link to="/" className={`text-sm transition-colors ${t.navLink}`}>
            Home
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`text-sm px-3.5 py-1.5 rounded-lg border transition-colors ${t.outlineBtn}`}
          >
            Logout
          </button>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-8 px-4 sm:px-6 py-10 pb-28">
        {/* Profile Header Card */}
        <section className={`order-1 rounded-2xl border p-6 sm:p-7 ${t.card}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h1
                className={`font-display text-2xl sm:text-3xl font-700 ${t.heading}`}
              >
                Welcome, {user.fullName}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setAnalyzerInitialResume(null)
                  setAnalyzerOpen(true)
                }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-display font-600 transition-all cursor-pointer glow-primary"
              >
                Resume Scanner
              </button>
              <button
                type="button"
                onClick={() => setResumeBuilderOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-display font-600 transition-all cursor-pointer glow-accent"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 9h3m-3 3h3m-4.5 3h7.5A1.5 1.5 0 0 0 18 16.5V6.75L14.25 3H6.75A1.5 1.5 0 0 0 5.25 4.5v15A1.5 1.5 0 0 0 6.75 21h7.5Z"
                  />
                </svg>
                Create My Resume
              </button>
            </div>
          </div>

          <div
            className={`mt-5 pt-5 border-t flex flex-wrap items-center gap-2 ${t.border}`}
          >
            <span
              className={`font-mono text-[10px] tracking-widest mr-1 ${t.muted}`}
            >
              YOUR SKILLS:
            </span>
            {(user.skills || []).map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() =>
                  setSelectedSkillFilter((prev) =>
                    normalizeSkill(prev) === normalizeSkill(skill)
                      ? "ALL"
                      : skill,
                  )
                }
                className={`px-2.5 py-1 rounded-lg border text-xs transition-colors ${
                  normalizeSkill(selectedSkillFilter) === normalizeSkill(skill)
                    ? "border-indigo-500 bg-indigo-500/20 text-indigo-400 font-medium"
                    : "border-indigo-500/30 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20"
                }`}
              >
                {skill}
              </button>
            ))}
            {(!user.skills || user.skills.length === 0) && (
              <span className={`text-xs ${t.muted}`}>No skills added yet.</span>
            )}
            {selectedSkillFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedSkillFilter("ALL")}
                className={`text-xs ml-2 underline ${t.muted} hover:text-indigo-400`}
              >
                Show all my skills
              </button>
            )}
          </div>
        </section>

        {(statusMessage || dataError) && (
          <div className="order-2 space-y-3">
            {statusMessage && (
              <div
                role="status"
                className="px-4 py-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-sm flex items-center justify-between gap-4"
              >
                <span>{statusMessage}</span>
                <button
                  type="button"
                  onClick={() => setStatusMessage("")}
                  className="text-xs font-mono opacity-80 hover:opacity-100"
                >
                  Dismiss
                </button>
              </div>
            )}
            {dataError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 text-sm"
              >
                {dataError}
              </div>
            )}
          </div>
        )}

        <section className="order-4 space-y-6">
          <div
            className={`flex flex-wrap gap-2 border-b pb-3 ${t.border}`}
            role="tablist"
            aria-label="Learning and interview sections"
          >
            {[
              { id: "interviews", label: "Interview Schedule" },
              { id: "challenge", label: "Daily Challenge" },
              { id: "roadmap", label: "Weeks Roadmap" },
              { id: "prep", label: "Interview Prep" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeDashboardTab === tab.id}
                onClick={() => setActiveDashboardTab(tab.id)}
                className={`rounded-xl border px-4 py-2.5 text-xs font-display font-600 transition-colors sm:text-sm ${
                  activeDashboardTab === tab.id
                    ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-400"
                    : `${t.border} ${t.muted} hover:text-indigo-400`
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeDashboardTab === "interviews" && (
            <div className="space-y-5" role="tabpanel">
              <h2 className={`font-display text-xl font-600 ${t.heading}`}>
                Interview Schedule
              </h2>
              <div className={`overflow-hidden rounded-2xl border ${t.card}`}>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className={`border-b ${t.border}`}>
                      <tr>
                        {[
                          "Job Title",
                          "Company",
                          "Application Status",
                          "Score",
                          "Result",
                          "View",
                        ].map((heading) => (
                          <th
                            key={heading}
                            scope="col"
                            className={`px-4 py-3 font-mono text-[10px] font-medium tracking-wide ${t.muted}`}
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${t.border}`}>
                      {interviewApplicationRows.length > 0 ? (
                        interviewApplicationRows.map(
                          ({ application, job, interview }) => {
                            const result = getInterviewResultLabel(
                              interview?.resultStatus,
                            )
                            const score =
                              result !== "Result Pending" &&
                              Number.isFinite(interview.score)
                                ? `${interview.score}/100`
                                : "-"
                            return (
                              <tr
                                key={application.id}
                                className="transition-colors hover:bg-white/[0.025]"
                              >
                                <td
                                  className={`px-4 py-3 font-medium ${t.heading}`}
                                >
                                  {job?.title ||
                                    application.jobTitle ||
                                    "Job title unavailable"}
                                </td>
                                <td className={`px-4 py-3 ${t.body}`}>
                                  {job?.company || "-"}
                                </td>
                                <td className="px-4 py-3">
                                  <span
                                    className={`rounded-full border px-2.5 py-1 text-xs ${APPLICATION_STATUS_BADGES[application.status] || APPLICATION_STATUS_BADGES.Pending}`}
                                  >
                                    {application.status || "Pending"}
                                  </span>
                                </td>
                                <td className={`px-4 py-3 ${t.body}`}>
                                  {score}
                                </td>
                                <td className={`px-4 py-3 ${t.body}`}>
                                  {result}
                                </td>
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedInterviewApplicationId(
                                        application.id,
                                      )
                                    }
                                    className="rounded-lg border border-indigo-500/35 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-500/20"
                                  >
                                    View
                                  </button>
                                </td>
                              </tr>
                            )
                          },
                        )
                      ) : (
                        <tr>
                          <td
                            colSpan={6}
                            className={`px-4 py-10 text-center ${t.muted}`}
                          >
                            No applications yet. Your applications will appear
                            here.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <NativeDialog
                open={Boolean(selectedInterviewRow)}
                onClose={() => setSelectedInterviewApplicationId(null)}
                labelledBy="interview-details-title"
                className="!w-[min(700px,95vw)] !max-w-[95vw] !max-h-[calc(100dvh-2rem)] !overflow-y-auto"
              >
                {selectedInterviewRow &&
                  (() => {
                    const { application, job, interview } = selectedInterviewRow
                    const result = getInterviewResultLabel(
                      interview?.resultStatus,
                    )
                    const score =
                      result !== "Result Pending" &&
                      Number.isFinite(interview.score)
                        ? `${interview.score}/100`
                        : "-"
                    const meetingDetails = interview?.meetingDetails || "-"
                    return (
                      <div
                        className={`w-full rounded-2xl border p-5 shadow-2xl sm:p-6 ${t.card}`}
                      >
                        <div
                          className={`mb-5 flex items-start justify-between gap-4 border-b pb-4 ${t.border}`}
                        >
                          <div className="min-w-0">
                            <h2
                              id="interview-details-title"
                              className={`font-display text-2xl font-700 ${t.heading}`}
                            >
                              {job?.title ||
                                application.jobTitle ||
                                "Job title unavailable"}
                            </h2>
                            <p className={`mt-1 text-sm ${t.muted}`}>
                              {job?.company || "-"}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${APPLICATION_STATUS_BADGES[application.status] || APPLICATION_STATUS_BADGES.Pending}`}
                          >
                            {application.status || "Pending"}
                          </span>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <section
                            className={`rounded-xl border p-4 ${t.border} bg-white/[0.02]`}
                          >
                            <h3
                              className={`mb-3 font-display text-sm font-600 ${t.heading}`}
                            >
                              Interview Details
                            </h3>
                            {!interview?.scheduledAt && (
                              <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                                Interview not scheduled yet
                              </p>
                            )}
                            <dl className="space-y-3">
                              <div>
                                <dt className={`text-[11px] ${t.muted}`}>
                                  Date
                                </dt>
                                <dd
                                  className={`mt-0.5 text-sm font-semibold ${t.heading}`}
                                >
                                  {interview?.scheduledAt
                                    ? formatInterviewDate(interview.scheduledAt)
                                    : "-"}
                                </dd>
                              </div>
                              <div>
                                <dt className={`text-[11px] ${t.muted}`}>
                                  Time
                                </dt>
                                <dd
                                  className={`mt-0.5 text-sm font-semibold ${t.heading}`}
                                >
                                  {interview?.scheduledAt
                                    ? formatInterviewTime(interview.scheduledAt)
                                    : "-"}
                                </dd>
                              </div>
                              <div>
                                <dt className={`text-[11px] ${t.muted}`}>
                                  Mode
                                </dt>
                                <dd
                                  className={`mt-0.5 text-sm font-semibold ${t.heading}`}
                                >
                                  {interview?.mode || "-"}
                                </dd>
                              </div>
                              <div>
                                <dt className={`text-[11px] ${t.muted}`}>
                                  {interview?.mode === "Online"
                                    ? "Meeting Link"
                                    : "Location / Address"}
                                </dt>
                                <dd
                                  className={`mt-0.5 break-words text-sm font-semibold ${t.heading}`}
                                >
                                  {interview?.mode === "Online" &&
                                  isHttpUrl(meetingDetails) ? (
                                    <a
                                      href={meetingDetails}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-indigo-300 underline"
                                    >
                                      {meetingDetails}
                                    </a>
                                  ) : (
                                    meetingDetails
                                  )}
                                </dd>
                              </div>
                              <div>
                                <dt className={`text-[11px] ${t.muted}`}>
                                  Interviewer
                                </dt>
                                <dd
                                  className={`mt-0.5 text-sm font-semibold ${t.heading}`}
                                >
                                  {interview?.interviewerName || "-"}
                                </dd>
                              </div>
                            </dl>
                          </section>

                          <section
                            className={`rounded-xl border p-4 ${t.border} bg-white/[0.02]`}
                          >
                            <h3
                              className={`mb-3 font-display text-sm font-600 ${t.heading}`}
                            >
                              Result
                            </h3>
                            <dl className="space-y-3">
                              <div>
                                <dt className={`text-[11px] ${t.muted}`}>
                                  Score
                                </dt>
                                <dd
                                  className={`mt-0.5 text-sm font-semibold ${t.heading}`}
                                >
                                  {score}
                                </dd>
                              </div>
                              <div>
                                <dt className={`text-[11px] ${t.muted}`}>
                                  Result
                                </dt>
                                <dd
                                  className={`mt-0.5 text-sm font-semibold ${t.heading}`}
                                >
                                  {result}
                                </dd>
                              </div>
                              <div>
                                <dt className={`text-[11px] ${t.muted}`}>
                                  Application Status
                                </dt>
                                <dd
                                  className={`mt-0.5 text-sm font-semibold ${t.heading}`}
                                >
                                  {application.status || "Pending"}
                                </dd>
                              </div>
                            </dl>
                          </section>
                        </div>

                        <section
                          className={`mt-4 rounded-xl border p-4 ${t.border} bg-white/[0.02]`}
                        >
                          <h3 className={`text-[11px] ${t.muted}`}>Feedback</h3>
                          <p
                            className={`mt-1 whitespace-pre-wrap text-sm font-semibold ${t.heading}`}
                          >
                            {interview?.feedback || "-"}
                          </p>
                        </section>

                        <div
                          className={`mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${t.border}`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={!interview?.scheduledAt}
                              onClick={() =>
                                downloadInterviewCalendar(interview)
                              }
                              className="rounded-xl border border-slate-400/25 bg-white/[0.03] px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-300/40 hover:bg-emerald-300/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Add to Calendar
                            </button>
                            {interview?.scheduledAt &&
                              interview.mode === "Online" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyMeetingLink(
                                      interview.meetingDetails,
                                    )
                                  }
                                  className="rounded-xl border border-violet-300/25 bg-violet-300/10 px-3.5 py-2 text-xs font-semibold text-violet-100 transition-colors hover:bg-violet-300/20"
                                >
                                  Copy Meeting Link
                                </button>
                              )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedInterviewApplicationId(null)
                                setActiveDashboardTab("prep")
                              }}
                              className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:from-emerald-500 hover:to-teal-500"
                            >
                              Prepare for Interview
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedInterviewApplicationId(null)
                            }
                            className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${t.outlineBtn}`}
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    )
                  })()}
              </NativeDialog>
            </div>
          )}
          {activeDashboardTab === "challenge" && (
            <div role="tabpanel">
              <DailyChallengeCard
                dark={dark}
                user={user}
                report={skillReport}
                streakData={streakData}
                onCompleteToday={handleCompleteDailyChallenge}
              />
            </div>
          )}

          {activeDashboardTab === "roadmap" && (
            <div className="space-y-6" role="tabpanel">
              <SkillReportCard
                dark={dark}
                report={skillReport}
                onOpenAnalyzer={() => {
                  setAnalyzerInitialResume(null)
                  setAnalyzerOpen(true)
                }}
              />
              <div id="learning-roadmap" className="scroll-mt-24">
                <RoadmapSection
                  dark={dark}
                  report={skillReport}
                  onToggleStep={handleToggleRoadmapStep}
                  onResetRoadmap={handleResetRoadmap}
                  unlockBanner={unlockBanner}
                  onDismissUnlock={() => setUnlockBanner("")}
                />
              </div>
            </div>
          )}

          {activeDashboardTab === "prep" && (
            <div id="interview-prep" className="scroll-mt-24" role="tabpanel">
              <InterviewPrepSection
                dark={dark}
                user={user}
                report={skillReport}
                savedPrep={interviewPrep}
                onSavePrep={handleSaveInterviewPrep}
              />
            </div>
          )}
        </section>

        <section className="order-3 space-y-6">
          {/* Jobs Tabs & Filter Bar */}
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className={`font-display text-xl font-600 ${t.heading}`}>
                  {activeJobTab === "all"
                    ? "Recommended Job Vacancies"
                    : activeJobTab === "saved"
                      ? "Saved Jobs"
                      : "Applied Jobs Tracker"}
                </h2>
                <p className={`text-sm ${t.muted}`}>
                  {activeJobTab === "all"
                    ? `Showing vacancies requiring ${
                        selectedSkillFilter === "ALL"
                          ? `your skills (${user.skills.join(", ")})`
                          : selectedSkillFilter
                      }.`
                    : activeJobTab === "saved"
                      ? "Jobs you bookmarked to review and apply later."
                      : "Track your live application statuses updated directly by the admin."}
                </p>
              </div>

              <search className="w-full lg:w-80">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search jobs, company, skill..."
                  aria-label="Search job vacancies"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-colors ${t.input}`}
                />
              </search>
            </div>

            <div
              className={`flex flex-wrap gap-2 pb-2 border-b ${t.border}`}
              role="tablist"
              aria-label="Job categories"
            >
              {[
                { id: "all", label: `All Jobs (${matchedJobs.length})` },
                { id: "saved", label: `Saved Jobs (${savedJobsList.length})` },
                {
                  id: "applied",
                  label: `Applied Jobs (${appliedJobsList.length})`,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeJobTab === tab.id}
                  onClick={() => setActiveJobTab(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-display font-600 border transition-colors cursor-pointer ${
                    activeJobTab === tab.id
                      ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-400"
                      : `${t.border} ${t.muted} hover:text-indigo-400`
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Job Cards (All Jobs / Saved Jobs) */}
          {(activeJobTab === "all" || activeJobTab === "saved") &&
            (() => {
              const list =
                activeJobTab === "all" ? filteredJobs : filteredSavedJobs
              if (list.length === 0) {
                return (
                  <div
                    className={`rounded-2xl border p-12 text-center ${t.card}`}
                  >
                    <div className="text-4xl mb-3">
                      {activeJobTab === "saved" ? "🔖" : "🔍"}
                    </div>
                    <h3
                      className={`font-display text-xl font-600 mb-2 ${t.heading}`}
                    >
                      {activeJobTab === "saved"
                        ? "No saved jobs yet"
                        : "No matching job vacancies found"}
                    </h3>
                    <p className={`text-sm max-w-md mx-auto ${t.muted}`}>
                      {activeJobTab === "saved"
                        ? "Click the heart button on any Recommended Job card to save it here."
                        : searchQuery || selectedSkillFilter !== "ALL"
                          ? "Try clearing your search filter or selecting all of your skills."
                          : "No job cards currently match your registered skills. Check back soon as the admin posts new vacancies."}
                    </p>
                  </div>
                )
              }

              return (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {list.map((job) => {
                    const applied = appliedJobIds.has(job.id)
                    const appRecord = appliedByJobId.get(job.id)
                    const isSaved = savedJobSet.has(job.id)
                    const expired = isDeadlineExpired(job.lastDate)
                    const matchedSet = new Set(
                      (job.matchedSkills || []).map(normalizeSkill),
                    )

                    return (
                      <article
                        key={job.id}
                        className={`rounded-2xl border p-6 flex flex-col justify-between card-hover ${t.card}`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`font-mono text-[10px] px-2.5 py-0.5 rounded-full border ${
                                  JOB_TYPE_BADGES[job.jobType] ||
                                  "text-indigo-400 bg-indigo-500/10 border-indigo-500/30"
                                }`}
                              >
                                {job.jobType}
                              </span>
                              <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                                {job.matchCount} skill
                                {job.matchCount === 1 ? "" : "s"} match
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleSaveJob(job)}
                              aria-pressed={isSaved}
                              aria-label={
                                isSaved
                                  ? `Unsave ${job.title}`
                                  : `Save ${job.title}`
                              }
                              title={isSaved ? "Unsave job" : "Save job"}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors shrink-0 cursor-pointer ${
                                isSaved
                                  ? "border-rose-500/40 bg-rose-500/15 text-rose-400 hover:bg-rose-500/20"
                                  : `${t.border} ${t.muted} hover:text-rose-400 hover:border-rose-500/40`
                              }`}
                            >
                              <svg
                                viewBox="0 0 24 24"
                                fill={isSaved ? "currentColor" : "none"}
                                stroke="currentColor"
                                strokeWidth={1.8}
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                                />
                              </svg>
                              {isSaved ? "Saved" : "Save"}
                            </button>
                          </div>

                          <h3
                            className={`font-display text-lg font-700 mb-1 ${t.heading}`}
                          >
                            {job.title}
                          </h3>
                          <div className={`text-sm font-medium mb-3 ${t.body}`}>
                            {job.company} ·{" "}
                            <span className={t.muted}>{job.location}</span>
                          </div>

                          {appRecord && (
                            <div className="mb-3">
                              <span
                                className={`font-mono text-[10px] px-2.5 py-0.5 rounded-full border ${
                                  APPLICATION_STATUS_BADGES[appRecord.status] ||
                                  APPLICATION_STATUS_BADGES.Pending
                                }`}
                              >
                                Status: {appRecord.status || "Pending"}
                              </span>
                            </div>
                          )}

                          <div
                            className={`grid grid-cols-2 gap-2 rounded-xl border p-3 mb-4 text-xs ${t.subtleBox}`}
                          >
                            <div>
                              <div
                                className={`font-mono text-[9px] ${t.muted}`}
                              >
                                SALARY
                              </div>
                              <div
                                className={`font-medium mt-0.5 ${t.heading}`}
                              >
                                {job.salary}
                              </div>
                            </div>
                            <div>
                              <div
                                className={`font-mono text-[9px] ${t.muted}`}
                              >
                                APPLY BY
                              </div>
                              <div
                                className={`font-medium mt-0.5 ${
                                  expired ? "text-red-400" : t.heading
                                }`}
                              >
                                {formatDisplayDate(job.lastDate)}
                                {expired ? " (Closed)" : ""}
                              </div>
                            </div>
                          </div>

                          <div className="mb-4">
                            <div
                              className={`font-mono text-[10px] mb-2 ${t.muted}`}
                            >
                              REQUIRED SKILLS
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {job.requiredSkills.map((skill) => {
                                const isMatch = matchedSet.has(
                                  normalizeSkill(skill),
                                )
                                return (
                                  <span
                                    key={skill}
                                    className={`text-xs px-2.5 py-0.5 rounded-md border ${
                                      isMatch
                                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400 font-medium"
                                        : `${t.border} ${t.muted}`
                                    }`}
                                  >
                                    {skill}
                                  </span>
                                )
                              })}
                            </div>
                          </div>

                          <p
                            className={`text-sm leading-relaxed line-clamp-3 mb-5 ${t.muted}`}
                          >
                            {job.description}
                          </p>
                        </div>

                        <div
                          className={`pt-4 border-t flex items-center gap-3 ${t.border}`}
                        >
                          <button
                            type="button"
                            onClick={() => setActiveJob(job)}
                            className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors ${t.outlineBtn}`}
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            disabled={applied || expired}
                            onClick={() => handleApply(job)}
                            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-display font-600 transition-colors ${
                              applied
                                ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 cursor-default"
                                : expired
                                  ? "bg-slate-500/20 text-slate-400 cursor-not-allowed"
                                  : "bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
                            }`}
                          >
                            {applied
                              ? "Applied ✓"
                              : expired
                                ? "Closed"
                                : "Apply Now"}
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )
            })()}

          {/* Applied Jobs Tracker */}
          {activeJobTab === "applied" &&
            (filteredAppliedJobs.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAppliedJobs.map((job) => {
                  const status = job.application?.status || "Pending"
                  const appliedDate = job.application?.appliedAt
                    ? new Date(job.application.appliedAt).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        },
                      )
                    : "—"

                  return (
                    <article
                      key={job.application.id}
                      className={`rounded-2xl border p-6 flex flex-col justify-between card-hover ${t.card}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span
                            className={`font-mono text-[10px] px-2.5 py-1 rounded-full border font-medium ${
                              APPLICATION_STATUS_BADGES[status] ||
                              APPLICATION_STATUS_BADGES.Pending
                            }`}
                          >
                            {status}
                          </span>
                          <span className={`font-mono text-[10px] ${t.muted}`}>
                            Applied {appliedDate}
                          </span>
                        </div>

                        <h3
                          className={`font-display text-lg font-700 mb-1 ${t.heading}`}
                        >
                          {job.title}
                        </h3>
                        <div className={`text-sm font-medium mb-3 ${t.body}`}>
                          {job.company} ·{" "}
                          <span className={t.muted}>{job.location}</span>
                        </div>

                        <div
                          className={`grid grid-cols-2 gap-2 rounded-xl border p-3 mb-4 text-xs ${t.subtleBox}`}
                        >
                          <div>
                            <div className={`font-mono text-[9px] ${t.muted}`}>
                              SALARY
                            </div>
                            <div className={`font-medium mt-0.5 ${t.heading}`}>
                              {job.salary}
                            </div>
                          </div>
                          <div>
                            <div className={`font-mono text-[9px] ${t.muted}`}>
                              JOB TYPE
                            </div>
                            <div className={`font-medium mt-0.5 ${t.heading}`}>
                              {job.jobType}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div
                        className={`pt-4 border-t flex items-center gap-3 ${t.border}`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveJob(job)}
                          className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors ${t.outlineBtn}`}
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSaveJob(job)}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                            savedJobSet.has(job.id)
                              ? "border-rose-500/40 bg-rose-500/15 text-rose-400"
                              : t.outlineBtn
                          }`}
                        >
                          {savedJobSet.has(job.id) ? "Saved ♥" : "Save"}
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className={`rounded-2xl border p-12 text-center ${t.card}`}>
                <div className="text-4xl mb-3">📨</div>
                <h3
                  className={`font-display text-xl font-600 mb-2 ${t.heading}`}
                >
                  No applied jobs yet
                </h3>
                <p className={`text-sm max-w-md mx-auto ${t.muted}`}>
                  Click &quot;Apply Now&quot; on any job vacancy to track your
                  application status here.
                </p>
              </div>
            ))}
        </section>
      </div>

      {/* Full Job Description Dialog */}
      <NativeDialog
        open={Boolean(activeJob)}
        onClose={() => setActiveJob(null)}
        labelledBy="job-detail-title"
        closedBy="any"
      >
        {activeJob && (
          <div
            className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden ${t.card}`}
          >
            <div
              className={`flex items-start justify-between gap-4 px-6 py-5 border-b ${t.border}`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span
                    className={`font-mono text-[10px] px-2.5 py-0.5 rounded-full border ${
                      JOB_TYPE_BADGES[activeJob.jobType] ||
                      "text-indigo-400 bg-indigo-500/10 border-indigo-500/30"
                    }`}
                  >
                    {activeJob.jobType}
                  </span>
                  <span className="font-mono text-[10px] px-2.5 py-0.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                    Matches your skills: {activeJob.matchedSkills.join(", ")}
                  </span>
                </div>
                <h1
                  id="job-detail-title"
                  className={`font-display text-2xl font-700 ${t.heading}`}
                >
                  {activeJob.title}
                </h1>
                <p className={`text-sm mt-1 ${t.body}`}>
                  {activeJob.company} · {activeJob.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                aria-label="Close job details"
                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${t.outlineBtn}`}
              >
                ✕
              </button>
            </div>

            <div className="p-6 max-h-[65vh] overflow-y-auto space-y-5">
              <div
                className={`grid sm:grid-cols-3 gap-3 rounded-xl border p-4 text-sm ${t.subtleBox}`}
              >
                <div>
                  <div className={`font-mono text-[10px] ${t.muted}`}>
                    SALARY
                  </div>
                  <div className={`font-medium mt-0.5 ${t.heading}`}>
                    {activeJob.salary}
                  </div>
                </div>
                <div>
                  <div className={`font-mono text-[10px] ${t.muted}`}>
                    LOCATION
                  </div>
                  <div className={`font-medium mt-0.5 ${t.heading}`}>
                    {activeJob.location}
                  </div>
                </div>
                <div>
                  <div className={`font-mono text-[10px] ${t.muted}`}>
                    LAST DATE TO APPLY
                  </div>
                  <div className={`font-medium mt-0.5 ${t.heading}`}>
                    {formatDisplayDate(activeJob.lastDate)}
                  </div>
                </div>
              </div>

              <div>
                <div className={`font-mono text-[10px] mb-2 ${t.muted}`}>
                  REQUIRED SKILLS
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeJob.requiredSkills.map((skill) => {
                    const isMatch = activeJob.matchedSkills.some(
                      (m) => normalizeSkill(m) === normalizeSkill(skill),
                    )
                    return (
                      <span
                        key={skill}
                        className={`text-xs px-3 py-1 rounded-lg border ${
                          isMatch
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400 font-medium"
                            : `${t.border} ${t.body}`
                        }`}
                      >
                        {skill}
                        {isMatch ? " ✓" : ""}
                      </span>
                    )
                  })}
                </div>
              </div>

              <div>
                <div className={`font-mono text-[10px] mb-2 ${t.muted}`}>
                  FULL JOB DESCRIPTION
                </div>
                <div
                  className={`text-sm leading-relaxed whitespace-pre-line ${t.body}`}
                >
                  {activeJob.description}
                </div>
              </div>
            </div>

            <div
              className={`px-6 py-4 border-t flex items-center justify-end gap-3 ${t.border}`}
            >
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${t.outlineBtn}`}
              >
                Close
              </button>
              <button
                type="button"
                disabled={
                  appliedJobIds.has(activeJob.id) ||
                  isDeadlineExpired(activeJob.lastDate)
                }
                onClick={() => handleApply(activeJob)}
                className={`px-5 py-2.5 rounded-xl text-sm font-display font-600 transition-colors ${
                  appliedJobIds.has(activeJob.id)
                    ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 cursor-default"
                    : isDeadlineExpired(activeJob.lastDate)
                      ? "bg-slate-500/20 text-slate-400 cursor-not-allowed"
                      : "bg-indigo-600 hover:bg-indigo-500 text-white"
                }`}
              >
                {appliedJobIds.has(activeJob.id)
                  ? "Applied ✓"
                  : isDeadlineExpired(activeJob.lastDate)
                    ? "Applications Closed"
                    : "Apply for Job"}
              </button>
            </div>
          </div>
        )}
      </NativeDialog>

      {analyzerOpen && (
        <ResumeAnalyzer
          dark={dark}
          initialResume={analyzerInitialResume}
          onClose={() => {
            setAnalyzerOpen(false)
            setAnalyzerInitialResume(null)
          }}
          onAnalysisComplete={handleAnalysisComplete}
        />
      )}

      {resumeBuilderOpen && (
        <ResumeBuilderModal
          dark={dark}
          user={user}
          savedResume={savedResume}
          skillReport={skillReport}
          onSaveResume={handleSaveResume}
          onReAnalyze={handleReAnalyzeFromBuilder}
          onClose={() => setResumeBuilderOpen(false)}
        />
      )}

      <AiMentorChat
        dark={dark}
        user={user}
        skillReport={skillReport}
        interviewPrep={interviewPrep}
        streakData={streakData}
      />
    </PortalLayout>
  )
}
