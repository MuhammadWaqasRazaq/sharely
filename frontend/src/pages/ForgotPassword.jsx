import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import AuthLayout, {
  authFormClass,
  authTitleClass,
  authSubtitleClass,
  authLabelClass,
  authInputClass,
} from "../components/AuthLayout";
import { btnGradient, errorBox, successBox } from "../ui";

// Forgot Password page: the user provides their email or username,
// and the backend sends a password reset link to their email.
function ForgotPassword() {
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Form submit: requests a reset link from the backend.
  // The response is always generic, whether or not the account exists.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setSubmitting(true);

    try {
      const response = await api.post("/auth/forgot-password", { emailOrUsername });
      setMessage(response.data.message);
      // Only in development mode does the backend also return the reset link in the response.
      if (response.data.devResetUrl) {
        setDevResetUrl(response.data.devResetUrl);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Kuch ghalat ho gaya, dobara try karo");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout description="Capture everyday stories, discover visual creators, and stay close to the people who inspire you.">
      <form className={authFormClass} onSubmit={handleSubmit}>
        <h2 className={authTitleClass}>Forgot password?</h2>
        <p className={authSubtitleClass}>
          Enter your email or username and we'll send you a link to reset your password.
        </p>

        {error && <p className={errorBox}>{error}</p>}
        {message && <p className={successBox}>{message}</p>}

        {devResetUrl && (
          <p className="my-3 rounded-[14px] bg-[#fff7e6] px-4 py-3 text-sm leading-relaxed text-[#92580a]">
            Development mode: reset link is available here.{" "}
            <a href={devResetUrl}>Create a new password</a>
          </p>
        )}

        <label className={authLabelClass}>Email or username</label>
        <input
          type="text"
          placeholder="maya@sharely.app ya maya.lin"
          value={emailOrUsername}
          onChange={(event) => setEmailOrUsername(event.target.value)}
          required
          className={authInputClass}
        />

        <button type="submit" className={`${btnGradient} mt-5.5`} disabled={submitting}>
          {submitting ? "Sending..." : "Send reset link"}
        </button>

        <p className="mt-6.5 text-center text-sm text-muted dark:text-night-muted">
          Remember your password? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default ForgotPassword;
