import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout, {
  authFormClass,
  authTitleClass,
  authSubtitleClass,
  authSubmitClass,
} from "../components/AuthLayout";
import AuthField from "../components/AuthField";

// Login page: rounded card layout (AuthLayout), right side form.
function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Form submit: sends a login request to the backend, then goes to the home page.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout description="Capture everyday stories, discover visual creators, and stay close to the people who inspire you.">
      <form className={authFormClass} onSubmit={handleSubmit}>
        <h2 className={authTitleClass}>Welcome back</h2>
        <p className={authSubtitleClass}>Log in to continue sharing with your community.</p>

        {error && (
          <div className="mb-1 flex items-start gap-2.5 rounded-[14px] border border-[#ffd0d8] bg-[#fff1f3] px-4 py-2.5 text-[13px] font-medium text-[#c81e3a] dark:border-[#5c2230] dark:bg-[#3a1a24] dark:text-[#ff9db0]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="mt-0.5 h-[17px] w-[17px] flex-none">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16.5v.01" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <AuthField
          label="Email"
          icon="mail"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="maya@sharely.app"
          autoComplete="email"
        />

        <AuthField
          label="Password"
          icon="lock"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
        />

        <Link className="mt-2.5 self-end text-[12.5px] hover:underline" to="/forgot-password">
          Forgot password?
        </Link>

        <button type="submit" className={authSubmitClass} disabled={submitting}>
          {submitting && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          {submitting ? "Logging in..." : "Log in"}
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#9ca3af] before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line dark:before:bg-night-line dark:after:bg-night-line">
          or continue with
        </div>

        <button
          type="button"
          className="flex h-[46px] w-full items-center justify-center gap-2.5 rounded-full border border-line bg-white text-[14px] font-bold text-ink transition hover:border-brand/40 hover:bg-lavender/60 dark:border-night-line dark:bg-night-card dark:text-night-text dark:hover:bg-night-surface"
        >
          <span className="grid h-5 w-5 place-items-center rounded-full bg-[#f1f3f4] font-display text-xs font-extrabold text-[#4285f4]">
            G
          </span>
          Continue with Google
        </button>

        <p className="mt-4 text-center text-[13.5px] text-muted dark:text-night-muted">
          Don't have an account?{" "}
          <Link to="/signup" className="hover:underline">
            Create new account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;
