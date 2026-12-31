import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";

// Sidebar ke nav items: naam, route, icon ka SVG path aur badge ka key.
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

// Mobile par neeche wali bottom bar mein sirf yeh 4 items dikhte hain.
// Baaki sab (Explore, Messages, Create, Settings, Admin) hamburger menu mein hain.
const BOTTOM_LABELS = ["Home", "Reels", "Profile", "Notifications"];
const bottomItems = BOTTOM_LABELS.map((label) => navItems.find((item) => item.label === label));
const drawerItems = navItems.filter((item) => !BOTTOM_LABELS.includes(item.label));

// Desktop sidebar aur tablet icon-rail ke nav items.
const railItemBase =
  "relative flex h-11 items-center gap-3.5 rounded-full px-3.5 text-base font-medium text-[#374151] transition hover:bg-surface dark:text-night-text dark:hover:bg-night-surface " +
  "max-lg:w-full max-lg:justify-center max-lg:gap-0 max-lg:p-0 max-lg:text-[0px]";

// Mobile bottom bar ke 4 nav items (labels choti screen par bhi dikhte hain).
const bottomItemBase =
  "relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10.5px] font-medium leading-none text-[#374151] transition dark:text-night-text";

// Hamburger drawer ke nav items.
const drawerItemBase =
  "flex h-12 w-full items-center gap-3.5 rounded-2xl px-4 text-[15px] font-semibold text-[#374151] transition hover:bg-surface dark:text-night-text dark:hover:bg-night-surface";

const itemActive =
  "bg-lavender font-bold text-brand hover:bg-lavender dark:bg-night-lavender dark:text-brand";

