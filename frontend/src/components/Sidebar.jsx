import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";

// Sidebar ke nav items: naam, icon ka rasta (SVG path) aur badge agar ho.
// Icon Stitch design jaisay outline style mein hain.
const navItems = [
  { label: "Home", route: "/", path: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" },
  { label: "Explore", route: "/explore", path: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Zm3.5-12.5-2 5-5 2 2-5z" },
  { label: "Reels", route: "/reels", path: "M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 9l5 3-5 3z" },
  { label: "Messages", route: "/messages", badgeKey: "messages", path: "M4 5h16v11H9l-5 4z" },
  { label: "Notifications", route: "/notifications", badgeKey: "notifications", coral: true, path: "M12 20.5C7 16.5 3.5 13.3 3.5 9.6A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.6c0 3.7-3.5 6.9-8.5 10.9Z" },
  { label: "Create", route: "/create", path: "M5 5h14v14H5zM12 8v8M8 12h8" },
  { label: "Profile", route: "/profile", path: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" },
  { label: "Settings", route: "/settings", path: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7-3a7 7 0 0 1-.1 1.2l2 1.5-2 3.4-2.3-1a7 7 0 0 1-2 1.2L14.2 21h-4l-.4-2.7a7 7 0 0 1-2-1.2l-2.3 1-2-3.4 2-1.5A7 7 0 0 1 5 12a7 7 0 0 1 .1-1.2l-2-1.5 2-3.4 2.3 1a7 7 0 0 1 2-1.2L9.8 3h4l.4 2.7a7 7 0 0 1 2 1.2l2.3-1 2 3.4-2 1.5c.06.4.1.8.1 1.2Z" },
];

// Yeh component left sidebar hai jo har logged-in page par dikhega.
function Sidebar() {
  const { user, logout } = useAuth();
  const { unreadMessages, unreadNotifications } = useRealtime();
  // Live badge counts: naya message/notification aate hi number badal jata hai.
  const badges = { messages: unreadMessages, notifications: unreadNotifications };
  const navigate = useNavigate();

  // Logout button dabane par backend se logout karke login page par bhej deta hai.
  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <aside className="sidebar">
      <div className="logo-row">
        <div className="logo-tile">S</div>
        <span className="logo-text">Sharely</span>
      </div>

      <nav>
        {navItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.route}
            end={item.route === "/"}
            className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
              <path d={item.path} />
            </svg>
            {item.label}
            {item.badgeKey && badges[item.badgeKey] > 0 && (
              <span className={item.coral ? "nav-badge coral" : "nav-badge"}>
                {badges[item.badgeKey]}
              </span>
            )}
          </NavLink>
        ))}
        {user.role === "admin" && (
          <NavLink
            to="/admin"
            className={({ isActive }) => (isActive ? "nav-item active" : "nav-item")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></svg>
            Admin Dashboard
          </NavLink>
        )}
      </nav>

      <div className="sidebar-user">
        <img src={user.profilePic || "/images/image_1.jpg"} alt={user.fullName} />
        <div>
          <div className="name">{user.fullName}</div>
          <div className="username">@{user.username}</div>
        </div>
      </div>
      <button className="logout-button" onClick={handleLogout}>Log out</button>
    </aside>
  );
}

export default Sidebar;
