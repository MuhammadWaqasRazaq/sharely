import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

// Forgot Password page: user apna email ya username deta hai,
// backend usay email par password reset ka link bhejta hai.
function ForgotPassword() {
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Form submit honay par backend ko reset link ki request jati hai.
  // Backend ka jawab hamesha generic hota hai, account ho ya na ho,
  // is liye yahan bhi wahi message dikhate hain.
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setSubmitting(true);

    try {
      const response = await api.post("/auth/forgot-password", { emailOrUsername });
      setMessage(response.data.message);
      // Sirf development mode mein backend reset link jawab mein bhi deta hai,
      // taake bina email setup kiye feature test ho sake.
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
          <h2>Forgot password?</h2>
          <p className="auth-subtitle">
            Apna email ya username likho, hum tumhein naya password banane ka
            link email kar denge. Link sirf 15 minute valid hoga.
          </p>

          {error && <p className="error-box">{error}</p>}
          {message && <p className="success-box">{message}</p>}

          {devResetUrl && (
            <p className="dev-reset-box">
              Development mode: email setup nahi hai, is liye reset link yahin
              de diya hai. <a href={devResetUrl}>Naya password banao</a>
            </p>
          )}

          <label>Email or username</label>
          <input
            type="text"
            placeholder="maya@sharely.app ya maya.lin"
            value={emailOrUsername}
            onChange={(event) => setEmailOrUsername(event.target.value)}
            required
          />

          <button type="submit" className="gradient-button" disabled={submitting}>
            {submitting ? "Bhej rahe hain..." : "Send reset link"}
          </button>

          <p className="auth-switch">
            Password yaad aa gaya? <Link to="/login">Log in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default ForgotPassword;
