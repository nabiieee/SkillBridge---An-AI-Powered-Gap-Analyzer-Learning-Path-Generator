import { supabase, supabaseConfigured } from "./supabaseClient.js"

import { sanitizePrivateValue, sanitizeStoredText } from "./privacy.js"

import { INTERVIEW_RESULT_STATUSES } from "./store.js"

function requireSupabase() {
  if (!supabase) throw new Error("Supabase is not configured.")

  return supabase
}

export function isSupabaseUnavailable(error) {
  return (
    error?.name === "AuthRetryableFetchError" ||
    error instanceof TypeError ||
    !Number.isInteger(error?.status) ||
    error.status >= 500
  )
}

function throwOnError({ data, error }) {
  if (error) throw error

  return data
}

function countOrThrow(result) {
  if (result.error) throw result.error

  return result.count || 0
}

function mapProfile(profile, skills = []) {
  return {
    id: profile.id,

    userId: profile.id,

    fullName: profile.name || "",

    email: profile.email || "",

    role: profile.role,

    isActive: profile.is_active !== false,

    applicationStatus: profile.application_status || "Pending",

    skills,

    createdAt: profile.created_at,
  }
}

function mapJob(job) {
  return {
    id: job.id,

    title: job.title,

    company: job.company,

    location: job.location,

    jobType: job.job_type,

    salary: job.salary,

    requiredSkills: job.required_skills || [],

    description: job.description,

    lastDate: job.last_date || "",

    createdAt: job.created_at,

    updatedAt: job.updated_at,
  }
}

function mapApplication(application) {
  return {
    id: application.id,

    jobId: application.job_id,

    jobTitle: application.job_title,

    userId: application.user_id,

    userName: application.user_name,

    status: application.status,

    appliedAt: application.created_at,
  }
}

function mapInterview(interview) {
  return {
    id: interview.id,

    applicationId: interview.application_id,

    userId: interview.user_id,

    userName: interview.user_name,

    jobId: interview.job_id,

    jobTitle: interview.job_title,

    company: interview.company,

    scheduledAt: interview.scheduled_at,

    mode: interview.mode,

    meetingDetails: interview.meeting_details || "",

    interviewerName: interview.interviewer_name,

    note: interview.note || "",

    resultStatus: interview.result_status || null,

    score: Number.isInteger(interview.score) ? interview.score : null,

    feedback: interview.feedback || "",

    nextStep: interview.next_step || "",

    createdAt: interview.created_at,

    updatedAt: interview.updated_at,
  }
}

function mapAnalysis(analysis) {
  const missingSkills = analysis.missing_skills || []

  return {
    id: analysis.id,

    user_id: analysis.user_id,

    user_name: analysis.user_name,

    user_email: analysis.user_email,

    target_role: analysis.target_role,

    match_percent: analysis.match_score,

    missing_skills: missingSkills,

    gaps: missingSkills.map((name) => ({
      name,
      priority: "medium",
      found: false,
    })),

    strengths: [],

    detected_skills: [],

    summary: analysis.summary || "",

    roadmap: [],

    roadmap_progress: {},

    unlocked_weeks: [1],

    created_at: analysis.created_at,
  }
}

function mapDailyStreak(userId, record) {
  const dateKey = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

  const today = new Date()

  const todayKey = dateKey(today)

  const yesterday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 1,
  )

  const yesterdayKey = dateKey(yesterday)

  const completedDates = Array.isArray(record?.completedDates)
    ? record.completedDates
    : []

  const lastCompletedDate = record?.lastCompletedDate || null

  return {
    user_id: userId,

    streak: [todayKey, yesterdayKey].includes(lastCompletedDate)
      ? Math.max(0, Number(record?.streak) || 0)
      : 0,

    completedToday:
      lastCompletedDate === todayKey || completedDates.includes(todayKey),

    lastCompletedDate,

    completedDates,
  }
}

export async function registerWithSupabase({
  fullName,
  email,
  password,
  skills,
}) {
  const client = requireSupabase()

  const { data, error } = await client.auth.signUp({
    email: email.trim().toLowerCase(),

    password,

    options: {
      data: { name: fullName.trim(), skills, role: "user" },
    },
  })

  if (error) throw error

  if (!data.user)
    throw new Error("Supabase did not return a user after signup.")

  return { user: data.user, session: data.session }
}

