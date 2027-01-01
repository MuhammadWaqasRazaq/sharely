import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout, {
  authFormClass,
  authTitleClass,
  authSubtitleClass,
  authLabelClass,
  authInputClass,
} from "../components/AuthLayout";
import { btnGradient, errorBox } from "../ui";

// Reset Password page: opened from the link in the email (/reset-password/:token).
// As soon as the new password is saved, the user is logged in automatically.
function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  // Checks both passwords before submitting, then sends them to the backend.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }
    if (password !== confirmPassword) {
      setError("password not match");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  // Password field with a Show/Hide button inside.
  function passwordField(value, setValue, placeholder) {
    return (
      <div className="relative flex">
        <input
          type={showPassword ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
          className={`${authInputClass} flex-1 pr-19`}
        />
        <button
          type="button"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-[#ede9fe] px-3.25 py-1.75text-xs font-bold text-brand dark:bg-night-lavender"
          onClick={() => setShowPassword(!showPassword)}
        >
          {showPassword ? "Hide" : "Show"}
        </button>
      </div>
    );
  }

  return (
    <AuthLayout description="Capture everyday stories, discover visual creators, and stay close to the people who inspire you.">
      <form className={authFormClass} onSubmit={handleSubmit}>
        <h2 className={authTitleClass}>Create a new password</h2>
        <p className={authSubtitleClass}>
          Enter a strong new password. You'll be logged in automatically once saved.
        </p>

        {error && <p className={errorBox}>{error}</p>}

        <label className={authLabelClass}>New password</label>
        {passwordField(password, setPassword, "New password")}

        <label className={authLabelClass}>Confirm new password</label>
        {passwordField(confirmPassword, setConfirmPassword, "confirm new password")}

        <button type="submit" className={`${btnGradient} mt-5.5`} disabled={submitting}>
          {submitting ? "Save ho raha hai..." : "Reset password"}
        </button>

        <p className="mt-6.5 text-center text-sm text-muted dark:text-night-muted">
          Link expired? <Link to="/forgot-password">New link request</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default ResetPassword;
