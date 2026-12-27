import { supabase } from "./supabaseClient.js"
import { sanitizePrivateValue, sanitizeStoredText } from "./privacy.js"

const STORAGE_KEYS = {
  users: "skillbridge_users_v1",
  jobs: "skillbridge_jobs_v1",
  applications: "skillbridge_applications_v1",
  interviews: "skillbridge_interviews_v1",
  session: "skillbridge_session_v1",
  skillReports: "skillbridge_skill_reports_v1",
  activities: "skillbridge_activities_v1",
  activitiesInitialized: "skillbridge_activities_initialized_v1",
  candidateRanking: "skillbridge_candidate_ranking_v1",
  savedJobs: "skillbridge_saved_jobs_v1",
  interviewPrep: "skillbridge_interview_prep_v1",
  userResumes: "skillbridge_user_resumes_v1",
  dailyStreaks: "skillbridge_daily_streaks_v1",
  mentorChats: "skillbridge_mentor_chats_v1",
  roadmapProgress: "skillbridge_roadmap_progress_v1",
}

export const APPLICATION_STATUSES = [
  "Pending",
  "Shortlisted",
  "Accepted",
  "Rejected",
  "Hired",
  "On Hold",
  "Hired 🎉",
  "Interview Rejected",
]

export const INTERVIEW_RESULT_STATUSES = [
  "Pending",
  "Shortlisted",
  "Accepted",
  "Rejected",
  "Hired",
  "On Hold",
]

const STORE_EVENT = "skillbridge:store-updated"

export const ADMIN_EMAIL = "admin@gmail.com"
const ADMIN_PASS_HASH = "43ca317601b8a0faa8f700b7a94fa04deb3d31c14272918c"

export const JOB_TYPES = ["Full-time", "Part-time", "Remote"]

export const SKILLS_OPTIONS = [
  "HTML",
  "CSS",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "Django",
  "Flask",
  "FastAPI",
  "Java",
  "Spring Boot",
  "C++",
  "SQL",
  "PostgreSQL",
  "MongoDB",
  "Machine Learning",
  "Deep Learning",
  "Data Science",
  "NLP",
  "AWS",
  "Docker",
  "Kubernetes",
  "Git",
  "REST APIs",
  "Tailwind CSS",
  "UI/UX Design",
  "Figma",
  "Cybersecurity",
  "Linux",
  "Kotlin",
  "Android",
]

// Deterministic pure-JS hash so auth works identically on http://, localhost, and https://
function hashSecret(input) {
  const salted = `sb_v1::${input}`
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  let h3 = 0x9e3779b9
  for (let i = 0; i < salted.length; i += 1) {
    const ch = salted.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
    h3 = Math.imul(h3 ^ (ch + i), 2246822519)
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  h3 =
    Math.imul(h3 ^ (h3 >>> 15), 2246822519) ^
    Math.imul(h1 ^ (h2 >>> 12), 1597334677)
  return (
    [h1, h2, h3].map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("") +
    [h2 ^ h3, h1 ^ h3, h1 ^ h2]
      .map((v) => (v >>> 0).toString(16).padStart(8, "0"))
      .join("")
  )
}

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value))
  window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key } }))
}

