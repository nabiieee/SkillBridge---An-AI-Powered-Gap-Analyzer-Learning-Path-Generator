import { useEffect, useState } from "react"

import { Link, useRouter } from "../router.jsx"

import { authenticateAdmin, getSession, setSession } from "../data/store.js"

import {
  isSupabaseUnavailable,
  signInAdminWithSupabase,
  supabaseConfigured,
} from "../data/cloudStore.js"

import { PortalLayout, getThemeTokens } from "../components/PortalLayout.jsx"

export default function AdminLogin({ dark, setDark }) {
  const { navigate, routeState } = useRouter()

  const t = getThemeTokens(dark)

  const [email, setEmail] = useState("")

  const [password, setPassword] = useState("")

  const [showPassword, setShowPassword] = useState(false)

  const [error, setError] = useState("")

  useEffect(() => {
    if (getSession()?.role === "admin") {
      navigate("/admin/dashboard", { replace: true })
    }
  }, [navigate])

  async function handleSubmit(event) {
    event.preventDefault()

    setError("")

    if (!email.trim() || !password) {
      setError("Please enter both your email and password.")

      return
    }

    try {
      let session

      if (supabaseConfigured) {
        try {
          session = await signInAdminWithSupabase(email, password)
        } catch (cloudError) {
          if (!isSupabaseUnavailable(cloudError)) throw cloudError

          session = authenticateAdmin(email, password)
        }
      } else {
        session = authenticateAdmin(email, password)
      }

      setSession(session)

      navigate("/admin/dashboard")
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Admin login failed.",
      )
    }
  }

  return (
    <PortalLayout
      dark={dark}
      setDark={setDark}
      badge="ADMIN LOGIN"
      rightActions={
        <Link to="/" className={`text-sm transition-colors ${t.navLink}`}>
          Home
        </Link>
      }
    >
      <section className="relative py-16 px-4 sm:px-6 grid-bg min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="w-full max-w-md">
          <div className={`rounded-2xl border p-6 sm:p-8 shadow-2xl ${t.card}`}>
            <div className="mb-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="font-mono text-[10px] tracking-widest text-amber-400">
                  ADMINISTRATOR PORTAL
                </span>
              </div>
              <h1
                className={`font-display text-3xl font-700 tracking-tight ${t.heading}`}
              >
                Admin Sign In
              </h1>
              <p className={`text-sm mt-2 ${t.body}`}>
                Sign in with an authorized administrator account to manage
                SkillBridge.
              </p>
            </div>

            {routeState?.accessDenied && (
              <div
                role="status"
                className="mb-5 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400 text-sm"
              >
                Your account does not have administrator access.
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
                <label
                  htmlFor="admin-email"
                  className={`font-display font-500 text-sm ${t.heading}`}
                >
                  Email Address
                </label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@example.com"
                  className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors ${t.input}`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="admin-password"
                  className={`font-display font-500 text-sm ${t.heading}`}
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    className={`w-full rounded-xl border px-4 py-3 pr-16 text-sm outline-none transition-colors ${t.input}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-pressed={showPassword}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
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

            <div className={`mt-6 pt-5 border-t text-sm ${t.border}`}>
              <span className={t.muted}>
                Looking for the learner portal?{" "}
                <Link
                  to="/login"
                  className="text-indigo-400 hover:text-indigo-300 font-medium"
                >
                  User Login
                </Link>
              </span>
            </div>
          </div>
        </div>
      </section>
    </PortalLayout>
  )
}
