import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

// Settings page: private account, dark mode aur logout.
// Dark mode CSS variables se chalta hai aur pasand browser mein save rehti hai,
// taake agli dafa khulne par bhi wahi mode mile.
function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.isPrivate));
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("sharely-theme") === "dark"
  );
  const [message, setMessage] = useState("");

  // Dark mode on/off: html par data-theme lagta hai, CSS rang badal deti hai.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    localStorage.setItem("sharely-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  // Private account toggle: backend mein save ho jata hai.
  async function handlePrivateToggle(value) {
    setIsPrivate(value);
    try {
      await api.put("/users/profile", { isPrivate: value });
      setMessage(value ? "Account private ho gaya" : "Account public ho gaya");
    } catch (error) {
      setMessage("Save nahi ho saka, backend chal raha hai?");
    }
  }

  // Logout: backend cookie khatam, socket band, login page par wapis.
  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="page-column narrow">
        <h2 className="page-title">Settings</h2>

        <div className="card edit-card">
          {message && <p className="success-box">{message}</p>}

          <label className="toggle-row">
            <span>
              <b>Private account</b>
              <small>Sirf approved followers tumhari posts aur stories dekh sakenge</small>
            </span>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(event) => handlePrivateToggle(event.target.checked)}
            />
          </label>

          <label className="toggle-row">
            <span>
              <b>Dark mode</b>
              <small>Kaala background, aankhon ke liye asaan</small>
            </span>
            <input
              type="checkbox"
              checked={darkMode}
              onChange={(event) => setDarkMode(event.target.checked)}
            />
          </label>

          <label className="toggle-row">
            <span>
              <b>Edit profile</b>
              <small>Naam, bio, website aur photo badlo</small>
            </span>
            <Link to="/edit-profile" className="pill-button light">Open</Link>
          </label>

          <button className="danger-button settings-logout" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </main>
    </div>
  );
}

export default Settings;
