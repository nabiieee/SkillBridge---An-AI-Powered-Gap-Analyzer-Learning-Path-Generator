import { useEffect, useState } from "react";
import { Link, useRouter } from "../router.jsx";
import { addLocalActivity, authenticateUser, getSession, setSession } from "../data/store.js";
import {
  createSupabaseActivity,
  isSupabaseUnavailable,
  signInUserWithSupabase,
  supabaseConfigured,
} from "../data/cloudStore.js";
import { PortalLayout, getThemeTokens } from "../components/PortalLayout.jsx";

export default function UserLogin({ dark, setDark }) {
  const { navigate, routeState } = useRouter();
  const t = getThemeTokens(dark);

  const [email, setEmail] = useState(routeState?.registeredEmail || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getSession();
    if (session?.role === "user") {
      navigate("/user/dashboard", { replace: true });
    }
  }, [navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    try {
      let session;
      let signedInWithSupabase = false;
      if (supabaseConfigured) {
        try {
          session = await signInUserWithSupabase(email, password);
          signedInWithSupabase = true;
        } catch (cloudError) {
          if (!isSupabaseUnavailable(cloudError)) throw cloudError;
          session = authenticateUser(email, password);
        }
      } else {
        session = authenticateUser(email, password);
      }
      setSession(session);
      let activityWarning = "";
      const userName = session.fullName || session.email;
      try {
        if (signedInWithSupabase) {
          await createSupabaseActivity(session, `${userName} logged in`, "login");
        } else {
          addLocalActivity(session, `${userName} logged in`, "login");
        }
      } catch (activityError) {
        activityWarning = `Could not record login activity: ${activityError.message || "request failed"}`;
      }
      navigate("/user/dashboard", {
        state: activityWarning ? { activityWarning } : null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    }
  }

  return (
    <PortalLayout
      dark={dark}
      setDark={setDark}
      badge="USER LOGIN"
      rightActions={
        <div className="flex items-center gap-3">
          <Link to="/" className={`text-sm transition-colors ${t.navLink}`}>
            Home
          </Link>
          <Link
            to="/signup"
            className="text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            Sign Up
          </Link>
        </div>
      }
    >
      <section className="relative py-16 px-4 sm:px-6 grid-bg min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className={`rounded-2xl border p-6 sm:p-8 shadow-2xl ${t.card}`}>
            <div className="mb-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-sky-500/30 bg-sky-500/10 mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span className="font-mono text-[10px] tracking-widest text-sky-400">
                  LEARNER PORTAL
                </span>
              </div>
              <h1 className={`font-display text-3xl font-700 tracking-tight ${t.heading}`}>
                Welcome Back
              </h1>
              <p className={`text-sm mt-2 ${t.body}`}>
                Sign in to access your SkillBridge User Dashboard and matching job vacancies.
              </p>
            </div>

            {routeState?.message && !error && (
              <div
                role="status"
                className="mb-5 px-4 py-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-sm"
              >
                {routeState.message}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-email" className={`font-display font-500 text-sm ${t.heading}`}>
                  Email Address
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors ${t.input}`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="login-password" className={`font-display font-500 text-sm ${t.heading}`}>
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`w-full rounded-xl border px-4 py-3 pr-16 text-sm outline-none transition-colors ${t.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded text-xs font-mono transition-colors ${t.muted} hover:text-indigo-400`}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 px-6 rounded-xl font-display font-600 text-base transition-all glow-primary"
              >
                Sign In
              </button>
            </form>

            <div className={`mt-6 pt-5 border-t flex flex-wrap items-center justify-between gap-3 text-sm ${t.border}`}>
              <span className={t.muted}>
                New here?{" "}
                <Link to="/signup" className="text-indigo-400 hover:text-indigo-300 font-medium">
                  Create account
                </Link>
              </span>
              <Link to="/admin/login" className={`font-mono text-xs ${t.muted} hover:text-indigo-400`}>
                Admin Login →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PortalLayout>
  );
}