function generateId(prefix) {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function normalizeSkill(skill) {
  return String(skill || "")
    .trim()
    .toLowerCase()
}

export function ensureStoreInitialized() {
  if (typeof window === "undefined") return
  if (window.localStorage.getItem(STORAGE_KEYS.jobs) === null) {
    window.localStorage.setItem(STORAGE_KEYS.jobs, JSON.stringify([]))
  } else {
    const storedJobs = readJson(STORAGE_KEYS.jobs, [])
    if (
      Array.isArray(storedJobs) &&
      storedJobs.some((job) => String(job?.id || "").startsWith("job-seed-"))
    ) {
      window.localStorage.setItem(
        STORAGE_KEYS.jobs,
        JSON.stringify(
          storedJobs.filter(
            (job) => !String(job?.id || "").startsWith("job-seed-"),
          ),
        ),
      )
    }
  }
  if (window.localStorage.getItem(STORAGE_KEYS.users) === null) {
    window.localStorage.setItem(STORAGE_KEYS.users, JSON.stringify([]))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.applications) === null) {
    window.localStorage.setItem(STORAGE_KEYS.applications, JSON.stringify([]))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.interviews) === null) {
    window.localStorage.setItem(STORAGE_KEYS.interviews, JSON.stringify([]))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.skillReports) === null) {
    window.localStorage.setItem(STORAGE_KEYS.skillReports, JSON.stringify([]))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.savedJobs) === null) {
    window.localStorage.setItem(STORAGE_KEYS.savedJobs, JSON.stringify({}))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.interviewPrep) === null) {
    window.localStorage.setItem(STORAGE_KEYS.interviewPrep, JSON.stringify({}))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.userResumes) === null) {
    window.localStorage.setItem(STORAGE_KEYS.userResumes, JSON.stringify({}))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.dailyStreaks) === null) {
    window.localStorage.setItem(STORAGE_KEYS.dailyStreaks, JSON.stringify({}))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.mentorChats) === null) {
    window.localStorage.setItem(STORAGE_KEYS.mentorChats, JSON.stringify({}))
  }
  if (window.localStorage.getItem(STORAGE_KEYS.roadmapProgress) === null) {
    window.localStorage.setItem(
      STORAGE_KEYS.roadmapProgress,
      JSON.stringify({}),
    )
  }

  const existingUsers = readJson(STORAGE_KEYS.users, [])
  if (Array.isArray(existingUsers)) {
    const usersWithoutPhone = existingUsers.map(({ phone, ...user }) => user)
    if (JSON.stringify(usersWithoutPhone) !== JSON.stringify(existingUsers)) {
      window.localStorage.setItem(
        STORAGE_KEYS.users,
        JSON.stringify(usersWithoutPhone),
      )
    }
  }

  const existingReports = readJson(STORAGE_KEYS.skillReports, [])
  if (Array.isArray(existingReports)) {
    const safeReports = existingReports.map((report) => ({
      id: report.id,
      user_id: report.user_id,
      user_name: String(report.user_name || ""),
      user_email: String(report.user_email || ""),
      target_role: String(report.target_role || "Unknown Role"),
      match_percent: Number(report.match_percent) || 0,
      missing_skills: Array.isArray(report.missing_skills)
        ? report.missing_skills
        : Array.isArray(report.gaps)
          ? report.gaps
              .map((gap) => (typeof gap === "string" ? gap : gap?.name))
              .filter(Boolean)
          : [],
      detected_skills: Array.isArray(report.detected_skills)
        ? Array.from(
            new Map(
              report.detected_skills
                .map((skill) => String(skill || "").trim())
                .filter(Boolean)
                .map((skill) => [skill.toLowerCase(), skill]),
            ).values(),
          )
        : [],
      summary: sanitizeStoredText(report.summary),
      created_at: report.created_at,
    }))
    if (JSON.stringify(safeReports) !== JSON.stringify(existingReports)) {
      window.localStorage.setItem(
        STORAGE_KEYS.skillReports,
        JSON.stringify(safeReports),
      )
    }
  }

  for (const key of [
    STORAGE_KEYS.userResumes,
    STORAGE_KEYS.interviewPrep,
    STORAGE_KEYS.mentorChats,
    STORAGE_KEYS.roadmapProgress,
  ]) {
    const existing = readJson(key, {})
    if (existing && typeof existing === "object" && !Array.isArray(existing)) {
      const safe = sanitizePrivateValue(existing)
      if (JSON.stringify(safe) !== JSON.stringify(existing)) {
        window.localStorage.setItem(key, JSON.stringify(safe))
      }
    }
  }
}

export function subscribeStore(callback) {
  if (typeof window === "undefined") return () => {}
  const onStorage = (event) => {
    if (!event.key || Object.values(STORAGE_KEYS).includes(event.key)) {
      callback()
    }
  }
  const onLocalUpdate = () => callback()
  window.addEventListener("storage", onStorage)
  window.addEventListener(STORE_EVENT, onLocalUpdate)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(STORE_EVENT, onLocalUpdate)
  }
}

function getAllRoadmapStates() {
  ensureStoreInitialized()
  const states = readJson(STORAGE_KEYS.roadmapProgress, {})
  return states && typeof states === "object" && !Array.isArray(states)
    ? states
    : {}
}

export function getUserRoadmapState(userId, reportId) {
  if (!userId) return null
  const state = getAllRoadmapStates()[userId]
  if (!state || (reportId && state.reportId !== reportId)) return null
  return state
}

export function saveUserRoadmapState(userId, state) {
  if (!userId || !state?.reportId) return null
  const safeState = sanitizePrivateValue({
    reportId: String(state.reportId),
    targetRole: String(state.targetRole || ""),
    roadmap: Array.isArray(state.roadmap) ? state.roadmap : [],
    completedSteps: Array.isArray(state.completedSteps)
      ? state.completedSteps.map(Boolean)
      : [],
  })
  writeJson(STORAGE_KEYS.roadmapProgress, {
    ...getAllRoadmapStates(),
    [userId]: safeState,
  })
  return safeState
}

// Users
export function getUsers() {
  ensureStoreInitialized()
  const list = readJson(STORAGE_KEYS.users, [])
  return Array.isArray(list) ? list : []
}

export function getUserById(userId) {
  return getUsers().find((u) => u.id === userId) || null
}

export function getLocalCandidateRanking() {
  ensureStoreInitialized()
  const ranking = readJson(STORAGE_KEYS.candidateRanking, null)
  return ranking && typeof ranking === "object" ? ranking : null
}

export function saveLocalCandidateRanking(ranking) {
  ensureStoreInitialized()
  const saved = {
    jobId: String(ranking?.jobId || "all"),
    generatedAt: String(ranking?.generatedAt || new Date().toISOString()),
    results: Array.isArray(ranking?.results) ? ranking.results : [],
  }
  writeJson(STORAGE_KEYS.candidateRanking, saved)
  return saved
}

export function updateLocalUserActiveStatus(userId, isActive) {
  ensureStoreInitialized()
  const users = getUsers()
  const userIndex = users.findIndex((user) => user.id === userId)
  if (userIndex < 0 || users[userIndex].role === "admin") return null

  const updatedUser = { ...users[userIndex], isActive: Boolean(isActive) }
  const nextUsers = [...users]
  nextUsers[userIndex] = updatedUser
  writeJson(STORAGE_KEYS.users, nextUsers)
  return updatedUser
}

