import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";

const app = new Hono();
app.use("*", logger(console.log));
app.use("/*", cors({ origin: "*", allowHeaders: ["Content-Type", "Authorization", "apikey", "x-client-info"], allowMethods: ["POST", "OPTIONS"] }));

const SYSTEM = `You are SkillBridge, a career skill-gap analyst. Given a resume, infer the best-fit target role (or use the requested one), assess skills, and return ONLY JSON matching:
{"targetRole":string,"matchScore":number 0-100,"summary":string,
"strengths":[{"name":string,"priority":"high"|"medium"|"low","found":true}],
"gaps":[{"name":string,"priority":"high"|"medium"|"low","found":false}],
"roadmap":[{"phase":number,"title":string,"duration":string,"skills":string[],"actions":string[]}]}
Roadmap: 4 phases spanning 6-8 weeks, concrete actions and projects. Only cite strengths evidenced in the resume.`;

function sanitizeStoredSummary(value: unknown) {
  return String(value || "")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted]")
    .replace(/\b(?:address|home address|residential address)\s*[:=-]\s*[^,.;\n]+/gi, "address: [redacted]")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, (candidate: string) =>
      candidate.replace(/\D/g, "").length >= 8 ? "[redacted]" : candidate,
    );
}

app.post("/admin/users", async (c) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return c.json({ error: "Admin user management is not configured." }, 500);
  }

  const authorization = c.req.header("Authorization");
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return c.json({ error: "Administrator authentication is required." }, 401);

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return c.json({ error: "Administrator authentication is invalid." }, 401);
  }

  const { data: adminProfile, error: adminProfileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (adminProfileError) {
    console.error("Could not verify the administrator for user management.", adminProfileError);
    return c.json({ error: "Could not verify administrator access." }, 500);
  }
  if (adminProfile?.role !== "admin") {
    return c.json({ error: "Administrator access is required." }, 403);
  }

  let requestBody: Record<string, unknown>;
  try {
    const parsedBody = await c.req.json();
    if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
      return c.json({ error: "A valid user management request is required." }, 400);
    }
    requestBody = parsedBody as Record<string, unknown>;
  } catch {
    return c.json({ error: "A valid user management request is required." }, 400);
  }
  const { action, userId, isActive } = requestBody;
  if (action === "reset-application-statuses") {
    const { error } = await supabase
      .from("profiles")
      .update({ application_status: "Pending" })
      .eq("role", "user");
    if (error) {
      console.error("Could not reset application decisions.", error);
      return c.json({ error: "Could not reset application decisions." }, 500);
    }
    return c.json({ success: true });
  }

  if (typeof userId !== "string" || !userId.trim()) {
    return c.json({ error: "A user id is required." }, 400);
  }

  const { data: targetProfile, error: targetError } = await supabase
    .from("profiles")
    .select("id, role, email")
    .eq("id", userId)
    .maybeSingle();
  if (targetError) {
    console.error("Could not load the target profile for admin user management.", targetError);
    return c.json({ error: "Could not load the user account." }, 500);
  }
  if (
    !targetProfile ||
    targetProfile.role !== "user" ||
    String(targetProfile.email || "").toLowerCase() === "admin@gmail.com"
  ) {
    return c.json({ error: "This account cannot be managed as a user." }, 403);
  }

  if (action === "set-status") {
    if (typeof isActive !== "boolean") {
      return c.json({ error: "A valid account status is required." }, 400);
    }
    const { error } = await supabase
      .from("profiles")
      .update({ is_active: isActive })
      .eq("id", targetProfile.id);
    if (error) {
      console.error("Could not update the user's active status.", error);
      return c.json({ error: "Could not update the user account status." }, 500);
    }
    return c.json({ success: true, userId: targetProfile.id, isActive });
  }

  if (action === "set-application-status") {
    const applicationStatus = requestBody.applicationStatus;
    if (
      applicationStatus !== "Pending" &&
      applicationStatus !== "Accepted" &&
      applicationStatus !== "Rejected"
    ) {
      return c.json({ error: "A valid application decision is required." }, 400);
    }
    const { error } = await supabase
      .from("profiles")
      .update({ application_status: applicationStatus })
      .eq("id", targetProfile.id);
    if (error) {
      console.error("Could not update the user's application decision.", error);
      return c.json({ error: "Could not update the application decision." }, 500);
    }
    return c.json({ success: true, userId: targetProfile.id, applicationStatus });
  }

  if (action === "delete") {
    const { error } = await supabase.auth.admin.deleteUser(targetProfile.id);
    if (error) {
      console.error("Could not delete the user account.", error);
      return c.json({ error: "Could not delete the user account." }, 500);
    }
    return c.json({ success: true, userId: targetProfile.id });
  }

  return c.json({ error: "Unsupported user management action." }, 400);
});

