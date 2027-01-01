import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { btnPillLight, pageColumn } from "../ui";

// Settings page: private account, dark mode, and logout.
// Dark mode works through the html data-theme attribute and is saved in localStorage.
const toggleRow =
  "mt-[18px] flex items-center justify-between gap-5 border-t border-[#f0ebfa] py-4 dark:border-night-line max-[520px]:gap-3";
const toggleHint = "mt-[3px] block font-medium text-[#9ca3af]";
const toggleInput = "h-[22px] w-[22px] accent-brand";

function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.isPrivate));
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("sharely-theme") === "dark"
  );
  const [message, setMessage] = useState("");

  // Dark mode on/off: sets data-theme on html, which activates Tailwind's dark: variant.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    localStorage.setItem("sharely-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  // Private account toggle: saved in the backend.
  async function handlePrivateToggle(value) {
    setIsPrivate(value);
    try {
      await api.put("/users/profile", { isPrivate: value });
      setMessage(value ? "Account is private now" : "Account is public now");
    } catch (error) {
      setMessage("Not able to save changes?");
    }
  }

  // Logout: clears the backend cookie, closes the socket, and returns to the login page.
  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <AppLayout>
      <main className={`${pageColumn} max-w-[640px]`}>
        <h2 className="mb-2 text-[28px] font-bold max-md:text-[23px] max-[520px]:text-[21px]">Settings</h2>

        <div className="max-w-[640px] rounded-3xl border border-line bg-white p-6 shadow-card dark:border-night-line dark:bg-night-card max-md:max-w-full max-md:p-[18px] max-[520px]:p-3.5">
          {message && (
            <p className="my-3 rounded-[14px] bg-[#e7f8f1] px-4 py-3 text-sm text-[#067647]">{message}</p>
          )}

          <label className={`${toggleRow} border-t-0`}>
            <span>
              <b>Private account</b>
              <small className={toggleHint}>Only approved followers can see your posts and stories</small>
            </span>
            <input
              type="checkbox"
              className={toggleInput}
              checked={isPrivate}
              onChange={(event) => handlePrivateToggle(event.target.checked)}
            />
          </label>

          <label className={toggleRow}>
            <span>
              <b>Dark mode</b>
              <small className={toggleHint}>Dark background, easier on the eyes</small>
            </span>
            <input
              type="checkbox"
              className={toggleInput}
              checked={darkMode}
              onChange={(event) => setDarkMode(event.target.checked)}
            />
          </label>

          <label className={toggleRow}>
            <span>
              <b>Edit profile</b>
              <small className={toggleHint}>Name, bio, website and photo changes</small>
            </span>
            <Link to="/edit-profile" className={btnPillLight}>
              Open
            </Link>
          </label>

          <button
            className="mt-6 h-12 w-full rounded-full bg-[#ffe9ec] text-sm font-extrabold text-[#c81e3a]"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </main>
    </AppLayout>
  );
}

export default Settings;