export function updateLocalUserApplicationStatus(userId, applicationStatus) {
  ensureStoreInitialized()
  if (!["Pending", "Accepted", "Rejected"].includes(applicationStatus)) {
    throw new Error("A valid application decision is required.")
  }
  const users = getUsers()
  const userIndex = users.findIndex((user) => user.id === userId)
  if (userIndex < 0 || users[userIndex].role === "admin") return null

  const updatedUser = { ...users[userIndex], applicationStatus }
  const nextUsers = [...users]
  nextUsers[userIndex] = updatedUser
  writeJson(STORAGE_KEYS.users, nextUsers)
  return updatedUser
}

export function resetLocalUserApplicationStatuses() {
  ensureStoreInitialized()
  const users = getUsers()
  const updatedUsers = users.map((user) =>
    user.role === "admin" ? user : { ...user, applicationStatus: "Pending" },
  )
  writeJson(STORAGE_KEYS.users, updatedUsers)
  return updatedUsers
}

export function deleteLocalUser(userId) {
  ensureStoreInitialized()
  const users = getUsers()
  const user = users.find((entry) => entry.id === userId)
  if (
    !user ||
    user.role === "admin" ||
    user.email?.toLowerCase() === ADMIN_EMAIL
  )
    return null

  writeJson(
    STORAGE_KEYS.users,
    users.filter((entry) => entry.id !== userId),
  )
  writeJson(
    STORAGE_KEYS.applications,
    getApplications().filter((application) => application.userId !== userId),
  )
  writeJson(
    STORAGE_KEYS.interviews,
    getLocalInterviews().filter((interview) => interview.userId !== userId),
  )
  for (const key of [
    STORAGE_KEYS.savedJobs,
    STORAGE_KEYS.interviewPrep,
    STORAGE_KEYS.userResumes,
    STORAGE_KEYS.dailyStreaks,
    STORAGE_KEYS.mentorChats,
    STORAGE_KEYS.roadmapProgress,
  ]) {
    const userData = readJson(key, {})
    if (
      userData &&
      typeof userData === "object" &&
      !Array.isArray(userData) &&
      userId in userData
    ) {
      delete userData[userId]
      writeJson(key, userData)
    }
  }
  const savedRanking = readJson(STORAGE_KEYS.candidateRanking, null)
  if (Array.isArray(savedRanking?.results)) {
    writeJson(STORAGE_KEYS.candidateRanking, {
      ...savedRanking,
      results: savedRanking.results.filter(
        (candidate) => candidate.userId !== userId,
      ),
    })
  }
  return user
}

export function setSession(session) {
  if (session) {
    writeJson(STORAGE_KEYS.session, session)
  } else {
    clearSession()
  }
}

export function registerUser({ fullName, email, password, skills }) {
  ensureStoreInitialized()
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase()
  const cleanName = String(fullName || "").trim()
  const uniqueSkills = Array.from(
    new Map(
      (skills || [])
        .map((s) => String(s).trim())
        .filter(Boolean)
        .map((s) => [s.toLowerCase(), s]),
    ).values(),
  )

  if (!cleanName) throw new Error("Full name is required.")
  if (!cleanEmail) throw new Error("Email address is required.")
  if (cleanEmail === ADMIN_EMAIL) {
    throw new Error(
      "This email address is reserved and cannot be used for user registration.",
    )
  }
  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters.")
  }
  if (uniqueSkills.length === 0) {
    throw new Error("Select at least one skill.")
  }

  const users = getUsers()
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error("An account with this email already exists.")
  }

  const newUser = {
    id: generateId("usr"),
    fullName: cleanName,
    email: cleanEmail,
    passwordHash: hashSecret(password),
    skills: uniqueSkills,
    isActive: true,
    applicationStatus: "Pending",
    createdAt: new Date().toISOString(),
  }

  writeJson(STORAGE_KEYS.users, [newUser, ...users])
  return {
    id: newUser.id,
    fullName: newUser.fullName,
    email: newUser.email,
    skills: newUser.skills,
    applicationStatus: newUser.applicationStatus,
    createdAt: newUser.createdAt,
  }
}

export function authenticateUser(email, password) {
  ensureStoreInitialized()
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase()
  if (cleanEmail === ADMIN_EMAIL) {
    throw new Error(
      "Admin accounts must sign in through the Admin Login portal.",
    )
  }
  const users = getUsers()
  const user = users.find((u) => u.email.toLowerCase() === cleanEmail)
  if (!user || user.passwordHash !== hashSecret(password || "")) {
    throw new Error("Invalid email or password.")
  }
  if (user.isActive === false) {
    throw new Error("Your account has been deactivated by Admin")
  }
  const session = {
    role: "user",
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    loggedInAt: new Date().toISOString(),
  }
  writeJson(STORAGE_KEYS.session, session)
  return session
}

export function authenticateAdmin(email, password) {
  ensureStoreInitialized()
  const cleanEmail = String(email || "")
    .trim()
    .toLowerCase()
  if (
    cleanEmail !== ADMIN_EMAIL ||
    hashSecret(password || "") !== ADMIN_PASS_HASH
  ) {
    throw new Error("Invalid admin credentials.")
  }
  const session = {
    role: "admin",
    email: ADMIN_EMAIL,
    fullName: "Administrator",
    loggedInAt: new Date().toISOString(),
  }
  writeJson(STORAGE_KEYS.session, session)
  return session
}

