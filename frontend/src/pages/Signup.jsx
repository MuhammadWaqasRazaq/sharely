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

// Signup page: naya account banane ka form, design login page jaisa hi hai.
function Signup() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { signup } = useAuth();
  const navigate = useNavigate();

  // Form submit: account banta hi home page khul jata hai.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await signup({ fullName, username, email, password });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Kuch ghalat ho gaya, dobara try karo");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout description="Create your space to post photography, short reels, and real-time updates with friends around the world.">
      <form className={authFormClass} onSubmit={handleSubmit}>
        <h2 className={authTitleClass}>Create your account</h2>
        <p className={authSubtitleClass}>Join Sharely in seconds and start sharing.</p>

        {error && <p className={errorBox}>{error}</p>}

        <label className={authLabelClass}>Full name</label>
        <input
          type="text"
          placeholder="Maya Lin"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          required
          className={authInputClass}
        />

        <label className={authLabelClass}>Username</label>
        <input
          type="text"
          placeholder="@maya.lin"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
          className={authInputClass}
        />

        <label className={authLabelClass}>Email</label>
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
          placeholder="Create a strong password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          className={authInputClass}
        />

        <button type="submit" className={`${btnGradient} mt-[22px]`} disabled={submitting}>
          {submitting ? "Creating account..." : "Sign up"}
        </button>

        <p className="mt-4 text-center text-xs leading-relaxed text-[#9ca3af]">
          By signing up, you agree to our Terms, Privacy Policy and Cookies Policy.
        </p>

        <div className="my-6 flex items-center gap-3.5 text-[13px] text-[#9ca3af] before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line dark:before:bg-night-line dark:after:bg-night-line">
          OR
        </div>

        <p className="mt-[26px] text-center text-sm text-muted dark:text-night-muted">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Signup;
