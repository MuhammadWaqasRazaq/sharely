import { useId } from "react";

// Sharely ka logo mark: gradient rounded tile jis mein white S aur do share nodes hain.
// Sidebar, mobile header aur auth pages sab isi ek component ko use karte hain.
export function LogoMark({ className = "h-10 w-10" }) {
  const rawId = useId();
  const gradientId = "sharely-gradient-" + rawId.replace(/:/g, "");

  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Sharely logo">
      <defs>
        <linearGradient id={gradientId} x1="6" y1="8" x2="58" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#7C3AED" />
          <stop offset="0.5" stopColor="#C738C9" />
          <stop offset="1" stopColor="#FF5A7A" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill={`url(#${gradientId})`} />
      <path
        d="M 43 17 C 39.5 12.8 36 11 31.5 11 C 23.2 11 17.5 15.2 17.5 21.2 C 17.5 26.8 22 30 31.2 32.2 C 40.6 34.4 46.2 37.3 46.2 43.2 C 46.2 49 40.5 52.8 32.2 52.8 C 26.5 52.8 21.8 51.1 18.2 47.8"
        fill="none"
        stroke="#fff"
        strokeWidth="8.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="43" cy="17" r="5.6" fill="#fff" />
      <circle cx="18.2" cy="47.8" r="5.6" fill="#fff" />
    </svg>
  );
}

export default LogoMark;