async function signIn(email, password, expectedRole) {
  const client = requireSupabase()

  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim().toLowerCase(),

    password,
  })

  if (error) throw error

  if (!data.user)
    throw new Error("Supabase did not return a user after sign-in.")

  const profile = throwOnError(
    await client

      .from("profiles")

      .select("id, name, email, role, is_active, created_at")

      .eq("id", data.user.id)

      .single(),
  )

  if (profile.role !== expectedRole) {
    await client.auth.signOut()

    throw new Error(
      expectedRole === "admin"
        ? "This account does not have administrator access."
        : "Admin accounts must sign in through the Admin Login portal.",
    )
  }

  if (expectedRole === "user" && profile.is_active === false) {
    await client.auth.signOut()

    const error = new Error("Your account has been deactivated by Admin")

    error.status = 403

    throw error
  }

  const skillsResult = await client

    .from("user_data")

    .select("value")

    .eq("user_id", data.user.id)

    .eq("key", "skills")

    .maybeSingle()

  if (skillsResult.error) throw skillsResult.error

  return {
    role: profile.role,

    userId: profile.id,

    email: profile.email,

    fullName: profile.name,

    skills: Array.isArray(skillsResult.data?.value)
      ? skillsResult.data.value
      : [],

    loggedInAt: new Date().toISOString(),
  }
}

export function signInUserWithSupabase(email, password) {
  return signIn(email, password, "user")
}

export function signInAdminWithSupabase(email, password) {
  return signIn(email, password, "admin")
}

export async function signOutSupabase() {
  if (!supabase) return

  const { error } = await supabase.auth.signOut()

  if (error) throw error
}

export async function getSupabaseAccessToken() {
  if (!supabase) return null

  const { data, error } = await supabase.auth.getSession()

  if (error) throw error

  return data.session?.access_token || null
}

export async function fetchUserDashboardData(userId) {
  const client = requireSupabase()

  const [
    profileResult,

    userDataResult,

    jobsResult,

    applicationsResult,

    analysesResult,

    interviewsResult,
  ] = await Promise.all([
    client
      .from("profiles")
      .select("id, name, email, role, is_active, created_at")
      .eq("id", userId)
      .single(),

    client.from("user_data").select("key, value").eq("user_id", userId),

    client.from("jobs").select("*").order("created_at", { ascending: false }),

    client

      .from("applications")

      .select("*")

      .eq("user_id", userId)

      .order("created_at", { ascending: false }),

    client

      .from("resume_analysis")

      .select("*")

      .eq("user_id", userId)

      .order("created_at", { ascending: false }),

    client

      .from("interviews")

      .select("*")

      .eq("user_id", userId)

      .order("scheduled_at", { ascending: true }),
  ])

  const profile = throwOnError(profileResult)

  const userDataRows = throwOnError(userDataResult)

  const userData = Object.fromEntries(
    userDataRows.map(({ key, value }) => [key, value]),
  )

  const skills = Array.isArray(userData.skills) ? userData.skills : []

  const resumeSkills = Array.isArray(userData.resume_skills)
    ? userData.resume_skills
    : []

  return {
    user: mapProfile(profile, skills),

    resumeSkills,

    hasResumeSkills: Object.prototype.hasOwnProperty.call(
      userData,
      "resume_skills",
    ),

    jobs: throwOnError(jobsResult).map(mapJob),

    applications: throwOnError(applicationsResult).map(mapApplication),

    interviews: throwOnError(interviewsResult).map(mapInterview),

    reports: throwOnError(analysesResult).map(mapAnalysis),

    savedJobIds: Array.isArray(userData.saved_jobs) ? userData.saved_jobs : [],

    learningRoadmap:
      userData.learning_roadmap &&
      typeof userData.learning_roadmap === "object" &&
      !Array.isArray(userData.learning_roadmap)
        ? userData.learning_roadmap
        : null,

    interviewPrep: userData.interview_prep || null,

    savedResume: userData.resume_builder || null,

    streakData: mapDailyStreak(userId, userData.daily_streak),

    mentorChat: userData.mentor_chat || null,
  }
}

