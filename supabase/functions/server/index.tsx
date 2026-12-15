import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";

const app = new Hono();
app.use("*", logger(console.log));
app.use("/*", cors({ origin: "*", allowHeaders: ["Content-Type", "Authorization", "apikey"], allowMethods: ["POST", "OPTIONS"] }));

const SYSTEM = `You are SkillBridge, a career skill-gap analyst. Given a resume, infer the best-fit target role (or use the requested one), assess skills, and return ONLY JSON matching:
{"targetRole":string,"matchScore":number 0-100,"summary":string,
"strengths":[{"name":string,"priority":"high"|"medium"|"low","found":true}],
"gaps":[{"name":string,"priority":"high"|"medium"|"low","found":false}],
"roadmap":[{"phase":number,"title":string,"duration":string,"skills":string[],"actions":string[]}]}
Roadmap: 4 phases spanning 6-8 weeks, concrete actions and projects. Only cite strengths evidenced in the resume.`;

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
    return c.json(JSON.parse(json));
  } catch (err) {
    console.log("analyze-resume error", err);
    return c.json({ error: `Analysis failed: ${err}` }, 500);
  }
});

Deno.serve(app.fetch);
