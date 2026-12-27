import { getRoadmapLockState } from "./store.js";
import { pickPracticeQuestions } from "./interviewQuestions.js";

// Privacy: AI Mentor replies are generated in the browser from the signed-in
// user's skill report, roadmap, and interview prep already saved in localStorage.
// Name, email, resume text, skills, and scores are NOT sent to any external API.
// An external model must not be added unless the user explicitly consents.

const WEEK_LABELS = ["Week 1–2", "Week 3–4", "Week 5–6", "Week 7–8"];

export const MENTOR_SUGGESTIONS = [
  "Explain my missing skills",
  "Give me today's plan",
  "Interview tips",
  "Motivate me",
];

const SKILL_STEPS = {
  "REST APIs": [
    "Learn HTTP methods (GET, POST, PUT, PATCH, DELETE) and status codes 200, 201, 400, 401, and 404.",
    "Design resource URLs such as /users and /users/42. Use nouns, and let the method describe the action.",
    "Build one small JSON API (Express or FastAPI) with create, read, update, and delete.",
    "Test those endpoints in Postman and write down one error case for each route.",
  ],
  Testing: [
    "Write one unit test for a pure function you already understand (arrange, act, assert).",
    "Learn the test pyramid: many unit tests, fewer integration tests, very few end-to-end tests.",
    "Add one integration test that hits a real function boundary, such as an API handler plus fake data.",
    "Run the suite, fix one failure, and note what the test protected you from.",
  ],
  "Cloud & Deployment": [
    "Package a tiny app with Docker so it runs the same on your laptop and on a server.",
    "Push the image and deploy it once (Render, Railway, or a free cloud tier).",
    "Add a /health route and confirm the host restarts the app when it fails.",
    "Move secrets into environment variables and never commit them.",
  ],
  JavaScript: [
    "Review let/const, functions, arrays (map, filter), and objects with 20 minutes of practice.",
    "Write one small interactive page that handles a click and updates the DOM or React state.",
    "Explain a closure and a Promise out loud in two sentences each.",
    "Debug one error from the console instead of guessing.",
  ],
  React: [
    "Rebuild one screen with components, props, and useState.",
    "Add useEffect only for a real side effect, and return a cleanup if you subscribe or fetch.",
    "Render a list with stable keys and lift shared state to the parent that owns it.",
    "Ship the screen: loading, empty, and error states all visible.",
  ],
  "Node.js": [
    "Create an Express server with one GET route that returns JSON.",
    "Read configuration from process.env instead of hardcoding ports or secrets.",
    "Add error-handling middleware so failures return a clear status code.",
    "Log requests and test the route locally.",
  ],
  SQL: [
    "Write SELECT, WHERE, ORDER BY, and LIMIT queries on a small table.",
    "Practice INNER JOIN and LEFT JOIN and say which rows each one keeps.",
    "Add a primary key and one index on a column you filter often.",
    "Use a parameterized query so user input never becomes SQL.",
  ],
  Git: [
    "Make a small change, then git status, git add, and a clear commit message.",
    "Create a branch, merge it, and read the diff before you merge.",
    "Practice git stash so you can switch tasks without losing work.",
    "Know git revert for shared branches. Avoid rewriting history that others already pulled.",
  ],
  Python: [
    "Practice lists, dicts, functions, and a virtual environment for this project only.",
    "Read a CSV with pandas or the csv module and print three summary numbers.",
    "Write one function with a clear input and output, plus a tiny test.",
    "Save the script in Git with a one-line README of how to run it.",
  ],
  Statistics: [
    "Compute mean, median, and standard deviation on a small dataset and say which one outliers move.",
    "State a hypothesis in one sentence before you calculate anything.",
    "Explain a p-value in plain language: how surprising the data is if nothing changed.",
    "Do not call a correlation a cause. Name one other explanation.",
  ],
  "Machine Learning": [
    "Split data into train and test before any scaling or encoding.",
    "Train one simple model and compare it with a majority-class baseline.",
    "Look at precision and recall, not only accuracy.",
    "Write three bullets: what the model got wrong and what you would try next.",
  ],
  "Deep Learning": [
    "Sketch a small network: input, one hidden layer, output, and a loss function.",
    "Train on a tiny dataset and watch train loss versus validation loss.",
    "If validation loss rises while train loss falls, you are overfitting. Simplify or add data.",
    "Save the model and reload it once so you know the artifact works.",
  ],
  Docker: [
    "Write a Dockerfile that installs dependencies and starts your app.",
    "Build the image and run the container locally on a published port.",
    "Pass config with environment variables, not files baked into the image.",
    "Push the image or document the exact docker run command in your README.",
  ],
  Kubernetes: [
    "Run the app as a Deployment with at least two replicas.",
    "Expose it with a Service and confirm both pods receive traffic.",
    "Add a readiness probe so traffic waits until the app is actually up.",
    "Change the image tag and watch a rolling update.",
  ],
  "CI/CD": [
    "Add a pipeline that installs dependencies and runs tests on every push.",
    "Fail the pipeline when tests fail. Do not deploy a red build.",
    "Add one deploy job that runs only on the main branch.",
    "Read the log of a failed run and fix the real error, not just the last line.",
  ],
  Linux: [
    "Practice pwd, ls, cd, and reading a file with less or cat.",
    "Use chmod to understand owner, group, and other permissions.",
    "Follow a live log with tail and find a process with ps.",
    "Chain two commands with a pipe, such as listing files and filtering a name.",
  ],
};

