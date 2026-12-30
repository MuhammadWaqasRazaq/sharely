import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout, {
  authFormClass,
  authTitleClass,
  authSubtitleClass,
  authLabelClass,
  authInputClass,
} from "../components/AuthLayout";
import { btnGradient, errorBox } from "../ui";

// Login page: split layout (AuthLayout), right side form.
function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Form submit: backend ko login request, phir home page.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Kuch ghalat ho gaya, dobara try karo");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout description="Capture everyday stories, discover visual creators, and stay close to the people who inspire you.">
      <form className={authFormClass} onSubmit={handleSubmit}>
        <h2 className={authTitleClass}>Welcome back</h2>
        <p className={authSubtitleClass}>Log in to continue sharing with your community.</p>

        {error && <p className={errorBox}>{error}</p>}

        <label className={authLabelClass}>Email or username</label>
        <input
          type="email"
          placeholder="maya@sharely.app"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          className={authInputClass}
        />

        <label className={authLabelClass}>Password</label>
        <input
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          className={authInputClass}
        />

        <Link className="mt-2.5 self-end text-[13px]" to="/forgot-password">
          Forgot password?
        </Link>

        <button type="submit" className={`${btnGradient} mt-[22px]`} disabled={submitting}>
          {submitting ? "Logging in..." : "Log in"}
        </button>

        <div className="my-6 flex items-center gap-3.5 text-[13px] text-[#9ca3af] before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line dark:before:bg-night-line dark:after:bg-night-line">
          OR
        </div>

        <button
          type="button"
          className="flex h-12 items-center justify-center gap-2.5 rounded-full border border-line bg-white text-[15px] font-bold text-ink dark:border-night-line dark:bg-night-card dark:text-night-text"
        >
          <span className="font-display text-lg font-extrabold text-[#4285f4]">G</span> Continue with Google
        </button>

        <p className="mt-[26px] text-center text-sm text-muted dark:text-night-muted">
          Don't have an account? <Link to="/signup">Create new account</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;