export function getSession() {
  ensureStoreInitialized()
  const session = readJson(STORAGE_KEYS.session, null)
  if (!session || typeof session !== "object") return null
  if (session.role === "user") {
    if (!session.userId) return null
    return session
  }
  if (session.role === "admin") {
    return session
  }
  return null
}

export function clearSession() {
  window.localStorage.removeItem(STORAGE_KEYS.session)
  window.dispatchEvent(
    new CustomEvent(STORE_EVENT, { detail: { key: STORAGE_KEYS.session } }),
  )
  if (supabase) {
    supabase.auth
      .signOut()
      .then(({ error }) => {
        if (error) console.error("Could not sign out of Supabase.", error)
      })
      .catch((error) => console.error("Could not sign out of Supabase.", error))
  }
}

// Jobs
export function getJobs() {
  ensureStoreInitialized()
  const list = readJson(STORAGE_KEYS.jobs, [])
  return Array.isArray(list) ? list : []
}

export function addJob(jobInput) {
  const jobs = getJobs()
  const now = new Date().toISOString()
  const cleanedSkills = Array.from(
    new Map(
      (jobInput.requiredSkills || [])
        .map((s) => String(s).trim())
        .filter(Boolean)
        .map((s) => [s.toLowerCase(), s]),
    ).values(),
  )
  const newJob = {
    id: generateId("job"),
    title: String(jobInput.title || "").trim(),
    company: String(jobInput.company || "").trim(),
    location: String(jobInput.location || "").trim(),
    jobType: JOB_TYPES.includes(jobInput.jobType)
      ? jobInput.jobType
      : "Full-time",
    salary: String(jobInput.salary || "").trim(),
    requiredSkills: cleanedSkills,
    description: String(jobInput.description || "").trim(),
    lastDate: String(jobInput.lastDate || "").trim(),
    createdAt: now,
    updatedAt: now,
  }
  writeJson(STORAGE_KEYS.jobs, [newJob, ...jobs])
  return newJob
}

export function updateJob(jobId, updates) {
  const jobs = getJobs()
  const cleanedSkills = Array.from(
    new Map(
      (updates.requiredSkills || [])
        .map((s) => String(s).trim())
        .filter(Boolean)
        .map((s) => [s.toLowerCase(), s]),
    ).values(),
  )
  const next = jobs.map((job) =>
    job.id === jobId
      ? {
          ...job,
          title: String(updates.title || "").trim(),
          company: String(updates.company || "").trim(),
          location: String(updates.location || "").trim(),
          jobType: JOB_TYPES.includes(updates.jobType)
            ? updates.jobType
            : job.jobType,
          salary: String(updates.salary || "").trim(),
          requiredSkills: cleanedSkills,
          description: String(updates.description || "").trim(),
          lastDate: String(updates.lastDate || "").trim(),
          updatedAt: new Date().toISOString(),
        }
      : job,
  )
  writeJson(STORAGE_KEYS.jobs, next)
}

export function deleteJob(jobId) {
  const jobs = getJobs()
  writeJson(
    STORAGE_KEYS.jobs,
    jobs.filter((job) => job.id !== jobId),
  )
  const apps = getApplications()
  writeJson(
    STORAGE_KEYS.applications,
    apps.filter((app) => app.jobId !== jobId),
  )
  writeJson(
    STORAGE_KEYS.interviews,
    getLocalInterviews().filter((interview) => interview.jobId !== jobId),
  )
}

// Applications
export function getApplications() {
  ensureStoreInitialized()
  const list = readJson(STORAGE_KEYS.applications, [])
  if (!Array.isArray(list)) return []
  return list.map((app) => ({
    ...app,
    status: APPLICATION_STATUSES.includes(app?.status) ? app.status : "Pending",
  }))
}

export function getUserApplications(userId) {
  return getApplications().filter((app) => app.userId === userId)
}

export function applyToJob(jobId, user) {
  const apps = getApplications()
  if (apps.some((app) => app.jobId === jobId && app.userId === user.id)) {
    return null
  }
  const application = {
    id: generateId("app"),
    jobId,
    userId: user.id,
    userName: user.fullName,
    userEmail: user.email,
    status: "Pending",
    appliedAt: new Date().toISOString(),
  }
  writeJson(STORAGE_KEYS.applications, [application, ...apps])
  return application
}

export function updateApplicationStatus(applicationId, status) {
  if (!APPLICATION_STATUSES.includes(status)) {
    throw new Error("Invalid application status.")
  }
  const apps = getApplications()
  let updated = null
  const next = apps.map((app) => {
    if (app.id !== applicationId) return app
    updated = {
      ...app,
      status,
      statusUpdatedAt: new Date().toISOString(),
    }
    return updated
  })
  if (updated) {
    writeJson(STORAGE_KEYS.applications, next)
  }
  return updated
}

export function deleteLocalApplication(applicationId) {
  const applications = getApplications()
  writeJson(
    STORAGE_KEYS.applications,
    applications.filter((application) => application.id !== applicationId),
  )
  deleteLocalInterview(applicationId)
}