function firstName(fullName) {
  const name = String(fullName || "").trim().split(/\s+/)[0];
  return name || "there";
}

function shortenRole(role) {
  const clean = String(role || "").trim();
  if (!clean) return "your target role";
  return clean.replace(/\s+Engineer$/i, "").trim() || clean;
}

function formatList(items) {
  const list = (items || []).filter(Boolean);
  if (list.length === 0) return "";
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;
}

function stepsFor(skill) {
  if (SKILL_STEPS[skill]) return SKILL_STEPS[skill];
  return [
    `Learn the core terms and one real job use of ${skill}.`,
    `Follow one short tutorial and type the example yourself. Do not only watch it.`,
    `Build a tiny project that proves ${skill} and write what you decided.`,
    `Explain ${skill} out loud in under two minutes, including one trade-off.`,
  ];
}

function numbered(lines) {
  return lines.map((line, index) => `${index + 1}. ${line}`).join("\n");
}

export function buildMentorContext({ user, report, interviewPrep, streak }) {
  const missingSkills = Array.isArray(report?.missing_skills)
    ? report.missing_skills.map((skill) => String(skill).trim()).filter(Boolean)
    : [];
  const detectedSkills = Array.isArray(report?.detected_skills)
    ? report.detected_skills.map((skill) => String(skill).trim()).filter(Boolean)
    : [];
  const roadmap = Array.isArray(report?.roadmap) ? report.roadmap : [];
  const lockState = report ? getRoadmapLockState(report) : [];
  const progress =
    report?.roadmap_progress && typeof report.roadmap_progress === "object"
      ? report.roadmap_progress
      : {};

  const weeks = roadmap.map((phase, index) => {
    const state = lockState[index] || {
      phaseId: phase?.phase ?? index + 1,
      unlocked: index === 0,
      allCompleted: false,
      completedCount: 0,
      totalCount: Array.isArray(phase?.actions) ? phase.actions.length : 0,
    };
    const actions = Array.isArray(phase?.actions) ? phase.actions.filter(Boolean) : [];
    const pendingActions = actions.filter(
      (_, actionIndex) => !progress[`${state.phaseId}-${actionIndex}`],
    );
    return {
      label: WEEK_LABELS[index] || phase?.duration || `Phase ${state.phaseId}`,
      title: phase?.title || `Phase ${state.phaseId}`,
      skills: Array.isArray(phase?.skills) ? phase.skills.filter(Boolean) : [],
      actions,
      pendingActions,
      unlocked: Boolean(state.unlocked),
      allCompleted: Boolean(state.allCompleted),
      completedCount: state.completedCount || 0,
      totalCount: state.totalCount || actions.length,
    };
  });

  const completedTasks = weeks.reduce((sum, week) => sum + week.completedCount, 0);
  const totalTasks = weeks.reduce((sum, week) => sum + week.totalCount, 0);
  const currentWeek =
    weeks.find((week) => week.unlocked && !week.allCompleted) ||
    [...weeks].reverse().find((week) => week.unlocked) ||
    null;
  const nextLockedWeek = weeks.find((week) => !week.unlocked) || null;
  const answers =
    interviewPrep?.answers && typeof interviewPrep.answers === "object"
      ? interviewPrep.answers
      : {};
  const interviewTotal = Number(interviewPrep?.total_questions) || 15;
  const interviewScore = Number.isFinite(Number(interviewPrep?.last_score))
    ? Number(interviewPrep.last_score)
    : 0;
  const interviewAttempted = Object.keys(answers).length > 0 || interviewScore > 0;
  const prepQuestions = Array.isArray(interviewPrep?.questions)
    ? interviewPrep.questions.map((item) => item?.question).filter(Boolean)
    : [];

  const matchPercent = Number.isFinite(Number(report?.match_percent))
    ? Number(report.match_percent)
    : null;

  const contextKey = [
    user?.id || "",
    report?.id || "none",
    matchPercent ?? "na",
    missingSkills.join("|"),
    `${completedTasks}/${totalTasks}`,
    interviewAttempted ? interviewScore : "none",
    currentWeek?.label || "none",
  ].join("::");

  return {
    userId: user?.id || null,
    userName: user?.fullName || "there",
    firstName: firstName(user?.fullName),
    hasReport: Boolean(report),
    targetRole: report?.target_role || "your target role",
    roleShort: shortenRole(report?.target_role),
    matchPercent,
    detectedSkills,
    missingSkills,
    weeks,
    completedTasks,
    totalTasks,
    currentWeek,
    nextLockedWeek,
    interviewScore,
    interviewTotal,
    interviewAttempted,
    prepQuestions,
    streak: Number(streak?.streak) || 0,
    completedToday: Boolean(streak?.completedToday),
    contextKey,
  };
}

