import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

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

  // Form submit honay par saara data backend ko bhejta hai, account bante hi home page khul jata hai.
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
    <div className="auth-page">
      <div className="auth-left">
        <div className="logo-row">
          <div className="logo-tile">S</div>
          <span className="logo-text">Sharely</span>
        </div>
        <div className="auth-left-main">
          <h1>Share your moments</h1>
          <p>
            Create your space to post photography, short reels, and real-time
            updates with friends around the world.
          </p>
          <div className="auth-preview-card">
            <img src="/images/image_3.jpg" alt="Kyoto evening lanterns" />
          </div>
        </div>
      </div>

      <div className="auth-right">
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Create your account</h2>
          <p className="auth-subtitle">Join Sharely in seconds and start sharing.</p>

          {error && <p className="error-box">{error}</p>}

          <label>Full name</label>
          <input
            type="text"
            placeholder="Maya Lin"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
          />

          <label>Username</label>
          <input
            type="text"
            placeholder="@maya.lin"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />

          <label>Email</label>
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
            placeholder="Create a strong password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button type="submit" className="gradient-button" disabled={submitting}>
            {submitting ? "Creating account..." : "Sign up"}
          </button>

          <p className="terms-text">
            By signing up, you agree to our Terms, Privacy Policy and Cookies Policy.
          </p>

          <div className="or-divider">OR</div>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Signup;