export function clearLocalApplications() {
  writeJson(STORAGE_KEYS.applications, [])
  writeJson(STORAGE_KEYS.interviews, [])
}

export function getLocalInterviews() {
  const list = readJson(STORAGE_KEYS.interviews, [])
  return Array.isArray(list) ? list : []
}

export function saveLocalInterview(application, job, interviewDetails) {
  if (!application?.id || !application?.userId || !job?.id) {
    throw new Error(
      "An application, candidate, and job are required to schedule an interview.",
    )
  }
  const interviews = getLocalInterviews()
  const existing = interviews.find(
    (interview) => interview.applicationId === application.id,
  )
  const interview = {
    id: existing?.id || generateId("interview"),
    applicationId: application.id,
    userId: application.userId,
    userName: application.userName,
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    scheduledAt: interviewDetails.scheduledAt,
    mode: interviewDetails.mode,
    meetingDetails: String(interviewDetails.meetingDetails || "").trim(),
    interviewerName: String(interviewDetails.interviewerName || "").trim(),
    note: String(interviewDetails.note || "").trim(),
    resultStatus: existing?.resultStatus || null,
    score: Number.isInteger(existing?.score) ? existing.score : null,
    feedback: existing?.feedback || "",
    nextStep: existing?.nextStep || "",
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  writeJson(STORAGE_KEYS.interviews, [
    interview,
    ...interviews.filter((item) => item.applicationId !== application.id),
  ])
  return interview
}

export function updateLocalInterviewResult(
  applicationId,
  result,
  application,
  job,
) {
  if (!INTERVIEW_RESULT_STATUSES.includes(result.resultStatus)) {
    throw new Error("Invalid interview result status.")
  }
  const interviews = getLocalInterviews()
  const existing = interviews.find(
    (interview) => interview.applicationId === applicationId,
  )
  if (!existing && !application?.id) {
    throw new Error(
      "The application for this interview result could not be found.",
    )
  }
  const now = new Date().toISOString()
  const updated = {
    ...(existing || {}),
    id: existing?.id || generateId("interview"),
    applicationId,
    userId: existing?.userId || application.userId,
    userName: existing?.userName || application.userName,
    jobId: existing?.jobId || application.jobId,
    jobTitle: existing?.jobTitle || job?.title || application.jobTitle || "Job",
    company: existing?.company || job?.company || "",
    scheduledAt: existing?.scheduledAt || null,
    mode: existing?.mode || null,
    meetingDetails: existing?.meetingDetails || "",
    interviewerName: existing?.interviewerName || "",
    note: existing?.note || "",
    resultStatus: result.resultStatus,
    score: result.score,
    feedback: String(result.feedback || "").trim(),
    nextStep: result.nextStep,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }
  const next = interviews.map((interview) => {
    if (interview.applicationId !== applicationId) return interview
    return updated
  })
  writeJson(STORAGE_KEYS.interviews, existing ? next : [updated, ...next])
  return updated
}

export function deleteLocalInterview(applicationId) {
  writeJson(
    STORAGE_KEYS.interviews,
    getLocalInterviews().filter(
      (interview) => interview.applicationId !== applicationId,
    ),
  )
}

// Saved Jobs (per user_id)
function getAllSavedJobsMap() {
  ensureStoreInitialized()
  const map = readJson(STORAGE_KEYS.savedJobs, {})
  return map && typeof map === "object" && !Array.isArray(map) ? map : {}
}

export function getUserSavedJobIds(userId) {
  if (!userId) return []
  const list = getAllSavedJobsMap()[userId]
  return Array.isArray(list) ? list : []
}

export function toggleSaveJob(jobId, userId) {
  if (!jobId || !userId) return []
  const map = getAllSavedJobsMap()
  const current = Array.isArray(map[userId]) ? map[userId] : []
  const exists = current.includes(jobId)
  const nextList = exists
    ? current.filter((id) => id !== jobId)
    : [jobId, ...current]
  writeJson(STORAGE_KEYS.savedJobs, {
    ...map,
    [userId]: nextList,
  })
  return nextList
}

// Skill matching: returns jobs that share at least 1 skill with user.skills (case-insensitive)
export function getMatchingJobsForUser(user, jobs) {
  if (!user || !Array.isArray(user.skills) || user.skills.length === 0)
    return []
  const userSkillSet = new Set(user.skills.map(normalizeSkill))
  return jobs
    .map((job) => {
      const matchedSkills = (job.requiredSkills || []).filter((req) =>
        userSkillSet.has(normalizeSkill(req)),
      )
      return {
        ...job,
        matchedSkills,
        matchCount: matchedSkills.length,
      }
    })
    .filter((job) => job.matchCount > 0)
    .sort((a, b) => b.matchCount - a.matchCount)
}

// Skill Reports (strictly scoped per user_id / user_email)
function getAllSkillReports() {
  ensureStoreInitialized()
  const list = readJson(STORAGE_KEYS.skillReports, [])
  return Array.isArray(list) ? list : []
}

export function deleteLocalSkillReport(reportId) {
  const reports = getAllSkillReports()
  const nextReports = reports.filter((report) => report.id !== reportId)
  writeJson(STORAGE_KEYS.skillReports, nextReports)
}

export function clearLocalSkillReports() {
  window.localStorage.removeItem(STORAGE_KEYS.skillReports)
  window.dispatchEvent(
    new CustomEvent(STORE_EVENT, {
      detail: { key: STORAGE_KEYS.skillReports },
    }),
  )
}

export function clearLocalActivities() {
  window.localStorage.removeItem(STORAGE_KEYS.activities)
  window.localStorage.setItem(STORAGE_KEYS.activitiesInitialized, "true")
  window.dispatchEvent(
    new CustomEvent(STORE_EVENT, { detail: { key: STORAGE_KEYS.activities } }),
  )
}

export function deleteLocalActivity(activityId) {
  const nextActivities = getLocalActivities().filter(
    (activity) => activity.id !== activityId,
  )
  writeJson(STORAGE_KEYS.activities, nextActivities)
  window.localStorage.setItem(STORAGE_KEYS.activitiesInitialized, "true")
}

const MAX_LOCAL_ACTIVITIES = 10

export function getLocalActivities() {
  const list = readJson(STORAGE_KEYS.activities, [])
  if (!Array.isArray(list)) return []
  return list
    .slice()
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
    .slice(0, MAX_LOCAL_ACTIVITIES)
}

export function addLocalActivity(
  user,
  action,
  activityType = "general",
  createdAt = new Date().toISOString(),
) {
  const activity = {
    id: generateId("activity"),
    user_id: user?.id || user?.userId || null,
    user_name: user?.fullName || user?.name || null,
    action: String(action || "").trim(),
    activity_type: activityType,
    created_at: createdAt,
  }
  writeJson(
    STORAGE_KEYS.activities,
    [activity, ...getLocalActivities()].slice(0, MAX_LOCAL_ACTIVITIES),
  )
  window.localStorage.setItem(STORAGE_KEYS.activitiesInitialized, "true")
  return activity
}

export function seedLocalActivitiesIfNeeded({
  users = [],
  reports = [],
  applications = [],
  jobs = [],
}) {
  if (
    window.localStorage.getItem(STORAGE_KEYS.activitiesInitialized) === "true"
  ) {
    return getLocalActivities()
  }

  const existing = getLocalActivities()
  window.localStorage.setItem(STORAGE_KEYS.activitiesInitialized, "true")
  if (existing.length > 0) return existing

  const usersById = new Map(users.map((user) => [user.id, user]))
  const resolveName = (record) => {
    const storedName = String(record?.user_name || "").trim()
    if (
      storedName &&
      !["guest", "learner", "user"].includes(storedName.toLowerCase())
    )
      return storedName
    const owner = usersById.get(record?.user_id)
    if (owner?.fullName) return owner.fullName
    return users.length === 1 ? users[0].fullName : "Guest"
  }
  const generated = []
  const latestReport = reports[0]
  if (latestReport) {
    const name = resolveName(latestReport)
    const role = latestReport.target_role || "Unknown Role"
    const score = Number(latestReport.match_percent) || 0
    generated.push({
      id: generateId("activity"),
      user_id: latestReport.user_id || null,
      user_name: name,
      action: `${name} analyzed resume for ${role} - ${score}% match`,
      activity_type: "resume",
      created_at: latestReport.created_at || new Date().toISOString(),
    })
  }

  const acceptedApplication = applications.find(
    (application) => application.status === "Accepted",
  )
  if (acceptedApplication) {
    const name = resolveName({
      user_id: acceptedApplication.userId,
      user_name: acceptedApplication.userName,
    })
    generated.push({
      id: generateId("activity"),
      user_id: acceptedApplication.userId || null,
      user_name: name,
      action: `Admin accepted ${name} for ${acceptedApplication.jobTitle || "a job"}`,
      activity_type: "accepted",
      created_at: acceptedApplication.appliedAt || new Date().toISOString(),
    })
  }

  const latestJob = jobs[0]
  if (latestJob) {
    generated.push({
      id: generateId("activity"),
      user_id: null,
      user_name: "Admin",
      action: `Admin created Job Vacancy Card "${latestJob.title}"`,
      activity_type: "job",
      created_at: latestJob.createdAt || new Date().toISOString(),
    })
  }

  if (generated.length > 0) {
    writeJson(
      STORAGE_KEYS.activities,
      generated
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        )
        .slice(0, MAX_LOCAL_ACTIVITIES),
    )
  }
  return getLocalActivities()
}