export function buildMentorGreeting(context) {
  const name = context.firstName;
  if (!context.hasReport) {
    return `Hi ${name}! I'm your AI Mentor on this dashboard. I don't have a skill report for you yet, so I can't see your match % or missing skills. Use Analyze My Resume, then open me again and I'll plan from your real gaps.`;
  }

  const primary = context.missingSkills[0];
  const match = `${context.matchPercent}%`;
  if (context.missingSkills.length === 1) {
    return `Hi ${name}! I see your match is ${match} for ${context.roleShort}. You are missing ${primary}. Want me to make a plan for it?`;
  }
  if (primary) {
    return `Hi ${name}! I see your match is ${match} for ${context.roleShort}. You are missing ${formatList(context.missingSkills.slice(0, 3))}. Want me to make a plan for ${primary}?`;
  }
  return `Hi ${name}! I see your match is ${match} for ${context.roleShort}. I don't see a major missing skill right now. Your roadmap is ${context.completedTasks}/${context.totalTasks} tasks. Want me to make today's plan?`;
}

function wantsHinglish(text) {
  return /\b(mala|majha|majhi|mazha|mazhi|kasa|kase|kashi|shikaych\w*|shikav\w*|aahe|ahe|karaych\w*|pudhe|pudhil|ajun|sang|samja\w*|barobar|nako|havay|kay|tumhi|tula|tuze|tuzya)\b/i.test(
    text,
  );
}