app.post("/*", async (c) => {
  try {
    const { resumeText, requestedRole } = await c.req.json();
    if (typeof resumeText !== "string" || resumeText.trim().length < 50)
      return c.json({ error: "Resume text is too short to analyze." }, 400);
    const key = Deno.env.get("ANTHROPIC_API_KEY");
    if (!key) return c.json({ error: "ANTHROPIC_API_KEY is not configured." }, 500);

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 4000,
        system: SYSTEM,
        messages: [{
          role: "user",
          content: `Requested role: ${requestedRole || "infer from resume"}\n\nResume:\n${resumeText.slice(0, 30000)}`,
        }],
      }),
    });
    if (!res.ok) {
      console.log("Anthropic error", res.status, await res.text());
      return c.json({ error: "LLM request failed." }, 502);
    }
    const data = await res.json();
    const text = data.content?.find((b: { type: string }) => b.type === "text")?.text ?? "";
    const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
    const analysis = JSON.parse(json);

    let analysisRecord = null;
    let savedToCloud = false;
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (supabaseUrl && serviceRoleKey) {
      const supabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      let userId: string | null = null;
      let userName: string | null = null;
      let userEmail: string | null = null;
      const authorization = c.req.header("Authorization");
      const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
      if (accessToken) {
        const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
        if (!authError && authData.user) {
          userId = authData.user.id;
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("name, email")
            .eq("id", userId)
            .maybeSingle();
          if (profileError) console.error("Could not load the profile name for this analysis.", profileError);
          userName = profile?.name || authData.user.user_metadata?.name || null;
          userEmail = profile?.email || authData.user.email || null;
        }
      }

      if (userId) {
        const { data: saved, error: saveError } = await supabase
          .from("resume_analysis")
          .insert({
            user_id: userId,
            user_name: userName,
            user_email: userEmail,
            target_role: String(analysis.targetRole || requestedRole || "Unknown Role"),
            match_score: Math.max(0, Math.min(100, Math.round(Number(analysis.matchScore) || 0))),
            missing_skills: Array.isArray(analysis.gaps)
              ? analysis.gaps.map((gap: { name?: unknown }) => String(gap?.name || "")).filter(Boolean)
              : [],
            summary: sanitizeStoredSummary(analysis.summary),
          })
          .select("id, user_id, user_name, user_email, target_role, match_score, missing_skills, summary, created_at")
          .single();
        if (saveError) {
          console.error("Could not save resume analysis to Supabase", saveError);
        } else {
          analysisRecord = saved;
          savedToCloud = true;
        }
      } else {
        console.info("Resume analysis was not persisted to Supabase because no authenticated user was found.");
      }
    } else {
      console.error("Supabase persistence is not configured for the resume analyzer.");
    }

    return c.json({ ...analysis, savedToCloud, analysisRecord });
  } catch (err) {
    console.log("analyze-resume error", err);
    return c.json({ error: `Analysis failed: ${err}` }, 500);
  }
});

Deno.serve(app.fetch);