export async function fetchAdminDashboardData() {
  const client = requireSupabase()

  const [
    profiles,
    jobs,
    applications,
    analyses,
    activities,
    interviews,
    userCount,
    jobCount,
    applicationCount,
    analysisCount,
  ] = await Promise.all([
    client
      .from("profiles")
      .select(
        "id, name, email, role, is_active, application_status, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(500),

    client
      .from("jobs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),

    client
      .from("applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),

    client
      .from("resume_analysis")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),

    client

      .from("activities")

      .select("id, user_id, user_name, action, activity_type, created_at")

      .order("created_at", { ascending: false })

      .limit(10),

    client
      .from("interviews")
      .select("*")
      .order("scheduled_at", { ascending: true })
      .limit(500),

    client
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "user"),

    client.from("jobs").select("id", { count: "exact", head: true }),

    client.from("applications").select("id", { count: "exact", head: true }),

    client.from("resume_analysis").select("id", { count: "exact", head: true }),
  ])

  const profileRows = throwOnError(profiles).filter(
    (profile) => profile.role === "user",
  )

  const userData = throwOnError(
    await client

      .from("user_data")

      .select("user_id, key, value")

      .in("key", ["skills", "learning_roadmap", "interview_prep"]),
  )

  const userDataById = new Map()

  for (const row of userData) {
    const records = userDataById.get(row.user_id) || {}

    records[row.key] = row.value

    userDataById.set(row.user_id, records)
  }

  const analysisRows = throwOnError(analyses)

  const missingProfileIds = Array.from(
    new Set(
      analysisRows

        .filter(
          (row) =>
            row.user_id &&
            (!row.user_name ||
              ["guest", "learner", "user"].includes(
                String(row.user_name).trim().toLowerCase(),
              )) &&
            !profileRows.some((profile) => profile.id === row.user_id),
        )

        .map((row) => row.user_id),
    ),
  )

  const missingProfiles = missingProfileIds.length
    ? throwOnError(
        await client

          .from("profiles")

          .select("id, name, email, role, is_active, created_at")

          .in("id", missingProfileIds),
      ).filter((profile) => profile.role === "user")
    : []

  const allUserProfiles = [...profileRows, ...missingProfiles]

  const profilesById = new Map(
    allUserProfiles.map((profile) => [profile.id, profile]),
  )

  const jobRows = throwOnError(jobs).map(mapJob)

  const applicationRows = throwOnError(applications).map(mapApplication)

  const reportRows = analysisRows.map((row) => {
    const profile = profilesById.get(row.user_id)

    const storedName = String(row.user_name || "").trim()

    return {
      ...mapAnalysis(row),

      user_name:
        storedName &&
        !["guest", "learner", "user"].includes(storedName.toLowerCase())
          ? storedName
          : profile?.name ||
            (allUserProfiles.length === 1 ? allUserProfiles[0].name : ""),

      user_email: row.user_email || profile?.email || "",
    }
  })

  return {
    users: profileRows.map((profile) => {
      const savedData = userDataById.get(profile.id) || {}

      return {
        ...mapProfile(
          profile,
          Array.isArray(savedData.skills) ? savedData.skills : [],
        ),

        roadmapState:
          savedData.learning_roadmap &&
          typeof savedData.learning_roadmap === "object" &&
          !Array.isArray(savedData.learning_roadmap)
            ? savedData.learning_roadmap
            : null,

        interviewPrep:
          savedData.interview_prep &&
          typeof savedData.interview_prep === "object" &&
          !Array.isArray(savedData.interview_prep)
            ? savedData.interview_prep
            : null,
      }
    }),

    jobs: jobRows,

    applications: applicationRows,

    interviews: throwOnError(interviews).map(mapInterview),

    reports: reportRows,

    activities: throwOnError(activities),

    counts: {
      users: countOrThrow(userCount),

      jobs: countOrThrow(jobCount),

      applications: countOrThrow(applicationCount),

      analyses: countOrThrow(analysisCount),
    },
  }
}

export function subscribeAdminData(callback) {
  if (!supabase) return () => {}

  const channel = supabase

    .channel("skillbridge-admin-data")

    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "profiles" },
      callback,
    )

    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "resume_analysis" },
      callback,
    )

    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "applications" },
      callback,
    )

    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "interviews" },
      callback,
    )

    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "activities" },
      callback,
    )

    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "jobs" },
      callback,
    )

    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