function mentionedSkill(text, context) {
  const lower = text.toLowerCase();
  const pool = [...context.missingSkills, ...context.detectedSkills];
  const direct = [...pool].sort((a, b) => b.length - a.length).find((skill) => lower.includes(skill.toLowerCase()));
  if (direct) return direct;

  const aliases = [
    [/rest\s*api/, "REST APIs"],
    [/cloud|deploy|docker|kubernetes|aws/, "Cloud & Deployment"],
    [/test(ing)?/, "Testing"],
    [/machine learning|\bml\b/, "Machine Learning"],
    [/deep learning/, "Deep Learning"],
    [/javascript|\bjs\b/, "JavaScript"],
    [/react/, "React"],
    [/node/, "Node.js"],
    [/python/, "Python"],
    [/sql|postgres/, "SQL"],
    [/\bgit\b/, "Git"],
  ];
  for (const [pattern, canonical] of aliases) {
    if (!pattern.test(lower)) continue;
    return pool.find((skill) => skill.toLowerCase() === canonical.toLowerCase()) || canonical;
  }
  return null;
}

function detectIntent(text) {
  const lower = text.toLowerCase();
  if (/motivat|encourage|demotivat|give up|hosla|himmat|confidence/.test(lower)) return "motivate";
  if (/question|questions|mcq|quiz|prashn/.test(lower)) return "questions";
  if (/interview tip|interview tips|tips for interview|interview madhe|interview advice/.test(lower)) {
    return "tips";
  }
  if (/what should i learn next|learn next|next skill|what'?s next|whats next|pudhil|locked week/.test(lower)) {
    return "next";
  }
  if (/today'?s plan|todays plan|make (me |my )?a? ?plan|make my plan|daily plan|aajcha plan|aaj cha plan|plan banav|study plan/.test(lower)) {
    return "plan";
  }
  if (/missing skill|explain my gap|my gaps|skill gap|gaps explain/.test(lower)) return "explain";
  if (/roadmap|my progress|week lock|unlocked week|how many tasks/.test(lower)) return "roadmap";
  if (/interview score|my score|readiness|last score/.test(lower)) return "score";
  if (/streak|daily challenge/.test(lower)) return "streak";
  return "general";
}

function isYes(text) {
  return /^(yes|yeah|yep|yup|ok|okay|sure|please|haan|ha+|ho|kar|kara|banav|do it|go ahead)[.!\s]*$/i.test(
    text.trim(),
  );
}

function noReportReply(context, hinglish) {
  if (hinglish) {
    return `${context.firstName}, mala tujha skill report ajun disat nahi. Dashboard var Analyze My Resume open kar. Report save zala ki mi tujhe missing skills ani roadmap week sangen.`;
  }
  return `${context.firstName}, I still don't have your skill report. Use Analyze My Resume on this dashboard. Once it is saved, I can name your match %, missing skills, and the exact roadmap week to do next.`;
}

function progressLine(context, hinglish) {
  if (!context.weeks.length) {
    return hinglish
      ? "Roadmap ajun save nahi aahe."
      : "Your roadmap is not saved yet.";
  }
  const week = context.currentWeek;
  const weekBit = week ? `${week.label} is your current unlocked week` : "no week is unlocked";
  if (hinglish) {
    return `Roadmap progress ${context.completedTasks}/${context.totalTasks} tasks, ani ${weekBit}.`;
  }
  return `Roadmap progress is ${context.completedTasks}/${context.totalTasks} tasks, and ${weekBit}.`;
}

function scoreLine(context, hinglish) {
  if (!context.interviewAttempted) {
    return hinglish
      ? `Interview Prep ajun score nahi (0/${context.interviewTotal}).`
      : `You have not scored Interview Prep yet (0/${context.interviewTotal}).`;
  }
  return hinglish
    ? `Interview Prep cha last score ${context.interviewScore}/${context.interviewTotal} aahe.`
    : `Your Interview Prep last score is ${context.interviewScore}/${context.interviewTotal}.`;
}

