import { useState, useRef } from "react";
import { Link, useRouter } from "../router.jsx";
import { addLocalActivity, registerUser } from "../data/store.js";
import {
  isSupabaseUnavailable,
  registerWithSupabase,
  supabaseConfigured,
} from "../data/cloudStore.js";
import { PortalLayout, getThemeTokens } from "../components/PortalLayout.jsx";
import SkillSelector from "../components/SkillSelector.jsx";

export default function UserSignUp({ dark, setDark }) {
  const { navigate } = useRouter();
  const t = getThemeTokens(dark);
  const formRef = useRef(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [skills, setSkills] = useState([]);
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState("");

  function validateField(name, value) {
    if (name === "fullName") {
      return value.trim().length >= 2 ? "" : "Enter your full name (at least 2 characters).";
    }
    if (name === "email") {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
        ? ""
        : "Enter a valid email address.";
    }
    if (name === "password") {
      return value.length >= 6 ? "" : "Password must be at least 6 characters.";
    }
    if (name === "skills") {
      return value.length > 0 ? "" : "Select at least one skill to match relevant jobs.";
    }
    return "";
  }

  const fieldErrors = {
    fullName: touched.fullName ? validateField("fullName", fullName) : "",
    email: touched.email ? validateField("email", email) : "",
    password: touched.password ? validateField("password", password) : "",
    skills: touched.skills ? validateField("skills", skills) : "",
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setTouched({
      fullName: true,
      email: true,
      password: true,
      skills: true,
    });

    const checks = [
      ["fullName", validateField("fullName", fullName), "signup-name"],
      ["email", validateField("email", email), "signup-email"],
      ["password", validateField("password", password), "signup-password"],
      ["skills", validateField("skills", skills), null],
    ];

    const firstInvalid = checks.find(([, msg]) => msg);
    if (firstInvalid) {
      if (firstInvalid[2]) {
        document.getElementById(firstInvalid[2])?.focus();
      }
      return;
    }

    try {
      if (supabaseConfigured) {
        try {
          await registerWithSupabase({ fullName, email, password, skills });
        } catch (error) {
          if (!isSupabaseUnavailable(error)) throw error;
          const user = registerUser({ fullName, email, password, skills });
          addLocalActivity(user, `${user.fullName} registered`, "registration");
        }
      } else {
        const user = registerUser({ fullName, email, password, skills });
        addLocalActivity(user, `${user.fullName} registered`, "registration");
      }
      navigate("/login", {
        state: {
          registeredEmail: email.trim().toLowerCase(),
          message: "Account created successfully! Sign in to view jobs matched to your skills.",
        },
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create account.");
    }
  }

  return (
    <PortalLayout
      dark={dark}
      setDark={setDark}
      badge="USER SIGN UP"
      rightActions={
        <div className="flex items-center gap-3">
          <Link to="/" className={`text-sm transition-colors ${t.navLink}`}>
            Home
          </Link>
          <Link
            to="/login"
            className="text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            Login
          </Link>
        </div>
      }
    >
      <section className="relative py-12 sm:py-16 px-4 sm:px-6 grid-bg min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <div className="w-full max-w-2xl">
          <div className={`rounded-2xl border p-6 sm:p-8 shadow-2xl ${t.card}`}>
            <div className="mb-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                <span className="font-mono text-[10px] tracking-widest text-indigo-400">
                  CREATE LEARNER ACCOUNT
                </span>
              </div>
              <h1 className={`font-display text-3xl font-700 tracking-tight ${t.heading}`}>
                Sign Up for <span className="gradient-text">SkillBridge</span>
              </h1>
              <p className={`text-sm mt-2 ${t.body}`}>
                Create your profile and select your skills to unlock personalized job vacancy matches.
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-6 px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm"
              >
                {formError}
              </div>
            )}

            <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="signup-name" className={`font-display font-500 text-sm ${t.heading}`}>
                    Full Name <span className="text-red-400" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="signup-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    aria-describedby={fieldErrors.fullName ? "signup-name-err" : undefined}
                    placeholder="Full name"
                    className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors ${t.input} ${
                      fieldErrors.fullName ? "border-red-500/60" : ""
                    }`}
                  />
                  {fieldErrors.fullName && (
                    <span id="signup-name-err" className="text-xs text-red-400">
                      {fieldErrors.fullName}
                    </span>
                  )}
                </div>

              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="signup-email" className={`font-display font-500 text-sm ${t.heading}`}>
                    Email Address <span className="text-red-400" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "signup-email-err" : undefined}
                    placeholder="you@example.com"
                    className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-colors ${t.input} ${
                      fieldErrors.email ? "border-red-500/60" : ""
                    }`}
                  />
                  {fieldErrors.email && (
                    <span id="signup-email-err" className="text-xs text-red-400">
                      {fieldErrors.email}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="signup-password" className={`font-display font-500 text-sm ${t.heading}`}>
                    Create Password <span className="text-red-400" aria-hidden="true">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      minLength={6}
                      enterKeyHint="next"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={
                        fieldErrors.password ? "signup-password-err" : "signup-password-help"
                      }
                      placeholder="Minimum 6 characters"
                      className={`w-full rounded-xl border px-4 py-3 pr-16 text-sm outline-none transition-colors ${t.input} ${
                        fieldErrors.password ? "border-red-500/60" : ""
                      }`}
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
                  {fieldErrors.password ? (
                    <span id="signup-password-err" className="text-xs text-red-400">
                      {fieldErrors.password}
                    </span>
                  ) : (
                    <span id="signup-password-help" className={`text-xs ${t.muted}`}>
                      At least 6 characters.
                    </span>
                  )}
                </div>
              </div>

              <div>
                <SkillSelector
                  dark={dark}
                  legend="Your Skills (Multi-select)"
                  selectedSkills={skills}
                  onChange={(next) => {
                    setSkills(next);
                    if (touched.skills) {
                      setTouched((prev) => ({ ...prev, skills: true }));
                    }
                  }}
                  error={fieldErrors.skills}
                  errorId="signup-skills-err"
                />
                {fieldErrors.skills && (
                  <p id="signup-skills-err" className="text-xs text-red-400 mt-1.5">
                    {fieldErrors.skills}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3.5 px-6 rounded-xl font-display font-600 text-base transition-all glow-primary"
              >
                Create Account
              </button>
            </form>

            <div className={`mt-6 pt-5 border-t flex flex-wrap items-center justify-between gap-3 text-sm ${t.border}`}>
              <span className={t.muted}>
                Already have an account?{" "}
                <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
                  Sign in
                </Link>
              </span>
              <Link to="/admin/login" className={`font-mono text-xs ${t.muted} hover:text-indigo-400`}>
                Admin Portal →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PortalLayout>
  );
}