function normalizeSkillItem(item, defaultFound) {
  if (typeof item === "string") {
    return { name: item.trim(), priority: "medium", found: defaultFound }
  }
  return {
    name: String(item?.name || "").trim(),
    priority: item?.priority || "medium",
    found: typeof item?.found === "boolean" ? item.found : defaultFound,
  }
}

export function getUserSkillReports(userId, userEmail) {
  if (!userId) return []
  const cleanEmail = userEmail ? String(userEmail).trim().toLowerCase() : ""
  return getAllSkillReports()
    .filter((report) => {
      if (!report || report.user_id !== userId) return false
      if (cleanEmail && report.user_email) {
        return String(report.user_email).trim().toLowerCase() === cleanEmail
      }
      return true
    })
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
}

export function getLatestUserSkillReport(userId, userEmail) {
  return getUserSkillReports(userId, userEmail)[0] || null
}

export function saveUserSkillReport(user, payload) {
  if (!user?.id || !user?.email) {
    throw new Error("A signed-in user is required to save a skill report.")
  }
  const gaps = Array.isArray(payload?.gaps)
    ? payload.gaps
        .map((s) => normalizeSkillItem(s, false))
        .filter((s) => s.name)
    : []
  const rawScore = Number(payload?.matchScore ?? payload?.match_percent ?? 0)
  const matchPercent = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : 0

  const report = {
    id: generateId("rpt"),
    user_id: user.id,
    user_name: user.fullName || "",
    user_email: user.email || "",
    target_role: String(payload?.targetRole || "Unknown Role"),
    match_percent: matchPercent,
    summary: sanitizeStoredText(payload?.summary),
    detected_skills: Array.isArray(payload?.detectedSkills)
      ? Array.from(
          new Map(
            payload.detectedSkills
              .map((skill) => String(skill || "").trim())
              .filter(Boolean)
              .map((skill) => [skill.toLowerCase(), skill]),
          ).values(),
        )
      : [],
    missing_skills: gaps.map((s) => s.name),
    gaps,
    created_at: new Date().toISOString(),
  }

  const reports = getAllSkillReports()
  writeJson(STORAGE_KEYS.skillReports, [report, ...reports])
  return report
}