export function subscribeUserInterviews(userId, callback) {
  if (!supabase || !userId) return () => {}

  const channel = supabase

    .channel(`skillbridge-user-interviews-${userId}`)

    .on(
      "postgres_changes",

      { event: "*", schema: "public", table: "interviews" },

      callback,
    )

    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

export async function saveSupabaseResumeAnalysis(user, analysis) {
  const client = requireSupabase()

  const gaps = Array.isArray(analysis.gaps) ? analysis.gaps : []

  const missingSkills = gaps

    .map((gap) => (typeof gap === "string" ? gap : gap?.name))

    .filter(Boolean)

    .map(String)

  return throwOnError(
    await client

      .from("resume_analysis")

      .insert({
        user_id: user.id,

        user_name: user.fullName || null,

        user_email: user.email || null,

        target_role: String(analysis.targetRole || "Unknown Role"),

        match_score: Math.max(
          0,
          Math.min(100, Math.round(Number(analysis.matchScore) || 0)),
        ),

        missing_skills: missingSkills,

        summary: sanitizeStoredText(analysis.summary),
      })

      .select(
        "id, user_id, user_name, user_email, target_role, match_score, missing_skills, summary, created_at",
      )

      .single(),
  )
}

export async function createSupabaseActivity(
  user,
  action,
  activityType = "general",
) {
  const client = requireSupabase()

  const userId = user?.id || user?.userId

  if (!userId) throw new Error("A signed-in user is required to log activity.")

  throwOnError(
    await client.from("activities").insert({
      user_id: userId,

      user_name: user.fullName || user.name || null,

      action: String(action || "").trim(),

      activity_type: activityType,
    }),
  )
}

export async function updateSupabaseUserActiveStatus(userId, isActive) {
  const { data, error } = await requireSupabase().functions.invoke(
    "server/admin/users",
    {
      body: { action: "set-status", userId, isActive: Boolean(isActive) },
    },
  )

  return throwOnError({ data, error })
}

export async function updateSupabaseUserApplicationStatus(
  userId,
  applicationStatus,
) {
  const { data, error } = await requireSupabase().functions.invoke(
    "server/admin/users",
    {
      body: { action: "set-application-status", userId, applicationStatus },
    },
  )

  return throwOnError({ data, error })
}

export async function resetSupabaseUserApplicationStatuses() {
  const { data, error } = await requireSupabase().functions.invoke(
    "server/admin/users",
    {
      body: { action: "reset-application-statuses" },
    },
  )

  return throwOnError({ data, error })
}

export async function deleteSupabaseUser(userId) {
  const { data, error } = await requireSupabase().functions.invoke(
    "server/admin/users",
    {
      body: { action: "delete", userId },
    },
  )

  return throwOnError({ data, error })
}

export async function saveSupabaseUserData(userId, key, value) {
  const client = requireSupabase()

  return throwOnError(
    await client.from("user_data").upsert(
      {
        user_id: userId,
        key,
        value: sanitizePrivateValue(value),
        updated_at: new Date().toISOString(),
      },

      { onConflict: "user_id,key" },
    ),
  )
}

export async function fetchSupabaseUserData(userId, key) {
  const client = requireSupabase()

  const row = throwOnError(
    await client

      .from("user_data")

      .select("value")

      .eq("user_id", userId)

      .eq("key", key)

      .maybeSingle(),
  )

  return row?.value ?? null
}

export async function createSupabaseJob(job) {
  const client = requireSupabase()

  const row = {
    title: job.title.trim(),

    company: job.company.trim(),

    location: job.location.trim(),

    job_type: job.jobType,

    salary: job.salary.trim(),

    required_skills: job.requiredSkills,

    description: job.description.trim(),

    last_date: job.lastDate || null,
  }

  return mapJob(
    throwOnError(await client.from("jobs").insert(row).select("*").single()),
  )
}

export async function updateSupabaseJob(jobId, job) {
  const client = requireSupabase()

  const row = {
    title: job.title.trim(),

    company: job.company.trim(),

    location: job.location.trim(),

    job_type: job.jobType,

    salary: job.salary.trim(),

    required_skills: job.requiredSkills,

    description: job.description.trim(),

    last_date: job.lastDate || null,

    updated_at: new Date().toISOString(),
  }

  return mapJob(
    throwOnError(
      await client
        .from("jobs")
        .update(row)
        .eq("id", jobId)
        .select("*")
        .single(),
    ),
  )
}

export async function deleteSupabaseJob(jobId) {
  const client = requireSupabase()

  throwOnError(await client.from("jobs").delete().eq("id", jobId))
}

export async function deleteSupabaseResumeAnalysis(analysisId) {
  const client = requireSupabase()

  throwOnError(
    await client.from("resume_analysis").delete().eq("id", analysisId),
  )
}

export async function deleteAllSupabaseResumeAnalyses() {
  const client = requireSupabase()

  throwOnError(
    await client.from("resume_analysis").delete().not("id", "is", null),
  )
}

export async function deleteSupabaseActivity(activityId) {
  const client = requireSupabase()

  throwOnError(await client.from("activities").delete().eq("id", activityId))
}

export async function deleteAllSupabaseActivities() {
  const client = requireSupabase()

  throwOnError(await client.from("activities").delete().not("id", "is", null))
}

export async function createSupabaseApplication(job, user) {
  const client = requireSupabase()

  return mapApplication(
    throwOnError(
      await client

        .from("applications")

        .insert({
          user_id: user.id,

          user_name: user.fullName,

          job_id: job.id,

          job_title: job.title,

          status: "Pending",
        })

        .select("*")

        .single(),
    ),
  )
}

export async function updateSupabaseApplication(applicationId, status) {
  const client = requireSupabase()

  return mapApplication(
    throwOnError(
      await client

        .from("applications")

        .update({ status })

        .eq("id", applicationId)

        .select("*")

        .single(),
    ),
  )
}

export async function saveSupabaseInterview(
  application,
  job,
  interviewDetails,
) {
  const client = requireSupabase()

  const existing = throwOnError(
    await client

      .from("interviews")

      .select("result_status, score, feedback, next_step")

      .eq("application_id", application.id)

      .maybeSingle(),
  )

  return mapInterview(
    throwOnError(
      await client

        .from("interviews")

        .upsert(
          {
            application_id: application.id,

            user_id: application.userId,

            user_name: application.userName,

            job_id: job.id,

            job_title: job.title,

            company: job.company,

            scheduled_at: interviewDetails.scheduledAt,

            mode: interviewDetails.mode,

            meeting_details: String(
              interviewDetails.meetingDetails || "",
            ).trim(),

            interviewer_name: String(
              interviewDetails.interviewerName || "",
            ).trim(),

            note: String(interviewDetails.note || "").trim(),

            result_status: existing?.result_status || null,

            score: existing?.score ?? null,

            feedback: existing?.feedback || "",

            next_step: existing?.next_step || null,

            updated_at: new Date().toISOString(),
          },

          { onConflict: "application_id" },
        )

        .select("*")

        .single(),
    ),
  )
}

export async function saveSupabaseInterviewResult(application, job, result) {
  if (!INTERVIEW_RESULT_STATUSES.includes(result.resultStatus)) {
    throw new Error("Invalid interview result status.")
  }

  const client = requireSupabase()

  const resultFields = {
    result_status: result.resultStatus,

    score: result.score,

    feedback: String(result.feedback || "").trim(),

    next_step: result.nextStep,

    updated_at: new Date().toISOString(),
  }

  const existing = throwOnError(
    await client

      .from("interviews")

      .select("application_id")

      .eq("application_id", application.id)

      .maybeSingle(),
  )

  const query = existing
    ? client

        .from("interviews")

        .update(resultFields)

        .eq("application_id", application.id)
    : client.from("interviews").insert({
        application_id: application.id,

        user_id: application.userId,

        user_name: application.userName || "Candidate",

        job_id: job?.id || application.jobId || null,

        job_title: job?.title || application.jobTitle || "Job",

        company: job?.company || "",

        scheduled_at: null,

        mode: null,

        meeting_details: null,

        interviewer_name: null,

        note: "",

        ...resultFields,
      })

  return mapInterview(
    throwOnError(await query.select("*").single()),
  )
}

export async function deleteSupabaseInterview(applicationId) {
  const client = requireSupabase()

  throwOnError(
    await client
      .from("interviews")
      .delete()
      .eq("application_id", applicationId),
  )
}

export async function deleteSupabaseApplication(applicationId) {
  const client = requireSupabase()

  throwOnError(
    await client.from("applications").delete().eq("id", applicationId),
  )
}

export async function deleteAllSupabaseApplications() {
  const client = requireSupabase()

  throwOnError(await client.from("applications").delete().not("id", "is", null))
}

export { supabaseConfigured }
