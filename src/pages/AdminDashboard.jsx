import { useEffect, useState } from "react"
import { Link, useRouter } from "../router.jsx"
import {
  ADMIN_EMAIL,
  INTERVIEW_RESULT_STATUSES,
  JOB_TYPES,
  addLocalActivity,
  addJob,
  clearLocalApplications,
  clearLocalActivities,
  clearLocalSkillReports,
  clearSession,
  deleteLocalApplication,
  deleteLocalActivity,
  deleteLocalSkillReport,
  deleteLocalUser,
  deleteJob,
  getApplications,
  getLocalInterviews,
  getLocalCandidateRanking,
  getJobs,
  getSession,
  getUserInterviewPrep,
  getUserRoadmapState,
  getUsers,
  getUserSkillReports,
  updateLocalInterviewResult,
  saveLocalCandidateRanking,
  saveLocalInterview,
  deleteLocalInterview,
  seedLocalActivitiesIfNeeded,
  subscribeStore,
  updateApplicationStatus,
  updateJob,
  updateLocalUserApplicationStatus,
  updateLocalUserActiveStatus,
  resetLocalUserApplicationStatuses,
} from "../data/store.js"
import {
  APPLICATION_STATUS_BADGES,
  JOB_TYPE_BADGES,
  PortalLayout,
  formatDisplayDate,
  getThemeTokens,
  isDeadlineExpired,
} from "../components/PortalLayout.jsx"
import NativeDialog from "../components/NativeDialog.jsx"
import SkillSelector from "../components/SkillSelector.jsx"
import {
  createSupabaseJob,
  createSupabaseActivity,
  deleteSupabaseInterview,
  deleteSupabaseUser,
  deleteAllSupabaseActivities,
  deleteAllSupabaseApplications,
  deleteAllSupabaseResumeAnalyses,
  deleteSupabaseApplication,
  deleteSupabaseActivity,
  deleteSupabaseJob,
  deleteSupabaseResumeAnalysis,
  fetchAdminDashboardData,
  resetSupabaseUserApplicationStatuses,
  saveSupabaseInterview,
  saveSupabaseInterviewResult,
  supabaseConfigured,
  subscribeAdminData,
  updateSupabaseApplication,
  updateSupabaseJob,
  updateSupabaseUserApplicationStatus,
  updateSupabaseUserActiveStatus,
} from "../data/cloudStore.js"
import { calculateCandidateRankings } from "../data/candidateRanking.js"

const EMPTY_JOB_FORM = {
  title: "",
  company: "",
  location: "",
  jobType: "Full-time",
  salary: "",
  requiredSkills: [],
  description: "",
  lastDate: "",
}

function managerStatusClass(status) {
  if (status === "Accepted")
    return "text-emerald-400 bg-emerald-500/15 border-emerald-500/40"
  if (status === "Rejected")
    return "text-red-400 bg-red-500/15 border-red-500/40"
  if (status === "Hired")
    return "text-emerald-300 bg-emerald-500/20 border-emerald-400/50"
  if (status === "Hired 🎉")
    return "text-emerald-300 bg-emerald-500/20 border-emerald-400/50"
  if (status === "Interview Rejected")
    return "text-rose-300 bg-rose-500/15 border-rose-400/40"
  if (status === "On Hold")
    return "text-amber-300 bg-amber-500/15 border-amber-400/40"
  if (status === "Shortlisted")
    return "text-sky-400 bg-sky-500/15 border-sky-500/40"
  return "text-amber-300 bg-amber-400/15 border-amber-400/40"
}

function getApplicationStatusForInterviewResult(resultStatus) {
  return resultStatus
}

function isPlaceholderName(name) {
  return ["guest", "learner", "user"].includes(
    String(name || "")
      .trim()
      .toLowerCase(),
  )
}

function getActivityType(activity) {
  const action = String(activity.action || "").toLowerCase()
  if (activity.activity_type && activity.activity_type !== "general")
    return activity.activity_type
  if (action.includes("accepted")) return "accepted"
  if (action.includes("rejected")) return "rejected"
  if (action.includes("resume")) return "resume"
  if (action.includes("applied") || action.includes("application"))
    return "application"
  if (action.includes("job")) return "job"
  if (action.includes("roadmap")) return "roadmap"
  if (action.includes("challenge")) return "challenge"
  return "general"
}

function activityTone(type) {
  if (type === "accepted") return "bg-emerald-500/15 text-emerald-400"
  if (type === "rejected") return "bg-red-500/15 text-red-400"
  if (type === "resume") return "bg-sky-500/15 text-sky-400"
  if (type === "application") return "bg-orange-500/15 text-orange-400"
  if (type === "job") return "bg-purple-500/15 text-purple-400"
  if (type === "challenge") return "bg-amber-500/15 text-amber-400"
  if (type === "roadmap") return "bg-indigo-500/15 text-indigo-400"
  return "bg-violet-500/15 text-violet-400"
}

function ActivityIcon({ type }) {
  let shape
  if (type === "accepted") {
    shape = (
      <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
    )
  } else if (type === "rejected") {
    shape = (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m6 6 12 12M18 6 6 18"
      />
    )
  } else if (type === "resume") {
    shape = (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 3.75h7l4 4v12.5H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Zm7 0v4h4m-9 4h6m-6 4h6"
      />
    )
  } else if (type === "application") {
    shape = (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 8.5h16v11H4v-11Zm4 0V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2.5m-12 4h16m-10 0v2h4v-2"
      />
    )
  } else if (type === "job") {
    shape = (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.5 20V7.5h17V20h-17Zm4-12.5V5a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 1 16.5 5v2.5M3.5 12h17m-11 0v2h5v-2"
      />
    )
  } else {
    shape = (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3.75a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5Zm-3.5 8.5 2.25 2.25 4.75-5"
      />
    )
  }
  return (
    <span
      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${activityTone(type)}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        {shape}
      </svg>
    </span>
  )
}

function formatActivityMessage(activity, users, reports) {
  const action = String(activity.action || "")
  const owner = users.find((user) => user.id === activity.user_id)
  const storedName = String(activity.user_name || "").trim()
  const userName =
    storedName && !isPlaceholderName(storedName)
      ? storedName
      : owner?.fullName || (users.length === 1 ? users[0].fullName : "")
  const lowerAction = action.toLowerCase()

  if (lowerAction === "new user joined" && userName)
    return `${userName} registered`
  if (lowerAction.startsWith("resume analyzed for ") && userName) {
    const role = action.slice("Resume analyzed for ".length)
    const report = reports.find(
      (row) => row.user_id === activity.user_id && row.target_role === role,
    )
    const score = Number(report?.match_percent)
    return `${userName} analyzed resume for ${role}${
      Number.isFinite(score) ? ` - ${score}% match` : ""
    }`
  }
  if (lowerAction.startsWith("applied for ") && userName) {
    return `${userName} applied for ${action.slice("Applied for ".length)}`
  }
  if (lowerAction.startsWith("application accepted for ") && userName) {
    return `Admin accepted ${userName} for ${action.slice("Application accepted for ".length)}`
  }
  if (lowerAction.startsWith("application rejected for ") && userName) {
    return `Admin rejected ${userName} for ${action.slice("Application rejected for ".length)}`
  }
  if (
    !userName ||
    lowerAction.startsWith(userName.toLowerCase()) ||
    lowerAction.startsWith("admin ")
  ) {
    return action
  }
  return `${userName}: ${action}`
}

function formatActivityTime(value) {
  const date = new Date(value)
  const elapsedMinutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (!Number.isFinite(date.getTime())) return ""
  if (elapsedMinutes < 1) return "Just now"
  if (elapsedMinutes < 60) return `${elapsedMinutes} min ago`
  const elapsedHours = Math.floor(elapsedMinutes / 60)
  if (elapsedHours < 24)
    return `${elapsedHours} hour${elapsedHours === 1 ? "" : "s"} ago`
  const dayMonth = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
  }).format(date)
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
  return `${dayMonth}, ${time}`
}

function formatInterviewDateTime(value) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ""
  const dayMonth = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(date)
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
  return `${dayMonth}, ${time}`
}

function getInterviewFormValues(interview) {
  const date = interview?.scheduledAt ? new Date(interview.scheduledAt) : null
  const validDate = date && Number.isFinite(date.getTime())
  return {
    date: validDate
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
      : "",
    time: validDate
      ? `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`
      : "",
    mode: interview?.mode || "Online",
    meetingDetails: interview?.meetingDetails || "",
    interviewerName: interview?.interviewerName || "",
    note: interview?.note || "",
  }
}

function isHttpUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

function getCandidateInitials(name) {
  const initials = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
  return initials || "?"
}

