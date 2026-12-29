import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Login page: Stitch design jaisa split layout, left gradient branding, right form.
function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Form submit honay par yeh function chalta hai aur backend ko login ki request bhejta hai.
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
          <h2>Welcome back</h2>
          <p className="auth-subtitle">Log in to continue sharing with your community.</p>

          {error && <p className="error-box">{error}</p>}

          <label>Email or username</label>
          <input
            type="email"
            placeholder="maya@sharely.app"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <Link className="forgot-link" to="/forgot-password">Forgot password?</Link>

          <button type="submit" className="gradient-button" disabled={submitting}>
            {submitting ? "Logging in..." : "Log in"}
          </button>

          <div className="or-divider">OR</div>

          <button type="button" className="google-button">
            <span className="google-g">G</span> Continue with Google
          </button>

          <p className="auth-switch">
            Don't have an account? <Link to="/signup">Create new account</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;
