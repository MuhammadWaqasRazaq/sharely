import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Reset Password page: email walay link se khulta hai (/reset-password/:token).
// User naya password likhta hai, backend token check karke password badal deta hai
// aur user ko seedha login bhi kar deta hai.
function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  // Form submit honay par pehle yahin check karte hain ke dono password aik jaisay hon,
  // phir backend ko token ke saath naya password bhejte hain.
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

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="logo-row">
          <div className="logo-tile">S</div>
          <span className="logo-text">Sharely</span>
        </div>
        <div className="auth-left-main">
          <h1>Share your moments</h1>
          <p>
            Capture everyday stories, discover visual creators, and stay close
            to the people who inspire you.
          </p>
          <div className="auth-preview-card">
            <img src="/images/image_3.jpg" alt="Kyoto evening lanterns" />
          </div>
        </div>
      </div>

      <div className="auth-right">
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Naya password banao</h2>
          <p className="auth-subtitle">
            Aik mazboot naya password likho. Save hotay hi tum seedha login ho
            jaoge.
          </p>

          {error && <p className="error-box">{error}</p>}

          <label>New password</label>
          <div className="password-row">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Kam se kam 6 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="show-password-button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <label>Confirm new password</label>
          <div className="password-row">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Wahi password dobara likho"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="show-password-button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <button type="submit" className="gradient-button" disabled={submitting}>
            {submitting ? "Save ho raha hai..." : "Reset password"}
          </button>

          <p className="auth-switch">
            Link expire ho gaya? <Link to="/forgot-password">Naya link mangwao</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default ResetPassword;