function formatRegistrationDate(value) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export default function AdminDashboard({ dark, setDark }) {
  const { navigate } = useRouter()
  const t = getThemeTokens(dark)

  const [authorized, setAuthorized] = useState(false)
  const [activeSection, setActiveSection] = useState("overview")
  const [jobs, setJobs] = useState([])
  const [users, setUsers] = useState([])
  const [applications, setApplications] = useState([])
  const [interviews, setInterviews] = useState([])
  const [reports, setReports] = useState([])
  const [activities, setActivities] = useState([])
  const [counts, setCounts] = useState({
    users: 0,
    jobs: 0,
    applications: 0,
    analyses: 0,
  })
  const [dataError, setDataError] = useState("")
  const [savedCandidateRanking] = useState(() =>
    supabaseConfigured ? null : getLocalCandidateRanking(),
  )
  const [rankingJobFilter, setRankingJobFilter] = useState(
    savedCandidateRanking?.jobId || "all",
  )
  const [rankingResults, setRankingResults] = useState(
    Array.isArray(savedCandidateRanking?.results)
      ? savedCandidateRanking.results
      : [],
  )
  const [hasRankedCandidates, setHasRankedCandidates] = useState(
    Boolean(savedCandidateRanking),
  )
  const [scoreBreakdownTarget, setScoreBreakdownTarget] = useState(null)
  const [rankingProfileTarget, setRankingProfileTarget] = useState(null)

  const [jobModalOpen, setJobModalOpen] = useState(false)
  const [editingJobId, setEditingJobId] = useState(null)
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM)
  const [jobFormError, setJobFormError] = useState("")
  const [interviewModalOpen, setInterviewModalOpen] = useState(false)
  const [interviewApplication, setInterviewApplication] = useState(null)
  const [interviewForm, setInterviewForm] = useState(
    getInterviewFormValues(null),
  )
  const [interviewFormError, setInterviewFormError] = useState("")
  const [interviewFieldErrors, setInterviewFieldErrors] = useState({})
  const [isSavingInterview, setIsSavingInterview] = useState(false)
  const [busyInterviewApplicationId, setBusyInterviewApplicationId] =
    useState(null)
  const [resultModalOpen, setResultModalOpen] = useState(false)
  const [resultApplication, setResultApplication] = useState(null)
  const [resultForm, setResultForm] = useState({
    resultStatus: "",
    score: 75,
    feedback: "",
    nextStep: "Offer Letter",
  })
  const [resultFormError, setResultFormError] = useState("")
  const [isSavingResult, setIsSavingResult] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [historyDeleteTarget, setHistoryDeleteTarget] = useState(null)
  const [isDeletingHistory, setIsDeletingHistory] = useState(false)
  const [applicationDeleteTarget, setApplicationDeleteTarget] = useState(null)
  const [isDeletingApplication, setIsDeletingApplication] = useState(false)
  const [userActionTarget, setUserActionTarget] = useState(null)
  const [isManagingUser, setIsManagingUser] = useState(false)
  const [busyApplicationUserId, setBusyApplicationUserId] = useState(null)
  const [isResettingApplicationDecisions, setIsResettingApplicationDecisions] =
    useState(false)
  const [resetApplicationDecisionsOpen, setResetApplicationDecisionsOpen] =
    useState(false)
  const [userSearch, setUserSearch] = useState("")
  const [jobSearch, setJobSearch] = useState("")
  const [statusNotice, setStatusNotice] = useState("")
  const [toastMessage, setToastMessage] = useState("")

  useEffect(() => {
    if (!toastMessage) return undefined
    const timeout = window.setTimeout(() => setToastMessage(""), 3000)
    return () => window.clearTimeout(timeout)
  }, [toastMessage])

  useEffect(() => {
    async function syncAdminData() {
      const session = getSession()
      if (!session || session.role !== "admin") {
        setAuthorized(false)
        navigate("/admin/login", {
          replace: true,
          state: session?.role === "user" ? { accessDenied: true } : null,
        })
        return
      }
      setAuthorized(true)
      if (supabaseConfigured) {
        try {
          const data = await fetchAdminDashboardData()
          setJobs(data.jobs)
          setUsers(data.users)
          setApplications(data.applications)
          setInterviews(data.interviews)
          setReports(data.reports)
          setActivities(data.activities.slice(0, 10))
          setCounts(data.counts)
          setDataError("")
          return
        } catch (error) {
          setDataError(
            `Could not load live Supabase data: ${error.message || "request failed"}`,
          )
        }
      }
      const localJobs = getJobs()
      const localUsers = getUsers().map((user) => ({
        ...user,
        applicationStatus: user.applicationStatus || "Pending",
        roadmapState: getUserRoadmapState(user.id),
        interviewPrep: getUserInterviewPrep(user.id),
      }))
      const localApplications = getApplications()
      const localInterviews = getLocalInterviews()
      const localReports = localUsers
        .flatMap((user) => getUserSkillReports(user.id, user.email))
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        )
        .map((report) => {
          const owner = localUsers.find((user) => user.id === report.user_id)
          return {
            ...report,
            user_name:
              report.user_name && !isPlaceholderName(report.user_name)
                ? report.user_name
                : owner?.fullName ||
                  (localUsers.length === 1 ? localUsers[0].fullName : ""),
            user_email: report.user_email || owner?.email || "",
          }
        })
      const localActivities = seedLocalActivitiesIfNeeded({
        users: localUsers,
        reports: localReports,
        applications: localApplications,
        jobs: localJobs,
      })
      setJobs(localJobs)
      setUsers(localUsers)
      setApplications(localApplications)
      setInterviews(localInterviews)
      setReports(localReports)
      setActivities(localActivities)
      setCounts({
        users: localUsers.length,
        jobs: localJobs.length,
        applications: localApplications.length,
        analyses: localReports.length,
      })
    }

    syncAdminData()
    const unsubscribeStore = subscribeStore(syncAdminData)
    const unsubscribeCloud = subscribeAdminData(syncAdminData)
    const refreshTimer = window.setInterval(syncAdminData, 20000)
    return () => {
      unsubscribeStore()
      unsubscribeCloud()
      window.clearInterval(refreshTimer)
    }
  }, [navigate])

  if (!authorized) return null

  async function recordHistoryActivity(action, activityType = "history") {
    try {
      const admin = getSession()
      const adminId = admin?.id || admin?.userId
      if (
        supabaseConfigured &&
        adminId &&
        !String(adminId).startsWith("usr-")
      ) {
        await createSupabaseActivity(admin, action, activityType)
      } else {
        addLocalActivity(admin, action, activityType)
      }
      return true
    } catch (error) {
      setDataError(
        `Could not record admin activity: ${error.message || "request failed"}`,
      )
      return false
    }
  }

  async function confirmUserAction() {
    if (!userActionTarget || isManagingUser) return
    const target = userActionTarget
    const targetUser = target.user
    const isProtectedUser =
      targetUser.role === "admin" ||
      String(targetUser.email || "").toLowerCase() === ADMIN_EMAIL
    if (isProtectedUser) {
      setUserActionTarget(null)
      setDataError("Admin accounts cannot be deactivated or deleted.")
      return
    }

    setIsManagingUser(true)
    setDataError("")
    const isDelete = target.type === "delete"
    const isActive = target.isActive
    const activityAction = isDelete
      ? `Admin deleted user ${targetUser.fullName}`
      : isActive
        ? `Admin activated user ${targetUser.fullName}`
        : `Admin deactivated ${targetUser.fullName}`

    try {
      if (supabaseConfigured) {
        if (isDelete) {
          await deleteSupabaseUser(targetUser.id)
        } else {
          await updateSupabaseUserActiveStatus(targetUser.id, isActive)
        }
      } else {
        const updated = isDelete
          ? deleteLocalUser(targetUser.id)
          : updateLocalUserActiveStatus(targetUser.id, isActive)
        if (!updated)
          throw new Error("The selected user account could not be found.")
      }

      if (isDelete) {
        const remainingApplications = supabaseConfigured
          ? null
          : getApplications()
        setUsers((current) =>
          current.filter((user) => user.id !== targetUser.id),
        )
        if (remainingApplications) setApplications(remainingApplications)
        setCounts((current) => ({
          ...current,
          users: Math.max(0, current.users - 1),
          ...(remainingApplications
            ? { applications: remainingApplications.length }
            : {}),
        }))
      } else {
        setUsers((current) =>
          current.map((user) =>
            user.id === targetUser.id ? { ...user, isActive } : user,
          ),
        )
      }

      setUserActionTarget(null)
      await recordHistoryActivity(activityAction, "general")
      setToastMessage(
        isDelete
          ? "User deleted successfully"
          : isActive
            ? "User activated"
            : "User deactivated",
      )
      setStatusNotice(activityAction)

      if (supabaseConfigured) {
        try {
          const data = await fetchAdminDashboardData()
          setUsers(data.users)
          setApplications(data.applications)
          setInterviews(data.interviews)
          setReports(data.reports)
          setActivities(data.activities.slice(0, 10))
          setCounts(data.counts)
        } catch (error) {
          setDataError(
            `User updated, but dashboard refresh failed: ${error.message || "request failed"}`,
          )
        }
      }
    } catch (error) {
      setDataError(
        `Could not ${
          isDelete ? "delete" : isActive ? "activate" : "deactivate"
        } user: ${error.message || "request failed"}`,
      )
    } finally {
      setIsManagingUser(false)
    }
  }

  async function updateApplicationDecision(user, applicationStatus) {
    if (busyApplicationUserId || isResettingApplicationDecisions) return
    setBusyApplicationUserId(user.id)
    setDataError("")
    try {
      if (supabaseConfigured) {
        await updateSupabaseUserApplicationStatus(user.id, applicationStatus)
      } else {
        const updated = updateLocalUserApplicationStatus(
          user.id,
          applicationStatus,
        )
        if (!updated)
          throw new Error("The selected user account could not be found.")
      }
      setUsers((current) =>
        current.map((entry) =>
          entry.id === user.id ? { ...entry, applicationStatus } : entry,
        ),
      )
      setToastMessage(
        `${user.fullName} marked ${applicationStatus.toLowerCase()}`,
      )
    } catch (error) {
      setDataError(
        `Could not update ${user.fullName}'s decision: ${error.message || "request failed"}`,
      )
    } finally {
      setBusyApplicationUserId(null)
    }
  }

  async function resetApplicationDecisions() {
    if (isResettingApplicationDecisions || busyApplicationUserId) return
    setIsResettingApplicationDecisions(true)
    setDataError("")
    try {
      if (supabaseConfigured) {
        await resetSupabaseUserApplicationStatuses()
      } else {
        resetLocalUserApplicationStatuses()
      }
      setUsers((current) =>
        current.map((user) =>
          user.role === "admin"
            ? user
            : { ...user, applicationStatus: "Pending" },
        ),
      )
      setResetApplicationDecisionsOpen(false)
      setToastMessage("All application decisions reset to Pending")
    } catch (error) {
      setDataError(
        `Could not reset application decisions: ${error.message || "request failed"}`,
      )
    } finally {
      setIsResettingApplicationDecisions(false)
    }
  }

  function openCreateModal() {
    setEditingJobId(null)
    setJobForm(EMPTY_JOB_FORM)
    setJobFormError("")
    setJobModalOpen(true)
  }

  function openEditModal(job) {
    setEditingJobId(job.id)
    setJobForm({
      title: job.title,
      company: job.company,
      location: job.location,
      jobType: job.jobType,
      salary: job.salary,
      requiredSkills: [...(job.requiredSkills || [])],
      description: job.description,
      lastDate: job.lastDate,
    })
    setJobFormError("")
    setJobModalOpen(true)
  }

  async function handleJobSubmit(event) {
    event.preventDefault()
    setJobFormError("")

    if (!jobForm.title.trim()) {
      setJobFormError("Job Title is required.")
      return
    }
    if (!jobForm.company.trim()) {
      setJobFormError("Company Name is required.")
      return
    }
    if (!jobForm.location.trim()) {
      setJobFormError("Location is required.")
      return
    }
    if (!jobForm.salary.trim()) {
      setJobFormError("Salary is required.")
      return
    }
    if (!jobForm.lastDate) {
      setJobFormError("Last Date to Apply is required.")
      return
    }
    if (jobForm.requiredSkills.length === 0) {
      setJobFormError("Select at least one required skill.")
      return
    }
    if (!jobForm.description.trim()) {
      setJobFormError("Job Description is required.")
      return
    }

    let remoteSaved = false
    try {
      if (supabaseConfigured) {
        const savedJob = editingJobId
          ? await updateSupabaseJob(editingJobId, jobForm)
          : await createSupabaseJob(jobForm)
        remoteSaved = true
        setJobs((current) =>
          editingJobId
            ? current.map((job) => (job.id === savedJob.id ? savedJob : job))
            : [savedJob, ...current],
        )
        try {
          const data = await fetchAdminDashboardData()
          setJobs(data.jobs)
          setCounts(data.counts)
        } catch (error) {
          setDataError(
            `Job saved, but dashboard refresh failed: ${error.message || "request failed"}`,
          )
        }
      } else if (editingJobId) {
        updateJob(editingJobId, jobForm)
        setJobs(getJobs())
        addLocalActivity(
          getSession(),
          `Admin edited Job Vacancy Card "${jobForm.title.trim()}"`,
          "job",
        )
      } else {
        addJob(jobForm)
        setJobs(getJobs())
        addLocalActivity(
          getSession(),
          `Admin created Job Vacancy Card "${jobForm.title.trim()}"`,
          "job",
        )
      }
      setStatusNotice(
        `${
          editingJobId ? "Updated" : "Created"
        } job card "${jobForm.title.trim()}".`,
      )
    } catch (error) {
      if (remoteSaved) {
        setDataError(
          `Job saved, but dashboard refresh failed: ${error.message || "request failed"}`,
        )
      } else {
        if (editingJobId) updateJob(editingJobId, jobForm)
        else addJob(jobForm)
        setJobs(getJobs())
        addLocalActivity(
          getSession(),
          `Admin ${
            editingJobId ? "edited" : "created"
          } Job Vacancy Card "${jobForm.title.trim()}"`,
          "job",
        )
        setDataError(
          `Supabase job save failed: ${error.message || "request failed"}. The change is temporary in this browser.`,
        )
      }
    }

    setJobModalOpen(false)
    setEditingJobId(null)
    setJobForm(EMPTY_JOB_FORM)
  }

  async function confirmDeleteJob() {
    if (!deleteTarget) return
    let remoteDeleted = false
    try {
      if (supabaseConfigured) {
        await deleteSupabaseJob(deleteTarget.id)
        remoteDeleted = true
        setJobs((current) =>
          current.filter((job) => job.id !== deleteTarget.id),
        )
        setApplications((current) =>
          current.filter((app) => app.jobId !== deleteTarget.id),
        )
        try {
          const data = await fetchAdminDashboardData()
          setJobs(data.jobs)
          setApplications(data.applications)
          setInterviews(data.interviews)
          setCounts(data.counts)
        } catch (error) {
          setDataError(
            `Job deleted, but dashboard refresh failed: ${error.message || "request failed"}`,
          )
        }
      } else {
        deleteJob(deleteTarget.id)
        setJobs(getJobs())
        setApplications(getApplications())
        addLocalActivity(
          getSession(),
          `Admin deleted Job Vacancy Card "${deleteTarget.title}"`,
          "job",
        )
      }
      setStatusNotice(`Deleted job card "${deleteTarget.title}".`)
      setDeleteTarget(null)
    } catch (error) {
      if (!remoteDeleted) {
        deleteJob(deleteTarget.id)
        setJobs(getJobs())
        setApplications(getApplications())
        addLocalActivity(
          getSession(),
          `Admin deleted Job Vacancy Card "${deleteTarget.title}"`,
          "job",
        )
        setDataError(
          `Supabase job deletion failed: ${error.message || "request failed"}. The change is temporary in this browser.`,
        )
      } else {
        setDataError(
          `Job deleted, but dashboard refresh failed: ${error.message || "request failed"}`,
        )
      }
      setDeleteTarget(null)
    }
  }

  async function confirmDeleteHistory() {
    if (!historyDeleteTarget || isDeletingHistory) return

    const target = historyDeleteTarget
    const previousReports = reports
    const previousActivities = activities
    const previousCounts = counts
    setHistoryDeleteTarget(null)
    setIsDeletingHistory(true)

    if (target.type === "analysis") {
      setReports((current) => current.filter((row) => row.id !== target.id))
      setCounts((current) => ({
        ...current,
        analyses: Math.max(0, current.analyses - 1),
      }))
    } else if (target.type === "analyses") {
      setReports([])
      setCounts((current) => ({ ...current, analyses: 0 }))
    } else if (target.type === "activity") {
      setActivities((current) =>
        current.filter((item) => item.id !== target.id),
      )
    } else {
      setActivities([])
    }

    let remoteDeleted = false
    try {
      if (supabaseConfigured) {
        if (target.type === "analysis") {
          await deleteSupabaseResumeAnalysis(target.id)
        } else if (target.type === "analyses") {
          await deleteAllSupabaseResumeAnalyses()
        } else if (target.type === "activity") {
          await deleteSupabaseActivity(target.id)
        } else {
          await deleteAllSupabaseActivities()
        }
        remoteDeleted = true
      }

      if (target.type === "analysis") {
        deleteLocalSkillReport(target.id)
      } else if (target.type === "analyses") {
        clearLocalSkillReports()
      } else if (target.type === "activity") {
        deleteLocalActivity(target.id)
      } else if (target.type === "activities") {
        clearLocalActivities()
      }
      if (target.type === "analysis" || target.type === "analyses") {
        const activityLogged = await recordHistoryActivity(
          target.type === "analysis"
            ? "Admin deleted a resume analysis history"
            : "Admin cleared all resume analysis history",
        )
        if (activityLogged) setDataError("")
      } else {
        setDataError("")
      }
      setToastMessage("Deleted successfully")
    } catch (error) {
      if (!remoteDeleted) {
        setReports(previousReports)
        setActivities(previousActivities)
        setCounts(previousCounts)
      }
      setDataError(
        remoteDeleted
          ? `History deleted from Supabase, but local cache cleanup failed: ${error.message || "request failed"}`
          : `Could not delete history: ${error.message || "request failed"}`,
      )
    } finally {
      setIsDeletingHistory(false)
    }
  }

  async function confirmDeleteApplication() {
    if (!applicationDeleteTarget || isDeletingApplication) return

    const target = applicationDeleteTarget
    const previousApplications = applications
    const previousCounts = counts
    setApplicationDeleteTarget(null)
    setIsDeletingApplication(true)

    if (target.type === "single") {
      setApplications((current) =>
        current.filter((application) => application.id !== target.id),
      )
      setCounts((current) => ({
        ...current,
        applications: Math.max(0, current.applications - 1),
      }))
    } else {
      setApplications([])
      setCounts((current) => ({ ...current, applications: 0 }))
    }

    let remoteDeleted = false
    try {
      if (supabaseConfigured) {
        if (target.type === "single") {
          await deleteSupabaseApplication(target.id)
        } else {
          await deleteAllSupabaseApplications()
        }
        remoteDeleted = true
      }

      if (target.type === "single") {
        deleteLocalApplication(target.id)
      } else {
        clearLocalApplications()
      }
      const activityLogged = await recordHistoryActivity(
        target.type === "single"
          ? "Admin deleted an application"
          : "Admin cleared all applications",
      )
      if (activityLogged) setDataError("")
      setToastMessage("Application deleted successfully")
    } catch (error) {
      if (!remoteDeleted) {
        setApplications(previousApplications)
        setCounts(previousCounts)
      }
      setDataError(
        remoteDeleted
          ? `Application deleted from Supabase, but local cache cleanup failed: ${error.message || "request failed"}`
          : `Could not delete application: ${error.message || "request failed"}`,
      )
    } finally {
      setIsDeletingApplication(false)
    }
  }

  async function handleManagerDecision(row, nextStatus) {
    await handleStatusChange(row.liveApp || row, nextStatus)
  }

  function openInterviewModal(application, interview = null) {
    setInterviewApplication(application)
    setInterviewForm(getInterviewFormValues(interview))
    setInterviewFormError("")
    setInterviewFieldErrors({})
    setInterviewModalOpen(true)
  }

  function updateInterviewField(field, value) {
    setInterviewForm((current) => ({ ...current, [field]: value }))
    setInterviewFieldErrors((current) => ({ ...current, [field]: "" }))
  }

  function getInterviewActivityMessage(action, application, scheduledAt) {
    const dateTime = formatInterviewDateTime(scheduledAt)
    const separator = dateTime.indexOf(", ")
    const date = separator >= 0 ? dateTime.slice(0, separator) : dateTime
    const time = separator >= 0 ? dateTime.slice(separator + 2) : ""
    return `Admin ${action} interview for ${application.userName} on ${date}${
      time ? ` at ${time}` : ""
    }`
  }

  async function recordInterviewActivity(action, application, scheduledAt) {
    const activityMessage = getInterviewActivityMessage(
      action,
      application,
      scheduledAt,
    )
    const candidate = { id: application.userId, fullName: application.userName }
    if (supabaseConfigured) {
      await createSupabaseActivity(candidate, activityMessage, "interview")
    } else {
      addLocalActivity(candidate, activityMessage, "interview")
    }
  }

  async function handleInterviewSubmit(event) {
    event.preventDefault()
    if (!interviewApplication || isSavingInterview) return
    const job = jobsById[interviewApplication.jobId]
    if (!job) {
      setInterviewFormError("The job for this application could not be found.")
      return
    }
    const errors = {}
    if (!interviewForm.date) errors.date = "Interview date is required."
    if (!interviewForm.time) errors.time = "Interview time is required."
    if (!interviewForm.interviewerName.trim())
      errors.interviewerName = "Interviewer name is required."
    if (!interviewForm.meetingDetails.trim()) {
      errors.meetingDetails =
        interviewForm.mode === "Online"
          ? "Meeting link is required."
          : "Location is required."
    } else if (
      interviewForm.mode === "Online" &&
      !isHttpUrl(interviewForm.meetingDetails.trim())
    ) {
      errors.meetingDetails = "Enter a valid http or https meeting link."
    }
    if (Object.keys(errors).length > 0) {
      setInterviewFieldErrors(errors)
      setInterviewFormError("")
      return
    }

    const scheduledDate = new Date(
      `${interviewForm.date}T${interviewForm.time}`,
    )
    if (!Number.isFinite(scheduledDate.getTime())) {
      setInterviewFieldErrors({ date: "Enter a valid date and time." })
      return
    }
    const scheduledAt = scheduledDate.toISOString()
    setIsSavingInterview(true)
    setInterviewFormError("")
    setInterviewFieldErrors({})
    setDataError("")
    const details = {
      scheduledAt,
      mode: interviewForm.mode,
      meetingDetails: interviewForm.meetingDetails.trim(),
      interviewerName: interviewForm.interviewerName.trim(),
      note: interviewForm.note.trim(),
    }
    let savedInterview
    try {
      savedInterview = supabaseConfigured
        ? await saveSupabaseInterview(interviewApplication, job, details)
        : saveLocalInterview(interviewApplication, job, details)
      setInterviews((current) => [
        savedInterview,
        ...current.filter(
          (item) => item.applicationId !== interviewApplication.id,
        ),
      ])
      setInterviewModalOpen(false)
      setToastMessage("Interview scheduled successfully")

      try {
        await recordInterviewActivity(
          "scheduled",
          interviewApplication,
          scheduledAt,
        )
      } catch (error) {
        setDataError(
          `Interview saved, but its activity could not be recorded: ${error.message || "request failed"}`,
        )
      }
      if (supabaseConfigured) {
        try {
          const data = await fetchAdminDashboardData()
          setActivities(data.activities.slice(0, 10))
        } catch (error) {
          setDataError(
            `Interview saved, but the activity list could not be refreshed: ${error.message || "request failed"}`,
          )
        }
      }
    } catch (error) {
      setInterviewFormError(
        `Could not save interview: ${error.message || "request failed"}`,
      )
    } finally {
      setIsSavingInterview(false)
    }
  }

  async function cancelInterview(application, interview) {
    if (busyInterviewApplicationId) return
    setBusyInterviewApplicationId(application.id)
    setDataError("")
    try {
      if (supabaseConfigured) {
        await deleteSupabaseInterview(application.id)
      } else {
        deleteLocalInterview(application.id)
      }
      setInterviews((current) =>
        current.filter((item) => item.applicationId !== application.id),
      )
      try {
        await recordInterviewActivity(
          "canceled",
          application,
          interview.scheduledAt,
        )
      } catch (error) {
        setDataError(
          `Interview canceled, but its activity could not be recorded: ${error.message || "request failed"}`,
        )
      }
      if (supabaseConfigured) {
        try {
          const data = await fetchAdminDashboardData()
          setActivities(data.activities.slice(0, 10))
        } catch (error) {
          setDataError(
            `Interview canceled, but the activity list could not be refreshed: ${error.message || "request failed"}`,
          )
        }
      }
    } catch (error) {
      setDataError(
        `Could not cancel interview: ${error.message || "request failed"}`,
      )
    } finally {
      setBusyInterviewApplicationId(null)
    }
  }

  function openInterviewResultModal(application, interview) {
    const savedResultStatus =
      interview?.resultStatus === "Pass"
        ? "Hired"
        : interview?.resultStatus === "Fail"
          ? "Rejected"
          : interview?.resultStatus
    const currentStatus =
      savedResultStatus ||
      (application.status === "Hired 🎉"
        ? "Hired"
        : application.status === "Interview Rejected"
          ? "Rejected"
          : application.status)
    setResultApplication(application)
    setResultForm({
      resultStatus: INTERVIEW_RESULT_STATUSES.includes(currentStatus)
        ? currentStatus
        : "Pending",
      score: Number.isInteger(interview?.score) ? interview.score : 75,
      feedback: interview?.feedback || "",
      nextStep: interview?.nextStep || "Offer Letter",
    })
    setResultFormError("")
    setResultModalOpen(true)
  }

  async function recordInterviewResultActivity(application, result) {
    const action = `Admin updated ${application.userName}'s application for ${application.jobTitle || jobsById[application.jobId]?.title || "a job"} to ${result.resultStatus} with interview score ${result.score}/100`
    const candidate = { id: application.userId, fullName: application.userName }
    if (supabaseConfigured) {
      await createSupabaseActivity(candidate, action, "interview")
    } else {
      addLocalActivity(candidate, action, "interview")
    }
  }

  async function handleInterviewResultSubmit(event) {
    event.preventDefault()
    if (!resultApplication || isSavingResult) return
    if (!INTERVIEW_RESULT_STATUSES.includes(resultForm.resultStatus)) {
      setResultFormError("Select a valid application result before saving.")
      return
    }
    if (
      !Number.isInteger(Number(resultForm.score)) ||
      Number(resultForm.score) < 0 ||
      Number(resultForm.score) > 100
    ) {
      setResultFormError("Select an interview score from 0 to 100.")
      return
    }

    setIsSavingResult(true)
    setResultFormError("")
    setDataError("")
    const result = {
      resultStatus: resultForm.resultStatus,
      score: Number(resultForm.score),
      feedback: resultForm.feedback.trim(),
      nextStep: resultForm.nextStep,
    }
    try {
      const savedInterview = supabaseConfigured
        ? await saveSupabaseInterviewResult(
            resultApplication,
            jobsById[resultApplication.jobId],
            result,
          )
        : updateLocalInterviewResult(
            resultApplication.id,
            result,
            resultApplication,
            jobsById[resultApplication.jobId],
          )
      if (!savedInterview)
        throw new Error("The application result could not be saved.")
      setInterviews((current) =>
        current.some((item) => item.applicationId === resultApplication.id)
          ? current.map((item) =>
              item.applicationId === resultApplication.id
                ? savedInterview
                : item,
            )
          : [savedInterview, ...current],
      )

      const nextStatus = getApplicationStatusForInterviewResult(
        result.resultStatus,
      )
      try {
        const updatedApplication = supabaseConfigured
          ? await updateSupabaseApplication(resultApplication.id, nextStatus)
          : updateApplicationStatus(resultApplication.id, nextStatus)
        if (!updatedApplication)
          throw new Error("The application could not be found.")
        setApplications((current) =>
          current.map((application) =>
            application.id === resultApplication.id
              ? { ...application, ...updatedApplication }
              : application,
          ),
        )
      } catch (error) {
        setResultFormError(
          `Result saved, but candidate status could not be updated: ${error.message || "request failed"}`,
        )
        return
      }

      try {
        await recordInterviewResultActivity(resultApplication, result)
      } catch (error) {
        setDataError(
          `Result saved, but its activity could not be recorded: ${error.message || "request failed"}`,
        )
      }

      if (supabaseConfigured) {
        try {
          const data = await fetchAdminDashboardData()
          setApplications(data.applications)
          setInterviews(data.interviews)
          setActivities(data.activities.slice(0, 10))
        } catch (error) {
          setDataError(
            `Result saved, but the activity list could not be refreshed: ${error.message || "request failed"}`,
          )
        }
      }
      setResultModalOpen(false)
      setToastMessage("Interview result saved")
    } catch (error) {
      setResultFormError(
        `Could not save interview result: ${error.message || "request failed"}`,
      )
    } finally {
      setIsSavingResult(false)
    }
  }

  async function handleStatusChange(app, nextStatus) {
    let remoteUpdated = false
    try {
      if (supabaseConfigured) {
        const updated = await updateSupabaseApplication(app.id, nextStatus)
        remoteUpdated = true
        setApplications((current) =>
          current.map((application) =>
            application.id === updated.id ? updated : application,
          ),
        )
        try {
          const data = await fetchAdminDashboardData()
          setApplications(data.applications)
          setInterviews(data.interviews)
          setActivities(data.activities)
          setCounts(data.counts)
        } catch (error) {
          setDataError(
            `Application updated, but dashboard refresh failed: ${error.message || "request failed"}`,
          )
        }
      } else {
        const updated = updateApplicationStatus(app.id, nextStatus)
        if (!updated) return
        setApplications(getApplications())
        if (app.status !== nextStatus) {
          addLocalActivity(
            getSession(),
            `Admin ${
              nextStatus === "Accepted" ? "accepted" : "rejected"
            } ${app.userName} for ${app.jobTitle || jobs.find((job) => job.id === app.jobId)?.title || "a job"}`,
            nextStatus === "Accepted" ? "accepted" : "rejected",
          )
        }
      }
      if (
        nextStatus !== "Accepted" &&
        !["Hired 🎉", "Interview Rejected", "On Hold"].includes(nextStatus)
      ) {
        const scheduled = interviews.find(
          (interview) => interview.applicationId === app.id,
        )
        if (scheduled && !scheduled.resultStatus) {
          try {
            await cancelInterview(app, scheduled)
          } catch (error) {
            setDataError(
              `Application status updated, but its interview could not be canceled: ${error.message || "request failed"}`,
            )
          }
        }
      }
      setStatusNotice(
        `Updated ${app.userName}'s application for "${app.jobTitle || jobs.find((job) => job.id === app.jobId)?.title || "Job"}" to ${nextStatus}.`,
      )
    } catch (error) {
      if (!remoteUpdated) {
        const updated = updateApplicationStatus(app.id, nextStatus)
        if (updated) {
          setApplications(getApplications())
          if (app.status !== nextStatus) {
            addLocalActivity(
              getSession(),
              `Admin ${
                nextStatus === "Accepted" ? "accepted" : "rejected"
              } ${app.userName} for ${app.jobTitle || jobs.find((job) => job.id === app.jobId)?.title || "a job"}`,
              nextStatus === "Accepted" ? "accepted" : "rejected",
            )
          }
        }
        setDataError(
          `Supabase status update failed: ${error.message || "request failed"}. The change is temporary in this browser.`,
        )
      } else {
        setDataError(
          `Application updated, but dashboard refresh failed: ${error.message || "request failed"}`,
        )
      }
    }
  }

  function getCandidateRankings(jobId) {
    return calculateCandidateRankings({
      applications,
      users,
      jobs,
      reports,
      jobId,
    })
  }

  function handleRankingJobFilterChange(event) {
    const jobId = event.target.value
    setRankingJobFilter(jobId)
    if (!hasRankedCandidates) return

    const generatedAt = new Date().toISOString()
    const results = getCandidateRankings(jobId)
    setRankingResults(results)
    if (!supabaseConfigured) {
      saveLocalCandidateRanking({ jobId, generatedAt, results })
    }
  }

  async function handleRankCandidates() {
    const generatedAt = new Date().toISOString()
    const results = getCandidateRankings(rankingJobFilter)
    setRankingResults(results)
    setHasRankedCandidates(true)
    if (!supabaseConfigured) {
      saveLocalCandidateRanking({
        jobId: rankingJobFilter,
        generatedAt,
        results,
      })
    }
    await recordHistoryActivity(
      "Admin generated AI Candidate Ranking",
      "general",
    )
    setToastMessage("AI Candidate Ranking generated")
  }

  function handleLogout() {
    clearSession()
    navigate("/admin/login")
  }

  const jobsById = jobs.reduce((acc, job) => {
    acc[job.id] = job
    return acc
  }, {})

  const applicantCountByJob = applications.reduce((acc, app) => {
    acc[app.jobId] = (acc[app.jobId] || 0) + 1
    return acc
  }, {})

  const filteredJobs = jobs.filter((job) => {
    const q = jobSearch.trim().toLowerCase()
    if (!q) return true
    return (
      job.title.toLowerCase().includes(q) ||
      job.company.toLowerCase().includes(q) ||
      job.location.toLowerCase().includes(q) ||
      job.requiredSkills.some((s) => s.toLowerCase().includes(q))
    )
  })

  const managerRows = applications
    .map((app) => ({
      id: app.id,
      user: app.userName,
      jobTitle: app.jobTitle || jobsById[app.jobId]?.title || "Removed Job",
      status: app.status || "Pending",
      liveApp: app,
    }))
    .filter(
      (row) =>
        row.liveApp.jobId &&
        row.jobTitle.trim().toLowerCase() !== "removed job",
    )

  const interviewsByApplicationId = new Map(
    interviews.map((interview) => [interview.applicationId, interview]),
  )

  function renderInterviewDate(application) {
    const interview = interviewsByApplicationId.get(application.id)
    return (
      <p className={`mt-1 text-[10px] ${t.muted}`}>
        {interview ? formatInterviewDateTime(interview.scheduledAt) : "—"}
      </p>
    )
  }

  const reportDisplayRows = reports.map((row) => {
    const owner = users.find((user) => user.id === row.user_id)
    const storedName = String(row.user_name || "").trim()
    return {
      ...row,
      displayName:
        storedName && !isPlaceholderName(storedName)
          ? storedName
          : owner?.fullName ||
            (users.length === 1 ? users[0].fullName : "Guest"),
      displayEmail:
        row.user_email ||
        owner?.email ||
        (users.length === 1 ? users[0].email : ""),
    }
  })

  const analytics = [
    {
      label: "Total Users",
      value: counts.users,
      hint: "Registered learner accounts",
      iconBg: "bg-indigo-500/15 text-indigo-400",
      cardBg: dark ? "bg-indigo-500/10" : "bg-indigo-50",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"
          />
        </svg>
      ),
    },
    {
      label: "Total Resumes Analyzed",
      value: counts.analyses,
      hint: "Saved resume analyses",
      iconBg: "bg-sky-500/15 text-sky-400",
      cardBg: dark ? "bg-sky-500/10" : "bg-sky-50",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"
          />
        </svg>
      ),
    },
    {
      label: "Total Applications",
      value: counts.applications,
      hint: "Submitted applications",
      iconBg: "bg-amber-500/15 text-amber-400",
      cardBg: dark ? "bg-amber-500/10" : "bg-amber-50",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z"
          />
        </svg>
      ),
    },
    {
      label: "Total Jobs",
      value: counts.jobs,
      hint: "Published vacancy cards",
      iconBg: "bg-emerald-500/15 text-emerald-400",
      cardBg: dark ? "bg-emerald-500/10" : "bg-emerald-50",
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.38m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0"
          />
        </svg>
      ),
    },
  ]

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase()
    if (!q) return true
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      String(u.phone || "")
        .toLowerCase()
        .includes(q) ||
      (u.skills || []).some((s) => s.toLowerCase().includes(q))
    )
  })
  const activeRankingResults = rankingResults.filter((candidate) =>
    applications.some(
      (application) => application.id === candidate.applicationId,
    ),
  )

  return (
    <PortalLayout
      dark={dark}
      setDark={setDark}
      badge="ADMIN DASHBOARD"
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
            Admin Logout
          </button>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {dataError && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 text-sm"
          >
            {dataError}. Showing locally cached data where available.
          </div>
        )}
        {/* Top Overview */}
        <section className={`rounded-2xl border p-6 sm:p-7 ${t.card}`}>
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span className="font-mono text-[10px] tracking-widest text-amber-400">
                ADMIN CONTROL CENTER
              </span>
            </div>
            <h1
              className={`font-display text-2xl sm:text-3xl font-700 ${t.heading}`}
            >
              SkillBridge Admin Dashboard
            </h1>
            <p className={`text-sm mt-1 ${t.muted}`}>
              Create, edit, and delete job vacancy cards, and inspect all
              registered users.
            </p>
          </div>

          <div
            className={`mt-6 pt-5 border-t flex flex-wrap items-center justify-between gap-4 ${t.border}`}
          >
            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Admin sections"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === "overview"}
                onClick={() => setActiveSection("overview")}
                className={`px-4 py-2 rounded-xl text-sm font-display font-600 border transition-colors ${
                  activeSection === "overview"
                    ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-400"
                    : `${t.border} ${t.muted} hover:text-indigo-400`
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === "jobs"}
                onClick={() => setActiveSection("jobs")}
                className={`px-4 py-2 rounded-xl text-sm font-display font-600 border transition-colors ${
                  activeSection === "jobs"
                    ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-400"
                    : `${t.border} ${t.muted} hover:text-indigo-400`
                }`}
              >
                Job Vacancy Cards ({jobs.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === "applications"}
                onClick={() => setActiveSection("applications")}
                className={`px-4 py-2 rounded-xl text-sm font-display font-600 border transition-colors ${
                  activeSection === "applications"
                    ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-400"
                    : `${t.border} ${t.muted} hover:text-indigo-400`
                }`}
              >
                Applications ({applications.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === "users"}
                onClick={() => setActiveSection("users")}
                className={`px-4 py-2 rounded-xl text-sm font-display font-600 border transition-colors ${
                  activeSection === "users"
                    ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-400"
                    : `${t.border} ${t.muted} hover:text-indigo-400`
                }`}
              >
                Registered Users ({users.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeSection === "ranking"}
                onClick={() => setActiveSection("ranking")}
                className={`px-4 py-2 rounded-xl text-sm font-display font-600 border transition-colors ${
                  activeSection === "ranking"
                    ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-400"
                    : `${t.border} ${t.muted} hover:text-indigo-400`
                }`}
              >
                AI Candidate Ranking
              </button>
            </div>

            {activeSection === "jobs" && (
              <button
                type="button"
                onClick={openCreateModal}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-display font-600 text-sm transition-all glow-primary"
              >
                + Create Job Card
              </button>
            )}
          </div>
        </section>

        {statusNotice && (
          <div
            role="status"
            className="px-4 py-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-sm flex items-center justify-between gap-4"
          >
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice("")}
              className="text-xs font-mono opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeSection === "overview" && (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {analytics.map((card) => (
                <article
                  key={card.label}
                  className={`rounded-2xl border p-5 shadow-md ${t.card} ${card.cardBg}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`font-mono text-[10px] tracking-wide uppercase ${t.muted}`}
                    >
                      {card.label}
                    </div>
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                    >
                      {card.icon}
                    </span>
                  </div>
                  <div
                    className={`font-display text-3xl sm:text-4xl font-700 mt-4 ${t.heading}`}
                  >
                    {card.value}
                  </div>
                  <p className={`text-xs mt-1 ${t.muted}`}>{card.hint}</p>
                </article>
              ))}
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.7fr)_minmax(240px,0.85fr)] gap-6 items-start">
              <div className="space-y-6 min-w-0">
                <div
                  className={`rounded-2xl border shadow-md overflow-hidden ${t.card}`}
                >
                  <div className="px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                      <h2
                        className={`font-display text-lg sm:text-xl font-600 ${t.heading}`}
                      >
                        Resume Analyses
                      </h2>
                      <p className={`text-sm mt-1 ${t.muted}`}>
                        Saved analysis results only; resume text and contact
                        details are not stored.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setHistoryDeleteTarget({ type: "analyses" })
                      }
                      disabled={reports.length === 0 || isDeletingHistory}
                      className="shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Clear All History
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[720px]">
                      <thead>
                        <tr
                          className={`border-y text-xs font-mono uppercase ${t.border} ${t.muted}`}
                        >
                          <th className="py-3.5 px-5">User Name</th>
                          <th className="py-3.5 px-5">Role</th>
                          <th className="py-3.5 px-5">Match %</th>
                          <th className="py-3.5 px-5">Missing Skills</th>
                          <th className="py-3.5 px-5">Action</th>
                        </tr>
                      </thead>
                      <tbody
                        className={`divide-y text-sm ${
                          dark ? "divide-[#1e2a4a]" : "divide-slate-200"
                        }`}
                      >
                        {reportDisplayRows.map((row) => (
                          <tr
                            key={row.id}
                            className={
                              dark
                                ? "hover:bg-white/[0.02]"
                                : "hover:bg-slate-50"
                            }
                          >
                            <td className="py-4 px-5 whitespace-nowrap">
                              <div className={`font-medium ${t.heading}`}>
                                {row.displayName}
                              </div>
                              {row.displayEmail && (
                                <div className={`mt-0.5 text-xs ${t.muted}`}>
                                  {row.displayEmail}
                                </div>
                              )}
                            </td>
                            <td
                              className={`py-4 px-5 whitespace-nowrap ${t.body}`}
                            >
                              {row.target_role}
                            </td>
                            <td className="py-4 px-5 whitespace-nowrap">
                              <span
                                className={`font-display font-700 text-base ${
                                  row.match_percent >= 70
                                    ? "text-emerald-400"
                                    : "text-amber-400"
                                }`}
                              >
                                {row.match_percent}%
                              </span>
                            </td>
                            <td className="py-4 px-5">
                              <div className="flex flex-wrap gap-1.5">
                                {(row.missing_skills || []).map((skill) => (
                                  <span
                                    key={skill}
                                    className="text-xs px-2.5 py-0.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-400"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="py-4 px-5">
                              <button
                                type="button"
                                onClick={() =>
                                  setHistoryDeleteTarget({
                                    type: "analysis",
                                    id: row.id,
                                  })
                                }
                                disabled={isDeletingHistory}
                                aria-label={`Delete analysis for ${row.user_name || "Guest"}`}
                                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <svg
                                  viewBox="0 0 24 24"
                                  className="h-4 w-4"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  aria-hidden="true"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M3 6h18m-2 0-.9 14.1a2 2 0 0 1-2 1.9H7.9a2 2 0 0 1-2-1.9L5 6m4 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-5 4v7m4-7v7"
                                  />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        ))}
                        {reports.length === 0 && (
                          <tr>
                            <td
                              colSpan="5"
                              className={`py-8 px-5 text-center ${t.muted}`}
                            >
                              No data yet
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div
                  className={`rounded-2xl border shadow-md overflow-hidden ${t.card}`}
                >
                  <div className="px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2
                        className={`font-display text-lg sm:text-xl font-600 ${t.heading}`}
                      >
                        Applications Manager
                      </h2>
                      <p className={`text-sm mt-1 ${t.muted}`}>
                        Accept turns a row green. Reject turns it red. Pending
                        stays yellow.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setResetApplicationDecisionsOpen(true)}
                      disabled={
                        users.length === 0 ||
                        isResettingApplicationDecisions ||
                        Boolean(busyApplicationUserId)
                      }
                      className="shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[680px]">
                      <thead>
                        <tr
                          className={`border-y text-xs font-mono uppercase ${t.border} ${t.muted}`}
                        >
                          <th className="py-3.5 px-5">User</th>
                          <th className="py-3.5 px-5">Registered Date</th>
                          <th className="py-3.5 px-5">Status</th>
                          <th className="py-3.5 px-5">Decision</th>
                        </tr>
                      </thead>
                      <tbody
                        className={`divide-y text-sm ${
                          dark ? "divide-[#1e2a4a]" : "divide-slate-200"
                        }`}
                      >
                        {users.map((user) => {
                          const decision = user.applicationStatus || "Pending"
                          const rowTone =
                            decision === "Accepted"
                              ? "bg-emerald-500/[0.06]"
                              : decision === "Rejected"
                                ? "bg-red-500/[0.06]"
                                : "bg-amber-500/[0.04]"
                          const badgeTone =
                            decision === "Accepted"
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                              : decision === "Rejected"
                                ? "border-red-500/30 bg-red-500/10 text-red-400"
                                : "border-amber-500/30 bg-amber-500/10 text-amber-400"
                          const decisionBusy =
                            isResettingApplicationDecisions ||
                            Boolean(busyApplicationUserId)
                          return (
                            <tr
                              key={user.id}
                              className={`${rowTone} transition-colors`}
                            >
                              <td
                                className={`py-4 px-5 font-bold whitespace-nowrap ${t.heading}`}
                              >
                                {user.fullName}
                              </td>
                              <td
                                className={`py-4 px-5 whitespace-nowrap ${t.body}`}
                              >
                                {formatRegistrationDate(user.createdAt)}
                              </td>
                              <td className="py-4 px-5 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeTone}`}
                                >
                                  {decision}
                                </span>
                              </td>
                              <td className="py-4 px-5 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateApplicationDecision(
                                        user,
                                        "Accepted",
                                      )
                                    }
                                    disabled={decisionBusy}
                                    aria-pressed={decision === "Accepted"}
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateApplicationDecision(
                                        user,
                                        "Rejected",
                                      )
                                    }
                                    disabled={decisionBusy}
                                    aria-pressed={decision === "Rejected"}
                                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setUserActionTarget({
                                        type: "delete",
                                        user,
                                      })
                                    }
                                    disabled={decisionBusy || isManagingUser}
                                    aria-label={`Delete ${user.fullName}`}
                                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                                  >
                                    <svg
                                      viewBox="0 0 24 24"
                                      className="h-4 w-4"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="1.8"
                                      aria-hidden="true"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M3 6h18m-2 0-1 14H6L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m-7 4v7m4-7v7"
                                      />
                                    </svg>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                        {users.length === 0 && (
                          <tr>
                            <td
                              colSpan="4"
                              className={`py-8 px-5 text-center ${t.muted}`}
                            >
                              No registered users yet
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <aside
                className={`rounded-2xl border p-5 sm:p-6 shadow-md ${t.card}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className={`font-display text-lg font-600 ${t.heading}`}>
                    Recent Activity
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setHistoryDeleteTarget({ type: "activities" })
                    }
                    disabled={isDeletingHistory}
                    className="shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Clear All
                  </button>
                </div>
                <p className={`text-sm mt-1 mb-5 ${t.muted}`}>
                  Latest actions across SkillBridge.
                </p>
                <ul className="space-y-3">
                  {activities.map((item) => (
                    <li
                      key={item.id}
                      className={`rounded-xl border px-3.5 py-3 flex items-start gap-3 ${t.subtleBox}`}
                    >
                      <ActivityIcon type={getActivityType(item)} />
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm leading-snug ${t.heading}`}>
                          {formatActivityMessage(item, users, reports)}
                        </p>
                        <p className={`text-xs mt-1 ${t.muted}`}>
                          {formatActivityTime(item.created_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setHistoryDeleteTarget({
                            type: "activity",
                            id: item.id,
                          })
                        }
                        disabled={isDeletingHistory}
                        aria-label="Delete activity"
                        className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3 6h18m-2 0-.9 14.1a2 2 0 0 1-2 1.9H7.9a2 2 0 0 1-2-1.9L5 6m4 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-5 4v7m4-7v7"
                          />
                        </svg>
                      </button>
                    </li>
                  ))}
                  {activities.length === 0 && (
                    <li
                      className={`rounded-xl border px-3.5 py-3 text-sm ${t.muted} ${t.subtleBox}`}
                    >
                      No data yet
                    </li>
                  )}
                </ul>
              </aside>
            </section>
          </>
        )}

        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 rounded-xl border border-emerald-500/30 bg-[#0d172b] px-4 py-3 text-sm font-medium text-emerald-400 shadow-xl"
          >
            {toastMessage}
          </div>
        )}

        {/* JOB CARDS MANAGEMENT */}
        {activeSection === "jobs" && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className={`font-display text-xl font-600 ${t.heading}`}>
                All Job Vacancy Cards
              </h2>
              <search className="w-full sm:w-80">
                <input
                  type="search"
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  placeholder="Filter jobs by title, company, skill..."
                  aria-label="Filter job vacancy cards"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-colors ${t.input}`}
                />
              </search>
            </div>

            {filteredJobs.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredJobs.map((job) => {
                  const expired = isDeadlineExpired(job.lastDate)
                  const applicantCount = applicantCountByJob[job.id] || 0

                  return (
                    <article
                      key={job.id}
                      className={`rounded-2xl border p-6 flex flex-col justify-between ${t.card}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span
                            className={`font-mono text-[10px] px-2.5 py-0.5 rounded-full border ${
                              JOB_TYPE_BADGES[job.jobType] ||
                              "text-indigo-400 bg-indigo-500/10 border-indigo-500/30"
                            }`}
                          >
                            {job.jobType}
                          </span>
                          <span className={`font-mono text-[10px] ${t.muted}`}>
                            {applicantCount} applicant
                            {applicantCount === 1 ? "" : "s"}
                          </span>
                        </div>

                        <h3
                          className={`font-display text-lg font-700 mb-1 ${t.heading}`}
                        >
                          {job.title}
                        </h3>
                        <p className={`text-sm font-medium mb-3 ${t.body}`}>
                          {job.company} ·{" "}
                          <span className={t.muted}>{job.location}</span>
                        </p>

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
                              LAST DATE
                            </div>
                            <div
                              className={`font-medium mt-0.5 ${
                                expired ? "text-red-400" : t.heading
                              }`}
                            >
                              {formatDisplayDate(job.lastDate)}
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
                            {job.requiredSkills.map((skill) => (
                              <span
                                key={skill}
                                className="text-xs px-2.5 py-0.5 rounded-md border border-indigo-500/30 bg-indigo-500/10 text-indigo-400"
                              >
                                {skill}
                              </span>
                            ))}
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
                          onClick={() => openEditModal(job)}
                          className={`flex-1 py-2 px-3 rounded-xl border text-xs font-medium transition-colors ${t.outlineBtn}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(job)}
                          className="flex-1 py-2 px-3 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className={`rounded-2xl border p-12 text-center ${t.card}`}>
                <h3
                  className={`font-display text-lg font-600 mb-2 ${t.heading}`}
                >
                  No job vacancy cards yet
                </h3>
                <p className={`text-sm mb-5 ${t.muted}`}>
                  Create your first job card so registered users can discover
                  skill-matched opportunities.
                </p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-display font-600 text-sm transition-colors"
                >
                  + Create Job Card
                </button>
              </div>
            )}
          </section>
        )}

        {/* JOB APPLICATIONS STATUS MANAGEMENT */}
        {activeSection === "applications" && (
          <section className="space-y-5">
            <div>
              <h2 className={`font-display text-xl font-600 ${t.heading}`}>
                Candidate Applications
              </h2>
              <p className={`text-sm ${t.muted}`}>
                Update application statuses here — changes sync automatically to
                the candidate&apos;s User Dashboard.
              </p>
            </div>

            {applications.length > 0 ? (
              <div className={`rounded-2xl border overflow-hidden ${t.card}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr
                        className={`border-b text-xs font-mono uppercase ${t.border} ${t.muted}`}
                      >
                        <th className="py-3.5 px-5">Candidate</th>
                        <th className="py-3.5 px-5">Job Role</th>
                        <th className="py-3.5 px-5">Applied On</th>
                        <th className="py-3.5 px-5">Status</th>
                        <th className="py-3.5 px-5">Actions</th>
                      </tr>
                    </thead>
                    <tbody
                      className={`divide-y text-sm ${
                        dark ? "divide-[#1e2a4a]" : "divide-slate-200"
                      }`}
                    >
                      {applications.map((app) => {
                        const job = jobsById[app.jobId]
                        const status = app.status || "Pending"
                        const appliedDate = app.appliedAt
                          ? new Date(app.appliedAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "—"

                        return (
                          <tr
                            key={app.id}
                            className={
                              dark
                                ? "hover:bg-white/[0.02]"
                                : "hover:bg-slate-50"
                            }
                          >
                            <td className="py-4 px-5 whitespace-nowrap">
                              <div className={`font-medium ${t.heading}`}>
                                {app.userName}
                              </div>
                              <div className={`text-xs ${t.muted}`}>
                                {app.userEmail}
                              </div>
                            </td>
                            <td className="py-4 px-5 whitespace-nowrap">
                              <div className={`font-medium ${t.heading}`}>
                                {job?.title || "Removed Job"}
                              </div>
                              <div className={`text-xs ${t.muted}`}>
                                {job?.company || "—"}
                              </div>
                            </td>
                            <td
                              className={`py-4 px-5 whitespace-nowrap font-mono text-xs ${t.body}`}
                            >
                              {appliedDate}
                            </td>
                            <td className="py-4 px-5 whitespace-nowrap">
                              <span
                                className={`font-mono text-[10px] px-2.5 py-1 rounded-full border ${
                                  APPLICATION_STATUS_BADGES[status] ||
                                  APPLICATION_STATUS_BADGES.Pending
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                            <td className="py-4 px-5 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openInterviewResultModal(
                                      app,
                                      interviewsByApplicationId.get(app.id) ||
                                        null,
                                    )
                                  }
                                  aria-label={`Update result for ${app.userName} - ${app.jobTitle || job?.title || "Job"}`}
                                  className="rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-2 text-xs font-semibold text-violet-200 transition-colors hover:border-violet-300/50 hover:bg-violet-500/20"
                                >
                                  Update / Result
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openInterviewModal(
                                      app,
                                      interviewsByApplicationId.get(app.id) ||
                                        null,
                                    )
                                  }
                                  aria-label={`${
                                    interviewsByApplicationId.has(app.id)
                                      ? "Edit scheduled interview for"
                                      : "Schedule interview for"
                                  } ${app.userName}`}
                                  title={
                                    interviewsByApplicationId.has(app.id)
                                      ? "Edit scheduled interview"
                                      : "Schedule interview"
                                  }
                                  className="rounded-lg p-2 text-sky-300 transition-colors hover:bg-sky-500/10 hover:text-sky-200"
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    className="h-4 w-4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    aria-hidden="true"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 10h2m4 0h2m-8 4h2"
                                    />
                                  </svg>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setApplicationDeleteTarget({
                                      type: "single",
                                      id: app.id,
                                    })
                                  }
                                  disabled={isDeletingApplication}
                                  aria-label={`Delete application for ${app.userName}`}
                                  title="Delete application"
                                  className="rounded-lg p-2 text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    className="h-4 w-4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    aria-hidden="true"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M3 6h18m-2 0-1 14H6L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m-7 4v7m4-7v7"
                                    />
                                  </svg>
                                </button>
                              </div>
                              {renderInterviewDate(app)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className={`rounded-2xl border p-12 text-center ${t.card}`}>
                <div className="text-3xl mb-3">📋</div>
                <h3
                  className={`font-display text-lg font-600 mb-2 ${t.heading}`}
                >
                  No applications submitted yet
                </h3>
                <p className={`text-sm ${t.muted}`}>
                  When users apply to job vacancies from their dashboard, you
                  can review and update their status here.
                </p>
              </div>
            )}
          </section>
        )}

        {activeSection === "ranking" && (
          <section className="space-y-5">
            <div className={`rounded-2xl border p-5 sm:p-6 ${t.card}`}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className={`font-display text-xl font-600 ${t.heading}`}>
                    AI Candidate Ranking
                  </h2>
                  <p className={`mt-1 text-sm ${t.muted}`}>
                    Powered by Weighted Scoring Algorithm
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="ranking-job-filter"
                    className={`text-sm ${t.muted}`}
                  >
                    Job
                  </label>
                  <select
                    id="ranking-job-filter"
                    value={rankingJobFilter}
                    onChange={handleRankingJobFilterChange}
                    className={`min-w-52 rounded-xl border px-3 py-2.5 text-sm outline-none ${t.input}`}
                  >
                    <option value="all">All Jobs</option>
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleRankCandidates}
                    className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-display font-600 text-white transition-colors hover:bg-indigo-500"
                  >
                    AI Rank Candidates
                  </button>
                </div>
              </div>
            </div>

            {hasRankedCandidates && activeRankingResults.length > 0 ? (
              <div className={`rounded-2xl border overflow-hidden ${t.card}`}>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1250px] border-collapse text-left">
                    <thead>
                      <tr
                        className={`border-b text-xs font-mono uppercase ${t.border} ${t.muted}`}
                      >
                        <th className="px-4 py-3.5">Rank</th>
                        <th className="px-4 py-3.5">Candidate</th>
                        <th className="px-4 py-3.5">Job</th>
                        <th className="px-4 py-3.5">Resume Match</th>
                        <th className="px-4 py-3.5">Skills Matched</th>
                        <th className="px-4 py-3.5">Roadmap</th>
                        <th className="px-4 py-3.5">Interview</th>
                        <th className="px-4 py-3.5">AI Score</th>
                        <th className="px-4 py-3.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody
                      className={`divide-y text-sm ${
                        dark ? "divide-[#1e2a4a]" : "divide-slate-200"
                      }`}
                    >
                      {activeRankingResults.map((candidate) => {
                        const liveApplication = applications.find(
                          (application) =>
                            application.id === candidate.applicationId,
                        )
                        const status =
                          liveApplication?.status || candidate.status
                        return (
                          <tr
                            key={candidate.applicationId}
                            className={
                              dark
                                ? "hover:bg-white/[0.02]"
                                : "hover:bg-slate-50"
                            }
                          >
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className={`font-semibold ${t.heading}`}>
                                Rank {candidate.rank}
                              </div>
                              {candidate.rank === 1 && (
                                <span className="mt-1 inline-flex items-center rounded-full border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                  ⭐ Top Candidate
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <div className={`font-medium ${t.heading}`}>
                                {candidate.userName}
                              </div>
                              {candidate.userEmail && (
                                <div className={`mt-0.5 text-xs ${t.muted}`}>
                                  {candidate.userEmail}
                                </div>
                              )}
                            </td>
                            <td className={`px-4 py-4 ${t.body}`}>
                              {candidate.jobTitle}
                            </td>
                            <td
                              className={`px-4 py-4 whitespace-nowrap ${t.body}`}
                            >
                              {candidate.resumeMatch.toFixed(1)}%
                            </td>
                            <td
                              className={`px-4 py-4 whitespace-nowrap ${t.body}`}
                            >
                              {candidate.matchedSkills.length}/
                              {candidate.requiredSkillCount}
                              <span className={`ml-1 text-xs ${t.muted}`}>
                                ({candidate.skillsMatchedPercent.toFixed(1)}%)
                              </span>
                            </td>
                            <td
                              className={`px-4 py-4 whitespace-nowrap ${t.body}`}
                            >
                              {candidate.roadmapProgress.toFixed(1)}%
                            </td>
                            <td
                              className={`px-4 py-4 whitespace-nowrap ${t.body}`}
                            >
                              {candidate.interviewScore.toFixed(1)}%
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setScoreBreakdownTarget(candidate)
                                }
                                aria-label={`View AI score breakdown for ${candidate.userName}`}
                                className="font-display font-700 text-indigo-400 transition-colors hover:text-indigo-300"
                              >
                                {candidate.aiScore.toFixed(1)}/100
                              </button>
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    liveApplication &&
                                    handleManagerDecision(
                                      liveApplication,
                                      "Accepted",
                                    )
                                  }
                                  disabled={
                                    !liveApplication || status === "Accepted"
                                  }
                                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-400 transition-colors hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    liveApplication &&
                                    handleManagerDecision(
                                      liveApplication,
                                      "Rejected",
                                    )
                                  }
                                  disabled={
                                    !liveApplication || status === "Rejected"
                                  }
                                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRankingProfileTarget(candidate)
                                  }
                                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${t.outlineBtn}`}
                                >
                                  View Profile
                                </button>
                              </div>
                              <div className={`mt-1 text-[10px] ${t.muted}`}>
                                Application: {status}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className={`rounded-2xl border p-10 text-center ${t.card}`}>
                <h3
                  className={`font-display text-lg font-600 mb-2 ${t.heading}`}
                >
                  {hasRankedCandidates
                    ? "No applicants found for this job"
                    : "Ready to rank applicants"}
                </h3>
                <p className={`text-sm ${t.muted}`}>
                  {hasRankedCandidates
                    ? "Choose another job or view all jobs to see available applicants."
                    : "Select a job filter and choose AI Rank Candidates to calculate candidate scores."}
                </p>
              </div>
            )}
          </section>
        )}

        {/* REGISTERED USERS LIST */}
        {activeSection === "users" && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className={`font-display text-xl font-600 ${t.heading}`}>
                  Registered Users
                </h2>
                <p className={`text-sm ${t.muted}`}>
                  New sign-ups appear here automatically.
                </p>
              </div>
              <search className="w-full sm:w-80">
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search by name, email, or skill..."
                  aria-label="Search registered users"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-colors ${t.input}`}
                />
              </search>
            </div>

            {filteredUsers.length > 0 ? (
              <div className={`rounded-2xl border overflow-hidden ${t.card}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[860px]">
                    <thead>
                      <tr
                        className={`border-b text-xs font-mono uppercase ${t.border} ${t.muted}`}
                      >
                        <th className="py-3.5 px-5">Name</th>
                        <th className="py-3.5 px-5">Email</th>
                        <th className="py-3.5 px-5">Skills</th>
                        <th className="py-3.5 px-5">Status</th>
                        <th className="py-3.5 px-5">Action</th>
                      </tr>
                    </thead>
                    <tbody
                      className={`divide-y text-sm ${
                        dark ? "divide-[#1e2a4a]" : "divide-slate-200"
                      }`}
                    >
                      {filteredUsers.map((user) => (
                        <tr
                          key={user.id}
                          className={
                            dark ? "hover:bg-white/[0.02]" : "hover:bg-slate-50"
                          }
                        >
                          <td
                            className={`py-4 px-5 font-medium whitespace-nowrap ${t.heading}`}
                          >
                            {user.fullName}
                          </td>
                          <td
                            className={`py-4 px-5 whitespace-nowrap ${t.body}`}
                          >
                            {user.email}
                          </td>
                          <td className="py-4 px-5">
                            <div className="flex flex-wrap gap-1.5 min-w-48">
                              {(user.skills || []).map((skill) => (
                                <span
                                  key={skill}
                                  className="text-xs px-2.5 py-0.5 rounded-md border border-sky-500/30 bg-sky-500/10 text-sky-400"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
                                user.isActive === false
                                  ? "border-red-500/30 bg-red-500/10 text-red-400"
                                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                              }`}
                            >
                              {user.isActive === false
                                ? "Deactivated"
                                : "Active"}
                            </span>
                          </td>
                          <td className="py-4 px-5 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setUserActionTarget({
                                    type: "status",
                                    user,
                                    isActive: user.isActive === false,
                                  })
                                }
                                disabled={
                                  isManagingUser ||
                                  user.role === "admin" ||
                                  String(user.email || "").toLowerCase() ===
                                    ADMIN_EMAIL
                                }
                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                                  user.isActive === false
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                                    : "border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                                }`}
                              >
                                {user.isActive === false
                                  ? "Activate"
                                  : "Deactivate"}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setUserActionTarget({ type: "delete", user })
                                }
                                disabled={
                                  isManagingUser ||
                                  user.role === "admin" ||
                                  String(user.email || "").toLowerCase() ===
                                    ADMIN_EMAIL
                                }
                                aria-label={`Delete ${user.fullName}`}
                                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <svg
                                  viewBox="0 0 24 24"
                                  className="h-4 w-4"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  aria-hidden="true"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M3 6h18m-2 0-1 14H6L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m-7 4v7m4-7v7"
                                  />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className={`rounded-2xl border p-12 text-center ${t.card}`}>
                <div className="text-3xl mb-3">👥</div>
                <h3
                  className={`font-display text-lg font-600 mb-2 ${t.heading}`}
                >
                  {users.length === 0
                    ? "No registered users yet"
                    : "No users match your search"}
                </h3>
                <p className={`text-sm ${t.muted}`}>
                  {users.length === 0
                    ? "When users sign up on /signup, their profile details and skills will automatically appear here."
                    : "Try clearing or changing your search query."}
                </p>
              </div>
            )}
          </section>
        )}
      </div>

      <NativeDialog
        open={resultModalOpen}
        onClose={() => {
          setResultModalOpen(false)
          setResultApplication(null)
        }}
        labelledBy="admin-interview-result-title"
        closedBy="any"
      >
        <div
          style={{ width: "min(520px, calc(100vw - 32px))" }}
          className="overflow-hidden rounded-[20px] border border-[#263557] bg-[#0f172a] text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#263557] px-6 pb-5 pt-6">
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-violet-400">
                INTERVIEW RESULT
              </div>
              <div className="mt-4 flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-violet-400/30 bg-gradient-to-br from-violet-500/25 to-indigo-500/20 font-display text-sm font-700 text-violet-200">
                  {getCandidateInitials(resultApplication?.userName)}
                </div>
                <div className="min-w-0">
                  <h1
                    id="admin-interview-result-title"
                    className="truncate font-display text-lg font-700 text-white"
                  >
                    {resultApplication?.userName || "Candidate"}
                  </h1>
                  <p className="mt-0.5 truncate text-sm text-slate-400">
                    {resultApplication?.jobTitle ||
                      (resultApplication &&
                        jobsById[resultApplication.jobId]?.title) ||
                      "Job"}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setResultModalOpen(false)}
              aria-label="Close interview result form"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#33415f] text-slate-400 transition-colors hover:border-violet-400/50 hover:bg-violet-500/10 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m6 6 12 12M18 6 6 18"
                />
              </svg>
            </button>
          </div>

          <form
            onSubmit={handleInterviewResultSubmit}
            noValidate
            className="max-h-[78vh] space-y-5 overflow-y-auto px-6 py-5"
          >
            {resultFormError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                {resultFormError}
              </div>
            )}
            <fieldset>
              <legend className="mb-3 text-sm font-semibold text-slate-200">
                Interview Result
              </legend>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {[
                  {
                    value: "Pending",
                    icon: "…",
                    selected:
                      "border-amber-400/60 bg-amber-500/15 text-amber-100",
                  },
                  {
                    value: "Shortlisted",
                    icon: "↗",
                    selected: "border-sky-400/60 bg-sky-500/15 text-sky-100",
                  },
                  {
                    value: "Accepted",
                    icon: "✓",
                    selected:
                      "border-emerald-400/60 bg-emerald-500/15 text-emerald-200",
                  },
                  {
                    value: "Rejected",
                    icon: "×",
                    selected: "border-rose-400/60 bg-rose-500/15 text-rose-200",
                  },
                  {
                    value: "Hired",
                    icon: "★",
                    selected:
                      "border-emerald-300/60 bg-emerald-400/15 text-emerald-100",
                  },
                  {
                    value: "On Hold",
                    icon: "Ⅱ",
                    selected:
                      "border-amber-300/60 bg-amber-400/15 text-amber-100",
                  },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={resultForm.resultStatus === option.value}
                    onClick={() => {
                      setResultForm((current) => ({
                        ...current,
                        resultStatus: option.value,
                      }))
                      setResultFormError("")
                    }}
                    className={`flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-colors ${
                      resultForm.resultStatus === option.value
                        ? option.selected
                        : "border-[#33415f] bg-[#0a1120] text-slate-400 hover:border-slate-500 hover:text-slate-200"
                    }`}
                  >
                    <span className="text-xl leading-none" aria-hidden="true">
                      {option.icon}
                    </span>
                    {option.value}
                  </button>
                ))}
              </div>
            </fieldset>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="interview-result-score"
                  className="text-sm font-semibold text-slate-200"
                >
                  Interview Score
                </label>
                <span className="rounded-lg border border-violet-400/25 bg-violet-400/10 px-2.5 py-1 font-mono text-sm font-bold text-violet-200">
                  {resultForm.score}/100
                </span>
              </div>
              <input
                id="interview-result-score"
                type="range"
                min="0"
                max="100"
                step="1"
                value={resultForm.score}
                onChange={(event) =>
                  setResultForm((current) => ({
                    ...current,
                    score: Number(event.target.value),
                  }))
                }
                className="h-2 w-full cursor-pointer accent-violet-500"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-500">
                <span>0</span>
                <span>100</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="interview-result-feedback"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                Feedback
              </label>
              <textarea
                id="interview-result-feedback"
                rows="4"
                value={resultForm.feedback}
                onChange={(event) =>
                  setResultForm((current) => ({
                    ...current,
                    feedback: event.target.value,
                  }))
                }
                placeholder="Share constructive feedback with the candidate..."
                className="min-h-24 w-full resize-y rounded-xl border border-[#2b3958] bg-[#0a1120] px-3.5 py-3 text-sm leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="interview-result-next-step"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                Next Step
              </label>
              <select
                id="interview-result-next-step"
                value={resultForm.nextStep}
                onChange={(event) =>
                  setResultForm((current) => ({
                    ...current,
                    nextStep: event.target.value,
                  }))
                }
                className="h-12 w-full rounded-xl border border-[#2b3958] bg-[#0a1120] px-3.5 text-sm text-slate-100 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              >
                <option value="Offer Letter">Offer Letter</option>
                <option value="Final Round">Final Round</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#263557] pt-5">
              <button
                type="button"
                onClick={() => setResultModalOpen(false)}
                disabled={isSavingResult}
                className="h-11 rounded-xl border border-[#3a4865] px-5 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isSavingResult}
                className="h-11 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingResult ? "Saving..." : "Save Result"}
              </button>
            </div>
          </form>
        </div>
      </NativeDialog>

      <NativeDialog
        open={interviewModalOpen}
        onClose={() => {
          setInterviewModalOpen(false)
          setInterviewApplication(null)
        }}
        labelledBy="admin-interview-modal-title"
        closedBy="any"
      >
        <div
          style={{ width: "min(520px, calc(100vw - 32px))" }}
          className="overflow-hidden rounded-[20px] border border-[#263557] bg-[#0f172a] text-slate-100 shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#263557] px-6 pb-5 pt-6">
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-semibold tracking-[0.18em] text-violet-400">
                SCHEDULE INTERVIEW
              </div>
              <div className="mt-4 flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-violet-400/30 bg-gradient-to-br from-violet-500/25 to-indigo-500/20 font-display text-sm font-700 text-violet-200">
                  {getCandidateInitials(interviewApplication?.userName)}
                </div>
                <div className="min-w-0">
                  <h1
                    id="admin-interview-modal-title"
                    className="truncate font-display text-lg font-700 text-white"
                  >
                    {interviewApplication?.userName || "Candidate"}
                  </h1>
                  <p className="mt-0.5 truncate text-sm text-slate-400">
                    {interviewApplication
                      ? interviewApplication.jobTitle ||
                        jobsById[interviewApplication.jobId]?.title ||
                        "Job"
                      : "Job"}
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInterviewModalOpen(false)}
              aria-label="Close interview form"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#33415f] text-slate-400 transition-colors hover:border-violet-400/50 hover:bg-violet-500/10 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m6 6 12 12M18 6 6 18"
                />
              </svg>
            </button>
          </div>

          <form
            onSubmit={handleInterviewSubmit}
            noValidate
            className="max-h-[78vh] space-y-5 overflow-y-auto px-6 py-5"
          >
            {interviewFormError && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                {interviewFormError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label
                  htmlFor="interview-date"
                  className="mb-2 block text-xs font-semibold text-slate-300"
                >
                  Interview Date
                </label>
                <div className="relative">
                  <svg
                    viewBox="0 0 24 24"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M7.5 3.75v3m9-3v3m-12 3h15m-14.25-4.5h12.5A1.75 1.75 0 0 1 19.5 7v11.25A1.75 1.75 0 0 1 17.75 20h-11.5A1.75 1.75 0 0 1 4.5 18.25V7a1.75 1.75 0 0 1 1.75-1.75Z"
                    />
                  </svg>
                  <input
                    id="interview-date"
                    type="date"
                    required
                    value={interviewForm.date}
                    onChange={(event) =>
                      updateInterviewField("date", event.target.value)
                    }
                    aria-invalid={Boolean(interviewFieldErrors.date)}
                    className="h-12 w-full min-w-0 rounded-xl border border-[#2b3958] bg-[#0a1120] py-0 pl-11 pr-3 text-left text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 aria-[invalid=true]:border-red-500/70"
                    style={{ colorScheme: "dark" }}
                  />
                </div>
                {interviewFieldErrors.date && (
                  <p className="mt-1.5 text-xs text-red-400">
                    {interviewFieldErrors.date}
                  </p>
                )}
              </div>
              <div className="min-w-0">
                <label
                  htmlFor="interview-time"
                  className="mb-2 block text-xs font-semibold text-slate-300"
                >
                  Time
                </label>
                <div className="relative">
                  <svg
                    viewBox="0 0 24 24"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="8.25" />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 7.5v5l3 1.75"
                    />
                  </svg>
                  <input
                    id="interview-time"
                    type="time"
                    required
                    value={interviewForm.time}
                    onChange={(event) =>
                      updateInterviewField("time", event.target.value)
                    }
                    aria-invalid={Boolean(interviewFieldErrors.time)}
                    className="h-12 w-full min-w-0 rounded-xl border border-[#2b3958] bg-[#0a1120] py-0 pl-11 pr-3 text-left text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 aria-[invalid=true]:border-red-500/70"
                    style={{ colorScheme: "dark" }}
                  />
                </div>
                {interviewFieldErrors.time && (
                  <p className="mt-1.5 text-xs text-red-400">
                    {interviewFieldErrors.time}
                  </p>
                )}
              </div>
            </div>

            <fieldset>
              <legend className="mb-2 text-xs font-semibold text-slate-300">
                Mode
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: "Online", label: "🌐 Online" },
                  { value: "Offline", label: "📍 Offline" },
                ].map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    aria-pressed={interviewForm.mode === mode.value}
                    onClick={() => {
                      updateInterviewField("mode", mode.value)
                      setInterviewFieldErrors((current) => ({
                        ...current,
                        meetingDetails: "",
                      }))
                    }}
                    className={`h-12 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                      interviewForm.mode === mode.value
                        ? "border-violet-500 bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-950/30"
                        : "border-[#33415f] bg-[#0a1120] text-slate-300 hover:border-violet-400/50 hover:text-white"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="interview-meeting-details"
                className="mb-2 block text-xs font-semibold text-slate-300"
              >
                {interviewForm.mode === "Online" ? "Meeting Link" : "Location"}
              </label>
              <div className="relative">
                {interviewForm.mode === "Online" ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M10 13.5a4.25 4.25 0 0 0 6.01 0l2.5-2.5a4.25 4.25 0 0 0-6.01-6.01l-1.44 1.44m2.94 4.07a4.25 4.25 0 0 0-6.01 0l-2.5 2.5a4.25 4.25 0 0 0 6.01 6.01l1.44-1.44"
                    />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 10c0 5.25-7.5 10.25-7.5 10.25S4.5 15.25 4.5 10a7.5 7.5 0 1 1 15 0Z"
                    />
                    <circle cx="12" cy="10" r="2.25" />
                  </svg>
                )}
                <input
                  id="interview-meeting-details"
                  type={interviewForm.mode === "Online" ? "url" : "text"}
                  required
                  value={interviewForm.meetingDetails}
                  onChange={(event) =>
                    updateInterviewField("meetingDetails", event.target.value)
                  }
                  placeholder={
                    interviewForm.mode === "Online"
                      ? "https://meet.google.com/xxx-xxxx-xxx"
                      : "Office address or room"
                  }
                  aria-invalid={Boolean(interviewFieldErrors.meetingDetails)}
                  className="h-12 w-full min-w-0 rounded-xl border border-[#2b3958] bg-[#0a1120] py-0 pl-11 pr-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 aria-[invalid=true]:border-red-500/70"
                />
              </div>
              {interviewFieldErrors.meetingDetails && (
                <p className="mt-1.5 text-xs text-red-400">
                  {interviewFieldErrors.meetingDetails}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="interview-interviewer"
                className="mb-2 block text-xs font-semibold text-slate-300"
              >
                Interviewer Name
              </label>
              <div className="relative">
                <svg
                  viewBox="0 0 24 24"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="8" r="3.25" />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5.25 20a6.75 6.75 0 0 1 13.5 0"
                  />
                </svg>
                <input
                  id="interview-interviewer"
                  type="text"
                  required
                  value={interviewForm.interviewerName}
                  onChange={(event) =>
                    updateInterviewField("interviewerName", event.target.value)
                  }
                  placeholder="e.g. Rahul Sharma"
                  aria-invalid={Boolean(interviewFieldErrors.interviewerName)}
                  className="h-12 w-full min-w-0 rounded-xl border border-[#2b3958] bg-[#0a1120] py-0 pl-11 pr-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 aria-[invalid=true]:border-red-500/70"
                />
              </div>
              {interviewFieldErrors.interviewerName && (
                <p className="mt-1.5 text-xs text-red-400">
                  {interviewFieldErrors.interviewerName}
                </p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="interview-note"
                  className="text-xs font-semibold text-slate-300"
                >
                  Note
                </label>
                <span className="text-[11px] text-slate-500">
                  {interviewForm.note.length}/500
                </span>
              </div>
              <textarea
                id="interview-note"
                rows="3"
                maxLength={500}
                value={interviewForm.note}
                onChange={(event) =>
                  updateInterviewField("note", event.target.value)
                }
                placeholder="Add note for candidate..."
                className="min-h-24 w-full min-w-0 resize-y rounded-xl border border-[#2b3958] bg-[#0a1120] px-3.5 py-3 text-sm leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-[#263557] pt-5">
              <button
                type="button"
                onClick={() => setInterviewModalOpen(false)}
                disabled={isSavingInterview}
                className="h-11 rounded-xl border border-[#3a4865] px-5 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={isSavingInterview}
                className="h-11 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingInterview ? "Saving..." : "Save Interview"}
              </button>
            </div>
          </form>
        </div>
      </NativeDialog>

      {/* Add / Edit Job Vacancy Modal */}
      <NativeDialog
        open={jobModalOpen}
        onClose={() => {
          setJobModalOpen(false)
          setEditingJobId(null)
        }}
        labelledBy="admin-job-modal-title"
        closedBy="any"
      >
        <div
          className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden ${t.card}`}
        >
          <div
            className={`flex items-center justify-between gap-4 px-6 py-5 border-b ${t.border}`}
          >
            <div>
              <div className="font-mono text-[10px] tracking-widest text-indigo-400">
                {editingJobId ? "EDIT JOB VACANCY" : "NEW JOB VACANCY"}
              </div>
              <h1
                id="admin-job-modal-title"
                className={`font-display text-xl font-700 mt-0.5 ${t.heading}`}
              >
                {editingJobId
                  ? "Update Job Vacancy Card"
                  : "Create Job Vacancy Card"}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setJobModalOpen(false)}
              aria-label="Close job form"
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${t.outlineBtn}`}
            >
              ✕
            </button>
          </div>

          <form
            onSubmit={handleJobSubmit}
            noValidate
            className="p-6 max-h-[78vh] overflow-y-auto space-y-5"
          >
            {jobFormError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm"
              >
                {jobFormError}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="job-title"
                  className={`font-display font-500 text-sm ${t.heading}`}
                >
                  Job Title{" "}
                  <span className="text-red-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="job-title"
                  name="title"
                  type="text"
                  required
                  value={jobForm.title}
                  onChange={(e) =>
                    setJobForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Python Backend Developer"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="job-company"
                  className={`font-display font-500 text-sm ${t.heading}`}
                >
                  Company Name{" "}
                  <span className="text-red-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="job-company"
                  name="company"
                  type="text"
                  required
                  value={jobForm.company}
                  onChange={(e) =>
                    setJobForm((prev) => ({ ...prev, company: e.target.value }))
                  }
                  placeholder="e.g. DataPulse Labs"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="job-location"
                  className={`font-display font-500 text-sm ${t.heading}`}
                >
                  Location{" "}
                  <span className="text-red-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="job-location"
                  name="location"
                  type="text"
                  required
                  value={jobForm.location}
                  onChange={(e) =>
                    setJobForm((prev) => ({
                      ...prev,
                      location: e.target.value,
                    }))
                  }
                  placeholder="e.g. Bengaluru / Remote"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="job-salary"
                  className={`font-display font-500 text-sm ${t.heading}`}
                >
                  Salary{" "}
                  <span className="text-red-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="job-salary"
                  name="salary"
                  type="text"
                  required
                  value={jobForm.salary}
                  onChange={(e) =>
                    setJobForm((prev) => ({ ...prev, salary: e.target.value }))
                  }
                  placeholder="e.g. ₹10–14 LPA"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="job-last-date"
                  className={`font-display font-500 text-sm ${t.heading}`}
                >
                  Last Date to Apply{" "}
                  <span className="text-red-400" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="job-last-date"
                  name="lastDate"
                  type="date"
                  required
                  value={jobForm.lastDate}
                  onChange={(e) =>
                    setJobForm((prev) => ({
                      ...prev,
                      lastDate: e.target.value,
                    }))
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${t.input}`}
                />
              </div>
            </div>

            <fieldset
              className={`rounded-xl border p-4 ${t.border} ${t.subtleBox}`}
            >
              <legend
                className={`px-1.5 font-display font-600 text-sm ${t.heading}`}
              >
                Job Type{" "}
                <span className="text-red-400" aria-hidden="true">
                  *
                </span>
              </legend>
              <div className="flex flex-wrap gap-3 mt-1">
                {JOB_TYPES.map((typeOption) => {
                  const active = jobForm.jobType === typeOption
                  return (
                    <label
                      key={typeOption}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-indigo-500 ${
                        active
                          ? "border-indigo-500 bg-indigo-500/15 text-indigo-400 font-medium"
                          : `${t.border} ${t.body}`
                      }`}
                    >
                      <input
                        type="radio"
                        name="jobType"
                        value={typeOption}
                        checked={active}
                        onChange={() =>
                          setJobForm((prev) => ({
                            ...prev,
                            jobType: typeOption,
                          }))
                        }
                        className="accent-indigo-500"
                      />
                      <span>{typeOption}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <SkillSelector
              dark={dark}
              legend="Required Skills"
              selectedSkills={jobForm.requiredSkills}
              onChange={(nextSkills) =>
                setJobForm((prev) => ({ ...prev, requiredSkills: nextSkills }))
              }
            />

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="job-description"
                className={`font-display font-500 text-sm ${t.heading}`}
              >
                Job Description{" "}
                <span className="text-red-400" aria-hidden="true">
                  *
                </span>
              </label>
              <textarea
                id="job-description"
                name="description"
                rows={5}
                required
                value={jobForm.description}
                onChange={(e) =>
                  setJobForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Describe responsibilities, qualifications, and role expectations..."
                className={`w-full resize-y rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed outline-none ${t.input}`}
              />
            </div>

            <div
              className={`pt-4 border-t flex items-center justify-end gap-3 ${t.border}`}
            >
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${t.outlineBtn}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-display font-600 transition-colors"
              >
                {editingJobId ? "Save Changes" : "Publish Job Card"}
              </button>
            </div>
          </form>
        </div>
      </NativeDialog>

      <NativeDialog
        open={Boolean(historyDeleteTarget)}
        onClose={() => setHistoryDeleteTarget(null)}
        labelledBy="delete-history-title"
        closedBy="any"
      >
        {historyDeleteTarget && (
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${t.card}`}
          >
            <h1
              id="delete-history-title"
              className={`font-display text-xl font-700 mb-2 ${t.heading}`}
            >
              Delete History?
            </h1>
            <p className={`text-sm leading-relaxed mb-6 ${t.body}`}>
              {historyDeleteTarget.type === "analysis"
                ? "Are you sure you want to delete this analysis history?"
                : historyDeleteTarget.type === "analyses"
                  ? "Are you sure you want to delete all resume analysis history?"
                  : historyDeleteTarget.type === "activity"
                    ? "Are you sure you want to delete this activity?"
                    : "Are you sure you want to delete all recent activity history?"}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setHistoryDeleteTarget(null)}
                className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${t.outlineBtn}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteHistory}
                disabled={isDeletingHistory}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-display font-600 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </NativeDialog>

      <NativeDialog
        open={Boolean(applicationDeleteTarget)}
        onClose={() => setApplicationDeleteTarget(null)}
        labelledBy="delete-application-title"
        closedBy="any"
      >
        {applicationDeleteTarget && (
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${t.card}`}
          >
            <h1
              id="delete-application-title"
              className={`font-display text-xl font-700 mb-2 ${t.heading}`}
            >
              Delete Application?
            </h1>
            <p className={`text-sm leading-relaxed mb-6 ${t.body}`}>
              {applicationDeleteTarget.type === "single"
                ? "Delete this application?"
                : "Are you sure you want to delete all applications?"}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setApplicationDeleteTarget(null)}
                className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${t.outlineBtn}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteApplication}
                disabled={isDeletingApplication}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-display font-600 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                {applicationDeleteTarget.type === "single"
                  ? "Delete"
                  : "Delete All"}
              </button>
            </div>
          </div>
        )}
      </NativeDialog>

      <NativeDialog
        open={Boolean(scoreBreakdownTarget)}
        onClose={() => setScoreBreakdownTarget(null)}
        labelledBy="candidate-score-title"
        closedBy="any"
      >
        {scoreBreakdownTarget && (
          <div
            className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl ${t.card}`}
          >
            <h1
              id="candidate-score-title"
              className={`font-display text-xl font-700 ${t.heading}`}
            >
              AI Score Breakdown
            </h1>
            <p className={`mt-1 text-sm ${t.muted}`}>
              {scoreBreakdownTarget.userName}
            </p>
            <p
              className={`mt-4 rounded-xl border p-3 text-xs leading-relaxed ${t.subtleBox} ${t.body}`}
            >
              AI Score = (Resume Match % × 0.5) + (Skills Matched % × 0.3) +
              (Roadmap Progress % × 0.1) + (Interview Score % × 0.1)
            </p>
            <dl className="mt-4 space-y-3">
              {[
                [
                  "Resume Match",
                  scoreBreakdownTarget.resumeMatch,
                  0.5,
                  scoreBreakdownTarget.scoreBreakdown.resume,
                ],
                [
                  "Skills Matched",
                  scoreBreakdownTarget.skillsMatchedPercent,
                  0.3,
                  scoreBreakdownTarget.scoreBreakdown.skills,
                ],
                [
                  "Roadmap Progress",
                  scoreBreakdownTarget.roadmapProgress,
                  0.1,
                  scoreBreakdownTarget.scoreBreakdown.roadmap,
                ],
                [
                  "Interview Score",
                  scoreBreakdownTarget.interviewScore,
                  0.1,
                  scoreBreakdownTarget.scoreBreakdown.interview,
                ],
              ].map(([label, percentValue, weight, contribution]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <dt className={t.body}>{label}</dt>
                  <dd className={`font-mono ${t.heading}`}>
                    {Number(percentValue).toFixed(1)}% × {weight} ={" "}
                    {Number(contribution).toFixed(1)}
                  </dd>
                </div>
              ))}
            </dl>
            <div
              className={`mt-4 flex items-center justify-between border-t pt-4 ${t.border}`}
            >
              <span className={`font-display font-600 ${t.heading}`}>
                Final AI Score
              </span>
              <span className="font-display text-xl font-700 text-indigo-400">
                {scoreBreakdownTarget.aiScore.toFixed(1)} / 100
              </span>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setScoreBreakdownTarget(null)}
                className={`rounded-xl border px-4 py-2 text-sm font-medium ${t.outlineBtn}`}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </NativeDialog>

      <NativeDialog
        open={Boolean(rankingProfileTarget)}
        onClose={() => setRankingProfileTarget(null)}
        labelledBy="candidate-profile-title"
        closedBy="any"
      >
        {rankingProfileTarget && (
          <div
            className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl ${t.card}`}
          >
            <h1
              id="candidate-profile-title"
              className={`font-display text-xl font-700 ${t.heading}`}
            >
              Candidate Profile
            </h1>
            <div className="mt-4">
              <p className={`font-display text-lg font-600 ${t.heading}`}>
                {rankingProfileTarget.userName}
              </p>
              {rankingProfileTarget.userEmail && (
                <p className={`mt-0.5 text-sm ${t.muted}`}>
                  {rankingProfileTarget.userEmail}
                </p>
              )}
              <p className={`mt-2 text-sm ${t.body}`}>
                Applied for{" "}
                <span className={t.heading}>
                  {rankingProfileTarget.jobTitle}
                </span>
              </p>
              <p className={`mt-1 text-sm ${t.body}`}>
                Application status:{" "}
                {applications.find(
                  (application) =>
                    application.id === rankingProfileTarget.applicationId,
                )?.status || rankingProfileTarget.status}
              </p>
            </div>
            <div className="mt-5">
              <h2 className={`text-xs font-mono uppercase ${t.muted}`}>
                Candidate Skills
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {rankingProfileTarget.skills.length > 0 ? (
                  rankingProfileTarget.skills.map((skill) => (
                    <span
                      key={skill}
                      className={`rounded-md border px-2.5 py-1 text-xs ${
                        rankingProfileTarget.matchedSkills.some(
                          (matchedSkill) =>
                            matchedSkill.toLowerCase() === skill.toLowerCase(),
                        )
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                          : "border-slate-500/30 bg-slate-500/10 text-slate-400"
                      }`}
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className={`text-sm ${t.muted}`}>
                    No skills available
                  </span>
                )}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {[
                ["Resume Match", rankingProfileTarget.resumeMatch],
                ["Skills Matched", rankingProfileTarget.skillsMatchedPercent],
                ["Roadmap", rankingProfileTarget.roadmapProgress],
                ["Interview", rankingProfileTarget.interviewScore],
              ].map(([label, score]) => (
                <div
                  key={label}
                  className={`rounded-xl border p-3 ${t.subtleBox}`}
                >
                  <div className={`text-[10px] font-mono uppercase ${t.muted}`}>
                    {label}
                  </div>
                  <div className={`mt-1 font-display font-700 ${t.heading}`}>
                    {Number(score).toFixed(1)}%
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setRankingProfileTarget(null)}
                className={`rounded-xl border px-4 py-2 text-sm font-medium ${t.outlineBtn}`}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </NativeDialog>

      <NativeDialog
        open={resetApplicationDecisionsOpen}
        onClose={() => {
          if (!isResettingApplicationDecisions)
            setResetApplicationDecisionsOpen(false)
        }}
        labelledBy="reset-application-decisions-title"
        closedBy="any"
      >
        <div
          className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${t.card}`}
        >
          <h1
            id="reset-application-decisions-title"
            className={`font-display text-xl font-700 mb-2 ${t.heading}`}
          >
            Reset All Decisions?
          </h1>
          <p className={`text-sm leading-relaxed mb-6 ${t.body}`}>
            All registered users will be marked Pending. Their accounts and
            registration dates will not be changed.
          </p>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              autoFocus
              onClick={() => setResetApplicationDecisionsOpen(false)}
              disabled={isResettingApplicationDecisions}
              className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors disabled:opacity-50 ${t.outlineBtn}`}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={resetApplicationDecisions}
              disabled={isResettingApplicationDecisions}
              className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-display font-600 text-white transition-colors hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isResettingApplicationDecisions
                ? "Please wait..."
                : "Reset to Pending"}
            </button>
          </div>
        </div>
      </NativeDialog>

      <NativeDialog
        open={Boolean(userActionTarget)}
        onClose={() => {
          if (!isManagingUser) setUserActionTarget(null)
        }}
        labelledBy="manage-user-title"
        closedBy="any"
      >
        {userActionTarget && (
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${t.card}`}
          >
            <h1
              id="manage-user-title"
              className={`font-display text-xl font-700 mb-2 ${t.heading}`}
            >
              {userActionTarget.type === "delete"
                ? "Delete User?"
                : userActionTarget.isActive
                  ? "Activate User?"
                  : "Deactivate User?"}
            </h1>
            <p className={`text-sm leading-relaxed mb-6 ${t.body}`}>
              {userActionTarget.type === "delete"
                ? "Permanently delete this user? This cannot be undone."
                : userActionTarget.isActive
                  ? "Activate this user account?"
                  : "Deactivate this user account?"}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setUserActionTarget(null)}
                disabled={isManagingUser}
                className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors disabled:opacity-50 ${t.outlineBtn}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmUserAction}
                disabled={isManagingUser}
                className={`px-4 py-2.5 rounded-xl text-white text-sm font-display font-600 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  userActionTarget.type === "delete" ||
                  !userActionTarget.isActive
                    ? "bg-red-600 hover:bg-red-500"
                    : "bg-emerald-600 hover:bg-emerald-500"
                }`}
              >
                {isManagingUser
                  ? "Please wait..."
                  : userActionTarget.type === "delete"
                    ? "Delete User"
                    : userActionTarget.isActive
                      ? "Activate"
                      : "Deactivate"}
              </button>
            </div>
          </div>
        )}
      </NativeDialog>

      {/* Delete Confirmation Dialog */}
      <NativeDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        labelledBy="delete-job-title"
        closedBy="any"
      >
        {deleteTarget && (
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${t.card}`}
          >
            <h1
              id="delete-job-title"
              className={`font-display text-xl font-700 mb-2 ${t.heading}`}
            >
              Delete Job Vacancy?
            </h1>
            <p className={`text-sm leading-relaxed mb-6 ${t.body}`}>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.title}</strong> at{" "}
              <strong>{deleteTarget.company}</strong>? This action cannot be
              undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setDeleteTarget(null)}
                className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${t.outlineBtn}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteJob}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-display font-600 transition-colors"
              >
                Delete Job
              </button>
            </div>
          </div>
        )}
      </NativeDialog>
    </PortalLayout>
  )
}