export function getRoadmapLockState(report) {
  const roadmap = Array.isArray(report?.roadmap) ? report.roadmap : []
  const progress =
    report?.roadmap_progress && typeof report.roadmap_progress === "object"
      ? report.roadmap_progress
      : {}

  return roadmap
    .map((phase, index) => {
      const phaseId = phase?.phase ?? index + 1
      const actions = Array.isArray(phase?.actions) ? phase.actions : []
      const completedCount = actions.filter((_, actionIndex) =>
        Boolean(progress[`${phaseId}-${actionIndex}`]),
      ).length
      const allCompleted =
        actions.length > 0 && completedCount === actions.length
      return {
        index,
        phaseId,
        title: phase?.title || `Phase ${phaseId}`,
        totalCount: actions.length,
        completedCount,
        allCompleted,
        unlocked: index === 0,
      }
    })
    .map((entry, index, list) => ({
      ...entry,
      unlocked: index === 0 ? true : list[index - 1].allCompleted,
    }))
}

export function toggleRoadmapTask(reportId, user, taskKey) {
  if (!reportId || !user?.id || !taskKey) return null
  const cleanEmail = user.email ? String(user.email).trim().toLowerCase() : ""
  const [phaseIdStr] = String(taskKey).split("-")
  const reports = getAllSkillReports()
  let updatedReport = null
  let newlyUnlockedPhase = null

  const next = reports.map((report) => {
    const emailMatches =
      !cleanEmail ||
      !report.user_email ||
      String(report.user_email).trim().toLowerCase() === cleanEmail
    if (report.id !== reportId || report.user_id !== user.id || !emailMatches) {
      return report
    }

    const beforeLockState = getRoadmapLockState(report)
    const targetEntry = beforeLockState.find(
      (item) => String(item.phaseId) === String(phaseIdStr),
    )
    if (!targetEntry || !targetEntry.unlocked) {
      // Do not allow toggling tasks in locked weeks
      return report
    }

    const prevProgress =
      report.roadmap_progress && typeof report.roadmap_progress === "object"
        ? report.roadmap_progress
        : {}
    const nextProgress = {
      ...prevProgress,
      [taskKey]: !prevProgress[taskKey],
    }

    const candidate = {
      ...report,
      roadmap_progress: nextProgress,
    }
    const afterLockState = getRoadmapLockState(candidate)
    const unlockedWeeks = afterLockState
      .filter((item) => item.unlocked)
      .map((item) => item.phaseId)

    const nextUnlocked = afterLockState.find(
      (item, idx) => item.unlocked && !beforeLockState[idx]?.unlocked,
    )
    if (nextUnlocked) {
      newlyUnlockedPhase = nextUnlocked
    }

    updatedReport = {
      ...candidate,
      unlocked_weeks: unlockedWeeks,
    }
    return updatedReport
  })

  if (updatedReport) {
    writeJson(STORAGE_KEYS.skillReports, next)
    return { report: updatedReport, newlyUnlockedPhase }
  }
  return null
}

// Interview Prep (per user_id)
function getAllInterviewPrepMap() {
  ensureStoreInitialized()
  const map = readJson(STORAGE_KEYS.interviewPrep, {})
  return map && typeof map === "object" && !Array.isArray(map) ? map : {}
}

export function getUserInterviewPrep(userId) {
  if (!userId) return null
  return getAllInterviewPrepMap()[userId] || null
}

export function saveUserInterviewPrep(userId, payload) {
  if (!userId) return null
  const map = getAllInterviewPrepMap()
  const record = sanitizePrivateValue({
    user_id: userId,
    target_role: String(payload?.target_role || ""),
    missing_skills: Array.isArray(payload?.missing_skills)
      ? payload.missing_skills
      : [],
    questions: Array.isArray(payload?.questions) ? payload.questions : [],
    answers:
      payload?.answers && typeof payload.answers === "object"
        ? payload.answers
        : {},
    last_score: Number.isFinite(Number(payload?.last_score))
      ? Number(payload.last_score)
      : 0,
    total_questions: Number.isFinite(Number(payload?.total_questions))
      ? Number(payload.total_questions)
      : 15,
    readiness_percent: Number.isFinite(Number(payload?.readiness_percent))
      ? Number(payload.readiness_percent)
      : 0,
    updated_at: new Date().toISOString(),
  })
  writeJson(STORAGE_KEYS.interviewPrep, {
    ...map,
    [userId]: record,
  })
  return record
}

