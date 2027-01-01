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

const USERNAME_PATTERN = /^[a-z0-9._]+$/;
const USERNAME_MIN = 3;
const USERNAME_MAX = 15;

// Signup page: form for creating a new account; the design is the same as the login page.
function Signup() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { signup } = useAuth();
  const navigate = useNavigate();

  // Form submit: once the account is created, the home page opens.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
      setError(`Username must be between ${USERNAME_MIN} and ${USERNAME_MAX} characters long.`);
      return;
    }

    if (!USERNAME_PATTERN.test(username)) {
      setError("Username can only contain letters, numbers, dots and underscores.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);

    try {
      await signup({ fullName, username, email, password });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout description="Create your space to post photography, short reels, and real-time updates with friends around the world.">
      <form className={authFormClass} onSubmit={handleSubmit}>
        <h2 className={authTitleClass}>Create your account</h2>
        <p className={authSubtitleClass}>Join Sharely in seconds and start sharing.</p>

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
          label="Full name"
          icon="user"
          type="text"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Maya Lin"
          autoComplete="name"
        />

        <AuthField
          label="Username"
          prefix="@"
          type="text"
          value={username}
          onChange={(event) =>
            setUsername(
              event.target.value
                .replace(/^@/, "")
                .toLowerCase()
                .replace(/[^a-z0-9._]/g, "")
                .slice(0, USERNAME_MAX)
            )
          }
          placeholder="maya.lin"
          autoComplete="username"
          maxLength={USERNAME_MAX}
          hint={`${USERNAME_MIN}-${USERNAME_MAX} characters. Letters, numbers, dots and underscores only.`}
        />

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
          placeholder="Create a strong password"
          autoComplete="new-password"
          minLength={6}
          hint="Use at least 6 characters."
        />

        <button type="submit" className={authSubmitClass} disabled={submitting}>
          {submitting && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          {submitting ? "Creating account..." : "Sign up"}
        </button>

        <p className="mt-3 text-center text-[11.5px] leading-relaxed text-[#9ca3af] dark:text-night-muted">
          By signing up, you agree to our Terms, Privacy Policy and Cookies Policy.
        </p>

        <p className="mt-4 text-center text-[13.5px] text-muted dark:text-night-muted">
          Already have an account?{" "}
          <Link to="/login" className="hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Signup;