function explainReply(context, hinglish) {
  if (!context.hasReport) return noReportReply(context, hinglish);
  if (context.missingSkills.length === 0) {
    return hinglish
      ? `${context.firstName}, ${context.roleShort} sathi motha gap disat nahi. Detected skills: ${formatList(context.detectedSkills) || "none listed"}. ${progressLine(context, true)}`
      : `${context.firstName}, I don't see a major gap for ${context.targetRole}. Skills detected: ${formatList(context.detectedSkills) || "none listed"}. ${progressLine(context, false)}`;
  }
  const details = context.missingSkills.slice(0, 4).map((skill) => {
    const step = stepsFor(skill)[0];
    return `• ${skill} — start here: ${step}`;
  });
  if (hinglish) {
    return `${context.firstName}, tu ${context.roleShort} target kartoy ani match ${context.matchPercent}% aahe.\nDetected: ${formatList(context.detectedSkills) || "none yet"}.\nMissing:\n${details.join("\n")}\n\nPahile ${context.missingSkills[0]} ghe. ${progressLine(context, true)}`;
  }
  return `${context.firstName}, your match is ${context.matchPercent}% for ${context.targetRole}.\nSkills detected: ${formatList(context.detectedSkills) || "none yet"}.\nMissing skills:\n${details.join("\n")}\n\nStart with ${context.missingSkills[0]}. ${progressLine(context, false)}`;
}

function roadmapBlock(context) {
  if (!context.weeks.length) return "No roadmap weeks are saved yet.";
  return context.weeks
    .map((week) => {
      const state = !week.unlocked ? "Locked" : week.allCompleted ? "Done" : "Unlocked";
      const focus = week.pendingActions[0] || week.actions[0] || week.skills[0] || week.title;
      return `• ${week.label} — ${week.title} (${state}). Next task: ${focus}`;
    })
    .join("\n");
}

function planReply(context, hinglish) {
  if (!context.hasReport) return noReportReply(context, hinglish);
  const focus = context.missingSkills[0] || context.currentWeek?.skills?.[0] || context.roleShort;
  const steps = stepsFor(focus).slice(0, 3);
  const todayTasks = (context.currentWeek?.pendingActions || []).slice(0, 3);
  const taskLines = todayTasks.length
    ? todayTasks.map((task) => `• ${task}`).join("\n")
    : "• Review the current week and check off one finished task.";

  if (hinglish) {
    return `${context.firstName}, aajcha plan ${context.roleShort} sathi (match ${context.matchPercent}%):\n\nFocus skill: ${focus}\n${numbered(steps)}\n\nRoadmap weeks:\n${roadmapBlock(context)}\n\nAaj ${context.currentWeek?.label || "Week 1"} madhe he tasks kar:\n${taskLines}\n\n${scoreLine(context, true)} Fakt ek task complete kar, mag pudhcha week unlock hoil.`;
  }
  return `${context.firstName}, here is today's plan for ${context.targetRole} (${context.matchPercent}% match).\n\nFocus skill: ${focus}\n${numbered(steps)}\n\nYour roadmap weeks:\n${roadmapBlock(context)}\n\nDo these on ${context.currentWeek?.label || "the current week"}:\n${taskLines}\n\n${scoreLine(context, false)} Finish one open task to move the week lock forward.`;
}