// Resume Builder (per user_id)
function getAllUserResumesMap() {
  ensureStoreInitialized()
  const map = readJson(STORAGE_KEYS.userResumes, {})
  return map && typeof map === "object" && !Array.isArray(map) ? map : {}
}

export function getUserResume(userId) {
  if (!userId) return null
  return getAllUserResumesMap()[userId] || null
}

export function saveUserResume(userId, resumeData) {
  if (!userId) return null
  const map = getAllUserResumesMap()
  const record = {
    ...sanitizePrivateValue(resumeData),
    user_id: userId,
    updated_at: new Date().toISOString(),
  }
  writeJson(STORAGE_KEYS.userResumes, {
    ...map,
    [userId]: record,
  })
  return record
}

// Daily Challenge Streak (per user_id)
export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function getOffsetDateKey(daysOffset = 0, baseDate = new Date()) {
  const d = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
  )
  d.setDate(d.getDate() + daysOffset)
  return getLocalDateKey(d)
}

function getAllDailyStreaksMap() {
  ensureStoreInitialized()
  const map = readJson(STORAGE_KEYS.dailyStreaks, {})
  return map && typeof map === "object" && !Array.isArray(map) ? map : {}
}

export function getUserDailyStreak(userId, baseDate = new Date()) {
  if (!userId) {
    return {
      user_id: null,
      streak: 0,
      completedToday: false,
      lastCompletedDate: null,
      completedDates: [],
    }
  }
  const todayKey = getLocalDateKey(baseDate)
  const yesterdayKey = getOffsetDateKey(-1, baseDate)
  const raw = getAllDailyStreaksMap()[userId]
  const completedDates = Array.isArray(raw?.completedDates)
    ? Array.from(new Set(raw.completedDates))
    : []
  const lastCompletedDate = raw?.lastCompletedDate || null
  const completedToday =
    lastCompletedDate === todayKey || completedDates.includes(todayKey)

  // If user missed a day (neither today nor yesterday completed), reset effective streak to 0
  let effectiveStreak = 0
  if (lastCompletedDate === todayKey || lastCompletedDate === yesterdayKey) {
    effectiveStreak = Math.max(0, Number(raw?.streak) || 0)
  }

  return {
    user_id: userId,
    streak: effectiveStreak,
    completedToday,
    lastCompletedDate,
    completedDates,
  }
}

export function completeDailyChallenge(userId, baseDate = new Date()) {
  if (!userId) return null
  const todayKey = getLocalDateKey(baseDate)
  const current = getUserDailyStreak(userId, baseDate)
  if (current.completedToday) {
    return current
  }

  const nextStreak = current.streak + 1
  const nextDates = Array.from(
    new Set([...current.completedDates, todayKey]),
  ).sort()
  const record = {
    user_id: userId,
    streak: nextStreak,
    lastCompletedDate: todayKey,
    completedDates: nextDates,
    updated_at: new Date().toISOString(),
  }

  const map = getAllDailyStreaksMap()
  writeJson(STORAGE_KEYS.dailyStreaks, {
    ...map,
    [userId]: record,
  })

  return {
    user_id: userId,
    streak: nextStreak,
    completedToday: true,
    lastCompletedDate: todayKey,
    completedDates: nextDates,
  }
}

// AI Mentor chat history (strictly scoped per user_id, stored only in this browser)
const MAX_MENTOR_MESSAGES = 80

function getAllMentorChatsMap() {
  ensureStoreInitialized()
  const map = readJson(STORAGE_KEYS.mentorChats, {})
  return map && typeof map === "object" && !Array.isArray(map) ? map : {}
}

export function getUserMentorChat(userId) {
  if (!userId) return null
  const record = getAllMentorChatsMap()[userId]
  if (!record || record.user_id !== userId) return null
  return {
    user_id: userId,
    context_key: String(record.context_key || ""),
    messages: Array.isArray(record.messages) ? record.messages : [],
    updated_at: record.updated_at || null,
  }
}

export function saveUserMentorChat(userId, { contextKey, messages }) {
  if (!userId) return null
  const map = getAllMentorChatsMap()
  const safeMessages = (Array.isArray(messages) ? messages : [])
    .filter(
      (message) =>
        message &&
        (message.role === "user" || message.role === "assistant") &&
        message.text,
    )
    .slice(-MAX_MENTOR_MESSAGES)
    .map((message) => ({
      id: String(message.id || generateId("msg")),
      role: message.role,
      text: sanitizeStoredText(message.text),
      kind: message.kind || "chat",
      created_at: message.created_at || new Date().toISOString(),
    }))

  const record = {
    user_id: userId,
    context_key: String(contextKey || ""),
    messages: safeMessages,
    updated_at: new Date().toISOString(),
  }

  writeJson(STORAGE_KEYS.mentorChats, {
    ...map,
    [userId]: record,
  })
  return record
}
