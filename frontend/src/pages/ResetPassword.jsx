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

// Reset Password page: email walay link se khulta hai (/reset-password/:token).
// Naya password save hotay hi user seedha login ho jata hai.
function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  // Submit se pehle dono password check karte hain, phir backend ko bhejte hain.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password kam se kam 6 characters ka ho");
      return;
    }
    if (password !== confirmPassword) {
      setError("Dono password aik jaisay nahi hain, dobara check karo");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Kuch ghalat ho gaya, dobara try karo");
    } finally {
      setSubmitting(false);
    }
  }

  // Password field + andar Show/Hide button.
  function passwordField(value, setValue, placeholder) {
    return (
      <div className="relative flex">
        <input
          type={showPassword ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
          className={`${authInputClass} flex-1 pr-[76px]`}
        />
        <button
          type="button"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-[#ede9fe] px-[13px] py-[7px] text-xs font-bold text-brand dark:bg-night-lavender"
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
        <h2 className={authTitleClass}>Naya password banao</h2>
        <p className={authSubtitleClass}>
          Aik mazboot naya password likho. Save hotay hi tum seedha login ho jaoge.
        </p>

        {error && <p className={errorBox}>{error}</p>}

        <label className={authLabelClass}>New password</label>
        {passwordField(password, setPassword, "Kam se kam 6 characters")}

        <label className={authLabelClass}>Confirm new password</label>
        {passwordField(confirmPassword, setConfirmPassword, "Wahi password dobara likho")}

        <button type="submit" className={`${btnGradient} mt-[22px]`} disabled={submitting}>
          {submitting ? "Save ho raha hai..." : "Reset password"}
        </button>

        <p className="mt-[26px] text-center text-sm text-muted dark:text-night-muted">
          Link expire ho gaya? <Link to="/forgot-password">Naya link mangwao</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default ResetPassword;