function nextReply(context, hinglish) {
  if (!context.hasReport) return noReportReply(context, hinglish);
  const week = context.currentWeek;
  const pending = week?.pendingActions?.[0];
  const locked = context.nextLockedWeek;
  const missing = context.missingSkills[0];

  if (pending) {
    const skill = week.skills[0] || missing || "this skill";
    if (hinglish) {
      return `${context.firstName}, pudhe ${week.label} cha task kar: "${pending}". Ha ${skill} cover karto. ${progressLine(context, true)} ${locked ? `${locked.label} ajun locked aahe — ha week complete kela ki to unlock hoil.` : "Pudhcha locked week nahi."}`;
    }
    return `${context.firstName}, learn this next: "${pending}" on ${week.label} (${week.title}). It builds ${skill}. ${progressLine(context, false)} ${locked ? `${locked.label} stays locked until this week is complete. Its first task will be "${locked.pendingActions[0] || locked.actions[0] || locked.title}".` : "Every saved week is already unlocked."}`;
  }

  if (locked) {
    if (hinglish) {
      return `${context.firstName}, current week complete aahe. Pudhcha locked week ${locked.label}: ${locked.title}. Pahila task: "${locked.pendingActions[0] || locked.actions[0] || locked.skills[0] || "start the week"}". Missing skill: ${missing || locked.skills[0] || "review your report"}.`;
    }
    return `${context.firstName}, the next locked week is ${locked.label}: ${locked.title}. Start with "${locked.pendingActions[0] || locked.actions[0] || locked.skills[0] || "the first task"}". Missing skill to pair with it: ${missing || locked.skills[0] || "none listed"}.`;
  }

  if (missing) {
    return hinglish
      ? `${context.firstName}, roadmap weeks purn zalet. Pudhe ${missing} var chhota project kar. ${numbered(stepsFor(missing).slice(0, 3))}`
      : `${context.firstName}, your saved weeks are complete. The next skill to learn is ${missing}.\n${numbered(stepsFor(missing).slice(0, 3))}`;
  }

  return hinglish
    ? `${context.firstName}, tu on track aahes. ${progressLine(context, true)} Interview questions ghe ani score vadhav.`
    : `${context.firstName}, you are on track. ${progressLine(context, false)} Practice interview questions next and raise your score.`;
}

function skillReply(skill, context, hinglish) {
  const steps = stepsFor(skill);
  const onRoadmap = context.weeks.find((week) =>
    week.skills.some((item) => item.toLowerCase() === skill.toLowerCase()) ||
    week.actions.some((action) => action.toLowerCase().includes(skill.toLowerCase())) ||
    week.pendingActions.some((action) => action.toLowerCase().includes(skill.toLowerCase())),
  );
  const where = onRoadmap
    ? hinglish
      ? `He ${onRoadmap.label} (${onRoadmap.title}) madhe aahe. Status: ${onRoadmap.unlocked ? "unlocked" : "locked"}.`
      : `This sits on ${onRoadmap.label} (${onRoadmap.title}), which is ${onRoadmap.unlocked ? "unlocked" : "still locked"}.`
    : hinglish
      ? "He skill tujhya saved roadmap week var clearly linked nahi, pan missing list madhe priority aahe."
      : "This skill is not tied to a single roadmap week title, so treat it as a priority gap beside the current week.";

  if (hinglish) {
    return `${context.firstName}, ${skill} shikaycha simple plan (tujha ${context.roleShort} match ${context.matchPercent ?? "—"}%):\n${numbered(steps)}\n\n${where}\nAaj fakt step 1 kar. Mag mala "what's next" vichar.`;
  }
  return `${context.firstName}, here is a simple way to learn ${skill} for your ${context.targetRole} goal${context.matchPercent === null ? "" : ` (${context.matchPercent}% match)`}:\n${numbered(steps)}\n\n${where}\nDo step 1 today, then ask me what to learn next.`;
}

function questionsReply(text, context, history, hinglish) {
  if (!context.hasReport && context.missingSkills.length === 0 && context.detectedSkills.length === 0) {
    return noReportReply(context, hinglish);
  }
  const asked = text.match(/(\d+)\s*(practice\s+|interview\s+)?(questions|question|mcqs|prashn)/i);
  const count = Math.max(3, Math.min(5, asked ? Number(asked[1]) : 4));
  const named = mentionedSkill(text, context);
  const skills = named ? [named] : context.missingSkills.slice(0, 3);
  const sourceSkills = skills.length ? skills : [context.roleShort];
  const historyText = (history || [])
    .filter((message) => message.role === "assistant")
    .map((message) => message.text)
    .join("\n");
  const picked = pickPracticeQuestions({
    skills: sourceSkills,
    excludeQuestions: context.prepQuestions,
    historyText,
    count,
    seed: `${context.userId}|${text}|${Date.now()}`,
  });
  const lines = picked.map((item, index) => {
    return `${index + 1}. [${item.skill}] ${item.question}\n   Check yourself: ${item.explanation}`;
  });
  const label = named || formatList(sourceSkills);
  if (hinglish) {
    return `${context.firstName}, he ${lines.length} questions ${label} var aahet. Mi Interview Prep madhle questions skip kele jithe possible hote, mhanun he alag practice aahe.\n\n${lines.join("\n\n")}\n\n${scoreLine(context, true)} Ek ek answer boli, mag mi pudhcha set deu.`;
  }
  return `${context.firstName}, here are ${lines.length} questions on ${label}. I skipped questions already in your Interview Prep set when another one was available.\n\n${lines.join("\n\n")}\n\n${scoreLine(context, false)} Answer one out loud, then ask me for another set.`;
}

