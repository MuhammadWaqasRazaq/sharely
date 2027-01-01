import { useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { samplePosts, sampleUsers } from "../data/sampleData";
import { btnChip, btnGradient, cardClass, chipActive, fieldClass, successBox } from "../ui";

// Admin Dashboard: visible only to users with the admin role.
// Sections: Overview, Users, Content, Reports, Settings.
// When the backend is empty, sample numbers are shown so the design makes sense.
// Tables scroll horizontally on small screens; stats are shown in 2 columns.
const sampleStats = {
  totalUsers: 148920,
  totalPosts: 1284510,
  totalReels: 342180,
  openReports: 14,
  blockedUsers: 23,
};
const sampleGrowth = [
  { day: "Mon", users: 42 }, { day: "Tue", users: 58 }, { day: "Wed", users: 51 },
  { day: "Thu", users: 74 }, { day: "Fri", users: 96 }, { day: "Sat", users: 120 },
  { day: "Sun", users: 88 },
];

// Small repeated styles for the admin page.
const tableActionButton =
  "rounded-full bg-lavender px-3 py-[7px] text-xs font-extrabold text-brand dark:bg-night-lavender";
const labelClass = "mb-[7px] mt-3.5 block text-[13px] font-bold";
const toggleLabel = "flex items-center justify-between gap-5 border-t border-[#f0ebfa] py-4 dark:border-night-line max-[520px]:gap-3";
const toggleSmall = "mt-[3px] block font-medium text-[#9ca3af]";

function AdminDashboard() {
  const [section, setSection] = useState("overview");
  const [stats, setStats] = useState(sampleStats);
  const [growth, setGrowth] = useState(sampleGrowth);
  const [users, setUsers] = useState([]);
  const [content, setContent] = useState([]);
  const [reports, setReports] = useState([]);
  const [settings, setSettings] = useState({
    siteName: "Sharely",
    tagline: "Share your moments",
    maintenanceMode: false,
    allowRegistration: true,
    autoModeration: false,
  });
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  // Fetches the overview numbers when the page opens.
  useEffect(() => {
    async function loadOverview() {
      try {
        const response = await api.get("/admin/overview");
        setStats(response.data.stats);
        setGrowth(response.data.growth);
      } catch (error) {
        // If the backend is unavailable, the sample numbers stay as they are.
      }
    }
    loadOverview();
  }, []);

  // Fetches that section's data whenever the section changes.
  useEffect(() => {
    async function loadSection() {
      try {
        if (section === "users") {
          const response = await api.get("/admin/users?search=" + search);
          setUsers(response.data.users.length > 0 ? response.data.users : sampleUsers);
        }
        if (section === "content") {
          const response = await api.get("/admin/content");
          setContent(response.data.posts.length > 0 ? response.data.posts : samplePosts);
        }
        if (section === "reports") {
          const response = await api.get("/admin/reports");
          setReports(response.data.reports);
        }
        if (section === "settings") {
          const response = await api.get("/admin/settings");
          setSettings(response.data.settings);
        }
      } catch (error) {
        if (section === "users") setUsers(sampleUsers);
        if (section === "content") setContent(samplePosts);
      }
    }
    loadSection();
  }, [section, search]);

  // Action on a user: block, verify, or make admin. The UI updates immediately.
  async function userAction(person, action) {
    try {
      await api.put("/admin/users/" + person._id + "/" + action);
      setMessage("Action ho gaya: " + action + " - " + person.username);
    } catch (error) {
      setMessage("Sample data hai, backend chalao to asal action hoga");
    }
    setUsers(
      users.map((item) => {
        if (item._id !== person._id) return item;
        if (action === "block") return { ...item, isBlocked: !item.isBlocked };
        if (action === "verify") return { ...item, isVerified: !item.isVerified };
        if (action === "role") return { ...item, role: item.role === "admin" ? "user" : "admin" };
        return item;
      })
    );
  }

  // Deletes a user; asks for confirmation first.
  async function deleteUser(person) {
    if (!window.confirm(person.username + " ko hamesha ke liye delete karen?")) return;
    setUsers(users.filter((item) => item._id !== person._id));
    try {
      await api.delete("/admin/users/" + person._id);
    } catch (error) {
      // With sample data, it is only removed from the list.
    }
  }

  // Deletes content as a moderation action.
  async function deleteContent(post) {
    setContent(content.filter((item) => item._id !== post._id));
    try {
      await api.delete("/admin/content/" + post._id);
    } catch (error) {
      // With sample data, it is only removed from the list.
    }
  }

  // Decision on a report: resolved or dismissed.
  async function decideReport(report, status) {
    setReports(reports.map((item) => (item._id === report._id ? { ...item, status } : item)));
    try {
      await api.put("/admin/reports/" + report._id, { status });
    } catch (error) {
      // With sample data, only the status changes.
    }
  }

  // Saves the settings.
  async function saveSettings(event) {
    event.preventDefault();
    try {
      await api.put("/admin/settings", settings);
      setMessage("Settings save ho gayi");
    } catch (error) {
      setMessage("Sample mode: backend chalao to settings save hongi");
    }
  }

  const maxGrowth = Math.max(...growth.map((item) => item.users), 1);

  return (
    <AppLayout>
      <main className="mx-auto w-full max-w-[1080px] flex-1 p-8 max-lg:p-6 max-md:p-4 max-[520px]:p-3">
        <h2 className="mb-2 text-[28px] font-bold max-md:text-[23px] max-[520px]:text-[21px]">Admin Dashboard</h2>
        <p className="text-sm text-muted dark:text-night-muted">Sharely ka poora control yahan se hota hai.</p>
        {message && <p className={successBox}>{message}</p>}

        {/* Section switcher */}
        <div className="my-[18px] flex flex-wrap gap-2.5 max-md:my-3.5 max-md:gap-2">
          {["overview", "users", "content", "reports", "settings"].map((name) => (
            <button
              key={name}
              className={`${btnChip} ${section === name ? chipActive : ""}`}
              onClick={() => setSection(name)}
            >
              {name.charAt(0).toUpperCase() + name.slice(1)}
              {name === "reports" && stats.openReports > 0 ? " (" + stats.openReports + ")" : ""}
            </button>
          ))}
        </div>

        {section === "overview" && (
          <>
            {/* Stats cards: 4 columns on desktop, 2 columns on small screens */}
            <div className="grid grid-cols-2 gap-3 min-[901px]:grid-cols-4 min-[901px]:gap-4 max-md:gap-2.5">
              <div className={`${cardClass} flex flex-col gap-2 p-[22px] max-md:p-4`}>
                <span className="text-[13.5px] font-bold text-muted dark:text-night-muted">Total Users</span>
                <b className="font-display text-[29px] max-md:text-[23px]">{stats.totalUsers.toLocaleString()}</b>
              </div>
              <div className={`${cardClass} flex flex-col gap-2 p-[22px] max-md:p-4`}>
                <span className="text-[13.5px] font-bold text-muted dark:text-night-muted">Total Posts</span>
                <b className="font-display text-[29px] max-md:text-[23px]">{stats.totalPosts.toLocaleString()}</b>
              </div>
              <div className={`${cardClass} flex flex-col gap-2 p-[22px] max-md:p-4`}>
                <span className="text-[13.5px] font-bold text-muted dark:text-night-muted">Total Reels</span>
                <b className="font-display text-[29px] max-md:text-[23px]">{stats.totalReels.toLocaleString()}</b>
              </div>
              <div className={`${cardClass} flex flex-col gap-2 p-[22px] max-md:p-4`}>
                <span className="text-[13.5px] font-bold text-muted dark:text-night-muted">Open Reports</span>
                <b className="font-display text-[29px] text-coral max-md:text-[23px]">{stats.openReports}</b>
              </div>
            </div>

            {/* Growth chart */}
            <div className={`${cardClass} mt-5 p-6 max-md:p-4`}>
              <b>Community Growth</b>
              <div className="mt-5 flex h-[190px] items-end gap-[26px] px-3 max-md:h-[170px] max-md:gap-2.5 max-md:px-0.5">
                {growth.map((item) => (
                  <div className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" key={item.day}>
                    <div
                      className="w-full max-w-[52px] rounded-t-xl rounded-b-[4px] bg-gradient-to-b from-coral to-brand"
                      style={{ height: Math.max(12, (item.users / maxGrowth) * 140) + "px" }}
                    />
                    <span className="text-[12.5px] font-bold text-muted dark:text-night-muted">{item.day}</span>
                    <small className="text-[#9ca3af]">{item.users}</small>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {section === "users" && (
          <div className={`${cardClass} p-[22px] max-md:p-4`}>
            <input
              className="h-12 w-full rounded-full border border-line bg-surface px-5 outline-none focus:border-brand focus:bg-white dark:border-night-line dark:bg-night-surface dark:text-night-text dark:focus:border-brand dark:focus:bg-night-card"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users..."
            />
            {/* The table scrolls horizontally on small screens */}
            <div className="w-full overflow-x-auto">
              <table className="mt-4 w-full border-collapse text-sm max-md:min-w-[640px]">
                <thead>
                  <tr>
                    <th className="border-b border-line p-2.5 text-left text-muted dark:border-night-line dark:text-night-muted">User</th>
                    <th className="border-b border-line p-2.5 text-left text-muted dark:border-night-line dark:text-night-muted">Role</th>
                    <th className="border-b border-line p-2.5 text-left text-muted dark:border-night-line dark:text-night-muted">Status</th>
                    <th className="border-b border-line p-2.5 text-left text-muted dark:border-night-line dark:text-night-muted">Control</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((person) => (
                    <tr key={person._id}>
                      <td className="border-b border-[#f0ebfa] px-2.5 py-[13px] align-middle dark:border-night-line">
                        <div className="flex items-center gap-3">
                          <img
                            src={person.profilePic || "/images/image_1.jpg"}
                            alt={person.username}
                            className="h-[42px] w-[42px] rounded-full object-cover"
                          />
                          <div>
                            <b>@{person.username}</b>
                            <div className="text-sm text-muted dark:text-night-muted">{person.fullName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="border-b border-[#f0ebfa] px-2.5 py-[13px] align-middle dark:border-night-line">{person.role || "user"}</td>
                      <td className="border-b border-[#f0ebfa] px-2.5 py-[13px] align-middle dark:border-night-line">
                        {person.isBlocked ? "Blocked" : person.isVerified ? "Verified" : "Active"}
                      </td>
                      <td className="border-b border-[#f0ebfa] px-2.5 py-[13px] align-middle dark:border-night-line">
                        <div className="flex flex-wrap gap-[7px]">
                          <button className={tableActionButton} onClick={() => userAction(person, "block")}>
                            {person.isBlocked ? "Unblock" : "Block"}
                          </button>
                          <button className={tableActionButton} onClick={() => userAction(person, "verify")}>
                            {person.isVerified ? "Unverify" : "Verify"}
                          </button>
                          <button className={tableActionButton} onClick={() => userAction(person, "role")}>
                            {person.role === "admin" ? "Remove Admin" : "Make Admin"}
                          </button>
                          <button
                            className="rounded-full bg-[#ffe9ec] px-3 py-[7px] text-xs font-extrabold text-[#c81e3a] dark:bg-[#3a1a26]"
                            onClick={() => deleteUser(person)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {section === "content" && (
          <div className="grid grid-cols-3 gap-4 max-[900px]:grid-cols-2 max-[520px]:grid-cols-1 max-md:gap-2.5">
            {content.map((post) => (
              <div className={`${cardClass} p-3.5 max-md:p-2.5`} key={post._id}>
                <img
                  src={post.imageUrl}
                  alt={post.caption}
                  className="aspect-square w-full rounded-2xl object-cover"
                />
                <p className="mt-[11px] text-sm"><b>@{post.user?.username}</b> · {post.type}</p>
                <p className="text-sm text-muted dark:text-night-muted">{post.caption}</p>
                <button
                  className="mt-3 rounded-full bg-[#ffe9ec] px-4 py-[9px] text-[13px] font-extrabold text-[#c81e3a] dark:bg-[#3a1a26]"
                  onClick={() => deleteContent(post)}
                >
                  Delete content
                </button>
              </div>
            ))}
          </div>
        )}

        {section === "reports" && (
          <div className={`${cardClass} p-[22px] max-md:p-4`}>
            {reports.length === 0 && (
              <p className="text-sm text-muted dark:text-night-muted">
                Abhi koi report nahi hai. Seed script chalao to aik demo report aa jayegi.
              </p>
            )}
            {reports.map((report) => (
              <div
                className="flex items-center justify-between gap-[18px] border-b border-[#f0ebfa] py-4 max-md:flex-col max-md:items-start max-md:gap-2.5 dark:border-night-line"
                key={report._id}
              >
                <div>
                  <b>{report.reason}</b>
                  <div className="text-sm text-muted dark:text-night-muted">
                    Reporter: @{report.reporter?.username} · Status: {report.status}
                  </div>
                </div>
                <div className="flex flex-wrap gap-[7px]">
                  <button className={tableActionButton} onClick={() => decideReport(report, "resolved")}>Resolve</button>
                  <button className={tableActionButton} onClick={() => decideReport(report, "dismissed")}>Dismiss</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {section === "settings" && (
          <form
            className={`${cardClass} flex max-w-[640px] flex-col p-6 max-md:max-w-full max-md:p-[18px] max-[520px]:p-3.5`}
            onSubmit={saveSettings}
          >
            <label className={labelClass}>Site name</label>
            <input
              className={`${fieldClass} py-3`}
              value={settings.siteName}
              onChange={(event) => setSettings({ ...settings, siteName: event.target.value })}
            />
            <label className={labelClass}>Tagline</label>
            <input
              className={`${fieldClass} py-3`}
              value={settings.tagline}
              onChange={(event) => setSettings({ ...settings, tagline: event.target.value })}
            />
            <label className={toggleLabel}>
              <span>
                <b>Maintenance mode</b>
                <small className={toggleSmall}>Website band karke maintenance message dikhao</small>
              </span>
              <input
                type="checkbox"
                className="h-[22px] w-[22px] accent-brand"
                checked={settings.maintenanceMode}
                onChange={(event) => setSettings({ ...settings, maintenanceMode: event.target.checked })}
              />
            </label>
            <label className={toggleLabel}>
              <span>
                <b>Allow registration</b>
                <small className={toggleSmall}>Naye users account bana saken</small>
              </span>
              <input
                type="checkbox"
                className="h-[22px] w-[22px] accent-brand"
                checked={settings.allowRegistration}
                onChange={(event) => setSettings({ ...settings, allowRegistration: event.target.checked })}
              />
            </label>
            <label className={toggleLabel}>
              <span>
                <b>Auto moderation</b>
                <small className={toggleSmall}>Report hui content khud chhupa do</small>
              </span>
              <input
                type="checkbox"
                className="h-[22px] w-[22px] accent-brand"
                checked={settings.autoModeration}
                onChange={(event) => setSettings({ ...settings, autoModeration: event.target.checked })}
              />
            </label>
            <button type="submit" className={`${btnGradient} mt-[22px]`}>Save Settings</button>
          </form>
        )}
      </main>
    </AppLayout>
  );
}

export default AdminDashboard;