// Sidebar:
// - Desktop par left sidebar, tablet par patli icon rail
// - Mobile par upar top bar (logo + hamburger), neeche 4 items ki bottom bar,
//   aur hamburger se khulne wala drawer jismein baaki saare links hain.
function Sidebar() {
  const { user, logout } = useAuth();
  const { unreadMessages, unreadNotifications } = useRealtime();
  const badges = { messages: unreadMessages, notifications: unreadNotifications };
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const hasUnread = unreadMessages + unreadNotifications > 0;

  // Logout button: backend cookie clear karke login page par bhej deta hai.
  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  }

  // Drawer khula ho to Escape dabane se band ho jaye.
  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Badge count wala chota gol circle (bottom bar aur drawer dono mein use hota hai).
  function badge(item, extraClass) {
    if (!item.badgeKey || !(badges[item.badgeKey] > 0)) return null;
    return (
      <span
        className={`flex items-center justify-center rounded-full font-extrabold text-white ${
          item.coral ? "bg-[#e11d48]" : "bg-brand"
        } ${extraClass}`}
      >
        {badges[item.badgeKey]}
      </span>
    );
  }

  // Chota logo tile (top bar aur drawer mein).
  const logoTile =
    "flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[10px] bg-gradient-to-br from-brand to-coral font-display text-[19px] font-extrabold text-white max-[520px]:h-[32px] max-[520px]:w-[32px] max-[520px]:text-[18px]";

  return (
    <>
      {/* ---------- Desktop + tablet sidebar ---------- */}
      <aside className="sticky top-0 hidden h-screen w-[260px] flex-none flex-col bg-white px-[22px] py-7 after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-gradient-to-b after:from-transparent after:via-[#e7e0f7] after:to-transparent dark:bg-night dark:after:via-[#2e2850] md:flex max-lg:w-[78px] max-lg:items-center max-lg:px-2.5 max-lg:py-6">
        <Link to="/" className="relative z-10 flex cursor-pointer items-center gap-2.5" aria-label="Sharely home">
          <div className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-[11px] bg-gradient-to-br from-brand to-coral font-display text-[21px] font-extrabold text-white">
            S
          </div>
          <span className="font-display text-2xl font-extrabold tracking-[-0.5px] max-lg:hidden">Sharely</span>
        </Link>

        <nav className="mt-9 flex flex-col gap-1.5 max-lg:mt-7 max-lg:w-full max-lg:gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.route}
              end={item.route === "/"}
              title={item.label}
              className={({ isActive }) => (isActive ? `${railItemBase} ${itemActive}` : railItemBase)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
                className="h-[22px] w-[22px] flex-none max-lg:h-6 max-lg:w-6"
              >
                <path d={item.path} />
              </svg>
              <span className="whitespace-nowrap">{item.label}</span>
              {badge(
                item,
                "ml-auto h-[22px] min-w-[22px] px-1.5 text-xs max-lg:absolute max-lg:right-0.5 max-lg:top-0 max-lg:ml-0 max-lg:h-[18px] max-lg:min-w-[18px] max-lg:px-1 max-lg:text-[10px]"
              )}
            </NavLink>
          ))}

          {user.role === "admin" && (
            <NavLink
              to="/admin"
              title="Admin Dashboard"
              className={({ isActive }) => (isActive ? `${railItemBase} ${itemActive}` : railItemBase)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px] flex-none max-lg:h-6 max-lg:w-6">
                <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
              </svg>
              <span className="whitespace-nowrap">Admin Dashboard</span>
            </NavLink>
          )}
        </nav>

        {/* Profile summary + logout sirf desktop par dikhte hain */}
        <Link to="/profile" className="mt-auto flex cursor-pointer items-center gap-3 max-lg:hidden">
          <img src={user.profilePic || "/images/image_1.jpg"} alt={user.fullName} className="h-[42px] w-[42px] rounded-full object-cover" />
          <div>
            <div className="text-sm font-extrabold">{user.fullName}</div>
            <div className="text-[13px] text-muted dark:text-night-muted">@{user.username}</div>
          </div>
        </Link>
        <button
          onClick={handleLogout}
          className="mt-4 h-[42px] rounded-full bg-lavender font-extrabold text-brand dark:bg-night-lavender max-lg:hidden"
        >
          Log out
        </button>
      </aside>

      {/* ---------- Mobile top bar: logo + hamburger ---------- */}
      <header className="fixed inset-x-0 top-0 z-[90] flex h-14 items-center justify-between border-b border-line bg-white px-4 shadow-[0_4px_18px_rgba(17,24,39,0.04)] dark:border-night-line dark:bg-night-card md:hidden">
        <Link to="/" className="relative z-10 flex cursor-pointer items-center gap-2.5" aria-label="Sharely home">
          <div className={logoTile}>S</div>
          <span className="font-display text-lg font-extrabold tracking-[-0.3px]">Sharely</span>
        </Link>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Menu kholo"
          aria-expanded={menuOpen}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink dark:border-night-line dark:bg-night-surface dark:text-night-text"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          {hasUnread && (
            <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-coral dark:border-night-card" />
          )}
        </button>
      </header>

      {/* ---------- Mobile hamburger drawer + backdrop ---------- */}
      <div
        className={`fixed inset-0 z-[110] bg-black/40 transition-opacity duration-200 md:hidden ${
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={() => setMenuOpen(false)}
      />
      <aside
        className={`fixed inset-y-0 right-0 z-[120] flex w-[280px] max-w-[82vw] flex-col bg-white p-5 shadow-[-16px_0_40px_rgba(20,5,40,0.18)] transition-transform duration-300 dark:bg-night-card md:hidden ${
          menuOpen ? "translate-x-0" : "pointer-events-none translate-x-full"
        }`}
        aria-hidden={!menuOpen}
      >
        <div className="flex items-center justify-between">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="relative z-10 flex cursor-pointer items-center gap-2.5"
            aria-label="Sharely home"
          >
            <div className={logoTile}>S</div>
            <span className="font-display text-lg font-extrabold">Sharely</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Menu band karo"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-lg font-extrabold text-ink dark:border-night-line dark:bg-night-surface dark:text-night-text"
          >
            ✕
          </button>
        </div>

        {/* Baaki saare links: Explore, Messages, Create, Settings, Admin */}
        <nav className="mt-6 flex flex-col gap-1.5">
          {drawerItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.route}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => (isActive ? `${drawerItemBase} ${itemActive}` : drawerItemBase)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className="h-[22px] w-[22px] flex-none">
                <path d={item.path} />
              </svg>
              <span>{item.label}</span>
              {badge(item, "ml-auto h-5 min-w-5 px-1.5 text-[11px]")}
            </NavLink>
          ))}

          {user.role === "admin" && (
            <NavLink
              to="/admin"
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => (isActive ? `${drawerItemBase} ${itemActive}` : drawerItemBase)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[22px] w-[22px] flex-none">
                <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
              </svg>
              <span>Admin Dashboard</span>
            </NavLink>
          )}
        </nav>

        {/* Neeche user info + logout */}
        <div className="mt-auto border-t border-line pt-4 dark:border-night-line">
          <div className="flex items-center gap-3">
            <img src={user.profilePic || "/images/image_1.jpg"} alt={user.fullName} className="h-11 w-11 rounded-full object-cover" />
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold">{user.fullName}</div>
              <div className="truncate text-[13px] text-muted dark:text-night-muted">@{user.username}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-4 h-11 w-full rounded-full bg-lavender font-extrabold text-brand dark:bg-night-lavender"
          >
            Log out
          </button>
        </div>
      </aside>

      {/* ---------- Mobile bottom bar: sirf 4 main items ---------- */}
      <nav className="fixed inset-x-0 bottom-0 z-[90] flex h-[62px] items-stretch justify-around border-t border-line bg-white px-1.5 py-1 shadow-[0_-6px_24px_rgba(17,24,39,0.06)] dark:border-night-line dark:bg-night-card md:hidden">
        {bottomItems.map((item) => (
          <NavLink
            key={item.label}
            to={item.route}
            end={item.route === "/"}
            className={({ isActive }) => (isActive ? `${bottomItemBase} ${itemActive}` : bottomItemBase)}
          >
            <span className="relative flex flex-col items-center gap-[3px]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className="h-[22px] w-[22px]">
                <path d={item.path} />
              </svg>
              {badge(item, "absolute -right-2.5 -top-1 h-[18px] min-w-[18px] px-1 text-[10px]")}
            </span>
            <span className="whitespace-nowrap">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}

export default Sidebar;