function tipsReply(context, hinglish) {
  const gap = context.missingSkills[0] || "your weakest skill";
  const tips = [
    `Open with a 30-second story: a problem, what you did with ${gap}, and the result.`,
    "If you do not know an answer, say what you do know and how you would check the rest.",
    `Practice ${context.interviewTotal} questions in Interview Prep, then redo only the ones you missed.`,
    "Keep answers under two minutes. Use one example, not five tools.",
  ];
  if (!context.hasReport) {
    return hinglish
      ? `${context.firstName}, general tip: project story sang, tool list nako.\n${numbered(tips.slice(0, 3))}\nReport analyze kela tar tips ${gap} sathi personal hotil.`
      : `${context.firstName}, until I have your report these tips stay general:\n${numbered(tips.slice(0, 3))}\nAnalyze your resume and I will aim them at your missing skills.`;
  }
  if (hinglish) {
    return `${context.firstName}, ${context.roleShort} interview tips (match ${context.matchPercent}%). ${scoreLine(context, true)}\n${numbered(tips)}\nMissing skills interviewer la disayla nako, mhanun ${formatList(context.missingSkills.slice(0, 2)) || gap} var ek example tayar thev.`;
  }
  return `${context.firstName}, interview tips for ${context.targetRole} at ${context.matchPercent}% match. ${scoreLine(context, false)}\n${numbered(tips)}\nPrepare one example for ${formatList(context.missingSkills.slice(0, 2)) || gap} so the gap does not surprise you.`;
}

function motivateReply(context, hinglish) {
  const gap = context.missingSkills[0];
  const streakBit = context.streak > 0
    ? hinglish
      ? `Tujha streak ${context.streak} day${context.streak === 1 ? "" : "s"} aahe.`
      : `Your streak is ${context.streak} day${context.streak === 1 ? "" : "s"}.`
    : hinglish
      ? "Aaj daily challenge complete karun streak start kar."
      : "Complete today's challenge to start a streak.";
  if (!context.hasReport) {
    return hinglish
      ? `${context.firstName}, start small. Aaj fakt resume analyze kar. ${streakBit} Ek clear step pudhe confidence deto.`
      : `${context.firstName}, start with one clear step: analyze your resume today. ${streakBit} A single finished task beats a perfect plan.`;
  }
  if (hinglish) {
    return `${context.firstName}, tu ${context.matchPercent}% already match kartoy ${context.roleShort} sathi. He zero nahi aahe. ${progressLine(context, true)} ${scoreLine(context, true)} ${streakBit}${gap ? ` Aaj fakt ${gap} cha step 1 kar.` : " Aaj ek roadmap task close kar."} Perfect banaychi garaj nahi — consistent raha.`;
  }
  return `${context.firstName}, you already match ${context.matchPercent}% of ${context.targetRole}. That is real progress, not a blank start. ${progressLine(context, false)} ${scoreLine(context, false)} ${streakBit}${gap ? ` Today, do only step 1 of ${gap}.` : " Today, close one roadmap task."} You do not need a perfect day. You need the next small finish.`;
}

