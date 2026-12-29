import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { samplePosts, sampleUsers } from "../data/sampleData";

// Admin Dashboard: sirf admin role walay user ko dikhta hai.
// Sections: Overview, Users, Content, Reports, Settings.
// Backend khaali ho to sample numbers dikhte hain taake design samajh aaye.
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

  // Page khulne par overview ke numbers mangta hai.
  useEffect(() => {
    async function loadOverview() {
      try {
        const response = await api.get("/admin/overview");
        setStats(response.data.stats);
        setGrowth(response.data.growth);
      } catch (error) {
        // Backend na ho to sample numbers hi rehte hain.
      }
    }
    loadOverview();
  }, []);

  // Section badalne par us section ka data mangta hai.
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

  // User par action: block, verify ya admin banana. UI foran update hota hai.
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

  // User delete karna, pehle confirm poochta hai.
  async function deleteUser(person) {
    if (!window.confirm(person.username + " ko hamesha ke liye delete karen?")) return;
    setUsers(users.filter((item) => item._id !== person._id));
    try {
      await api.delete("/admin/users/" + person._id);
    } catch (error) {
      // Sample data par sirf list se hat jata hai.
    }
  }

  // Content delete karna moderation se.
  async function deleteContent(post) {
    setContent(content.filter((item) => item._id !== post._id));
    try {
      await api.delete("/admin/content/" + post._id);
    } catch (error) {
      // Sample data par sirf list se hat jata hai.
    }
  }

  // Report ka faisla: resolved ya dismissed.
  async function decideReport(report, status) {
    setReports(reports.map((item) => (item._id === report._id ? { ...item, status } : item)));
    try {
      await api.put("/admin/reports/" + report._id, { status });
    } catch (error) {
      // Sample data par sirf status badalta hai.
    }
  }

  // Settings save karna.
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
    <div className="app-layout">
      <Sidebar />
      <main className="page-column admin-page">
        <h2 className="page-title">Admin Dashboard</h2>
        <p className="muted-text">Sharely ka poora control yahan se hota hai.</p>
        {message && <p className="success-box">{message}</p>}

        <div className="chip-row">
          {["overview", "users", "content", "reports", "settings"].map((name) => (
            <button
              key={name}
              className={section === name ? "chip active" : "chip"}
              onClick={() => setSection(name)}
            >
              {name.charAt(0).toUpperCase() + name.slice(1)}
              {name === "reports" && stats.openReports > 0 ? " (" + stats.openReports + ")" : ""}
            </button>
          ))}
        </div>

        {section === "overview" && (
          <>
            <div className="stat-grid">
              <div className="card stat-card"><span>Total Users</span><b>{stats.totalUsers.toLocaleString()}</b></div>
              <div className="card stat-card"><span>Total Posts</span><b>{stats.totalPosts.toLocaleString()}</b></div>
              <div className="card stat-card"><span>Total Reels</span><b>{stats.totalReels.toLocaleString()}</b></div>
              <div className="card stat-card"><span>Open Reports</span><b className="coral-text">{stats.openReports}</b></div>
            </div>
            <div className="card chart-card">
              <b>Community Growth</b>
              <div className="growth-chart">
                {growth.map((item) => (
                  <div className="growth-column" key={item.day}>
                    <div
                      className="growth-bar"
                      style={{ height: Math.max(12, (item.users / maxGrowth) * 140) + "px" }}
                    />
                    <span>{item.day}</span>
                    <small>{item.users}</small>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {section === "users" && (
          <div className="card table-card">
            <input
              className="search-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users..."
            />
            <table className="admin-table">
              <thead>
                <tr><th>User</th><th>Role</th><th>Status</th><th>Control</th></tr>
              </thead>
              <tbody>
                {users.map((person) => (
                  <tr key={person._id}>
                    <td>
                      <div className="table-user">
                        <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} />
                        <div>
                          <b>@{person.username}</b>
                          <div className="muted-text">{person.fullName}</div>
                        </div>
                      </div>
                    </td>
                    <td>{person.role || "user"}</td>
                    <td>{person.isBlocked ? "Blocked" : person.isVerified ? "Verified" : "Active"}</td>
                    <td>
                      <div className="table-actions">
                        <button onClick={() => userAction(person, "block")}>
                          {person.isBlocked ? "Unblock" : "Block"}
                        </button>
                        <button onClick={() => userAction(person, "verify")}>
                          {person.isVerified ? "Unverify" : "Verify"}
                        </button>
                        <button onClick={() => userAction(person, "role")}>
                          {person.role === "admin" ? "Remove Admin" : "Make Admin"}
                        </button>
                        <button className="danger" onClick={() => deleteUser(person)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {section === "content" && (
          <div className="content-grid">
            {content.map((post) => (
              <div className="card content-item" key={post._id}>
                <img src={post.imageUrl} alt={post.caption} />
                <p><b>@{post.user?.username}</b> · {post.type}</p>
                <p className="muted-text">{post.caption}</p>
                <button className="danger-button" onClick={() => deleteContent(post)}>
                  Delete content
                </button>
              </div>
            ))}
          </div>
        )}

        {section === "reports" && (
          <div className="card table-card">
            {reports.length === 0 && (
              <p className="muted-text">
                Abhi koi report nahi hai. Seed script chalao to aik demo report aa jayegi.
              </p>
            )}
            {reports.map((report) => (
              <div className="report-row" key={report._id}>
                <div>
                  <b>{report.reason}</b>
                  <div className="muted-text">
                    Reporter: @{report.reporter?.username} · Status: {report.status}
                  </div>
                </div>
                <div className="table-actions">
                  <button onClick={() => decideReport(report, "resolved")}>Resolve</button>
                  <button onClick={() => decideReport(report, "dismissed")}>Dismiss</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {section === "settings" && (
          <form className="card edit-card" onSubmit={saveSettings}>
            <label>Site name</label>
            <input
              value={settings.siteName}
              onChange={(event) => setSettings({ ...settings, siteName: event.target.value })}
            />
            <label>Tagline</label>
            <input
              value={settings.tagline}
              onChange={(event) => setSettings({ ...settings, tagline: event.target.value })}
            />
            <label className="toggle-row">
              <span><b>Maintenance mode</b><small>Website band karke maintenance message dikhao</small></span>
              <input
                type="checkbox"
                checked={settings.maintenanceMode}
                onChange={(event) => setSettings({ ...settings, maintenanceMode: event.target.checked })}
              />
            </label>
            <label className="toggle-row">
              <span><b>Allow registration</b><small>Naye users account bana saken</small></span>
              <input
                type="checkbox"
                checked={settings.allowRegistration}
                onChange={(event) => setSettings({ ...settings, allowRegistration: event.target.checked })}
              />
            </label>
            <label className="toggle-row">
              <span><b>Auto moderation</b><small>Report hui content khud chhupa do</small></span>
              <input
                type="checkbox"
                checked={settings.autoModeration}
                onChange={(event) => setSettings({ ...settings, autoModeration: event.target.checked })}
              />
            </label>
            <button type="submit" className="gradient-button">Save Settings</button>
          </form>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