function roadmapReply(context, hinglish) {
  if (!context.hasReport) return noReportReply(context, hinglish);
  if (hinglish) {
    return `${context.firstName}, ${progressLine(context, true)}\n${roadmapBlock(context)}\nLocked week task tick nahi hoto. Current week che tasks complete kar.`;
  }
  return `${context.firstName}, ${progressLine(context, false)}\n${roadmapBlock(context)}\nLocked weeks cannot be checked off. Finish the current unlocked week first.`;
}

function scoreReply(context, hinglish) {
  const gap = context.missingSkills[0] || context.roleShort;
  if (hinglish) {
    return `${context.firstName}, ${scoreLine(context, true)} Pudhcha practice ${gap} var thev, mhanun Interview Prep ani mentor questions vegvegle rahtil.`;
  }
  return `${context.firstName}, ${scoreLine(context, false)} Put the next practice on ${gap} so mentor questions stay useful beside the 15-question Interview Prep section.`;
}

function streakReply(context, hinglish) {
  if (hinglish) {
    return `${context.firstName}, streak ${context.streak} aahe. Aajcha challenge ${context.completedToday ? "complete aahe" : "ajun pending aahe"}. ${context.hasReport ? progressLine(context, true) : ""}`;
  }
  return `${context.firstName}, your daily streak is ${context.streak}. Today's challenge is ${context.completedToday ? "already complete" : "still open"}. ${context.hasReport ? progressLine(context, false) : ""}`;
}

function generalReply(text, context, hinglish) {
  const skill = mentionedSkill(text, context);
  if (skill) return skillReply(skill, context, hinglish);
  if (!context.hasReport) return noReportReply(context, hinglish);
  if (hinglish) {
    return `${context.firstName}, mi tujha data vaprun sangto — generic advice nahi.\nRole: ${context.targetRole} (${context.matchPercent}%).\nMissing: ${formatList(context.missingSkills) || "none"}.\n${progressLine(context, true)} ${scoreLine(context, true)}\n\nTu "make my plan", "what should I learn next", kinva "give me questions" vichar. ${context.missingSkills[0] ? `Nahitar mi ${context.missingSkills[0]} cha plan karto.` : ""}`;
  }
  return `${context.firstName}, I'm using your saved dashboard data.\nRole: ${context.targetRole} (${context.matchPercent}% match).\nMissing: ${formatList(context.missingSkills) || "none listed"}.\n${progressLine(context, false)} ${scoreLine(context, false)}\n\nAsk me to make your plan, what to learn next, or for interview questions${context.missingSkills[0] ? ` on ${context.missingSkills[0]}` : ""}.`;
}

export function generateMentorReply(userText, context, history = []) {
  const text = String(userText || "").trim();
  const hinglish = wantsHinglish(text);
  if (!text) {
    return hinglish
      ? "Ek question type kar, mi tujhya skills varun answer deto."
      : "Type a question and I will answer from your skills and roadmap.";
  }

  if (isYes(text)) {
    const previous = [...history].reverse().find((message) => message.role === "assistant");
    const previousText = previous?.text || "";
    if (/plan/i.test(previousText)) return planReply(context, hinglish || wantsHinglish(previousText));
    if (/question/i.test(previousText)) return questionsReply("Give me questions", context, history, hinglish);
    if (/next/i.test(previousText)) return nextReply(context, hinglish);
  }

  const intent = detectIntent(text);
  if (intent === "motivate") return motivateReply(context, hinglish);
  if (intent === "questions") return questionsReply(text, context, history, hinglish);
  if (intent === "tips") return tipsReply(context, hinglish);
  if (intent === "next") return nextReply(context, hinglish);
  if (intent === "plan") return planReply(context, hinglish);
  if (intent === "explain") return explainReply(context, hinglish);
  if (intent === "roadmap") return roadmapReply(context, hinglish);
  if (intent === "score") return scoreReply(context, hinglish);
  if (intent === "streak") return streakReply(context, hinglish);

  const skill = mentionedSkill(text, context);
  if (skill && /shik|learn|explain|how|kasa|plan|start/.test(text.toLowerCase())) {
    return skillReply(skill, context, hinglish);
  }
  return generalReply(text, context, hinglish);
}
