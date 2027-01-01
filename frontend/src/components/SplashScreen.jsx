import LogoMark from "./Logo";

// App start/refresh par auth check chalte waqt dikhne wali splash screen.
// Beech mein Sharely logo aur neeche gradient dots hain.
const dotColors = ["#7C3AED", "#A855F7", "#C738C9", "#F472B6", "#FF5A7A"];

function SplashScreen() {
  return (
    <div
      className="fixed inset-0 z-[999] flex flex-col items-center justify-center overflow-hidden bg-white dark:bg-night"
      role="status"
      aria-label="Loading Sharely"
    >
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.18),rgba(255,90,122,0.08),transparent_70%)] blur-2xl" />

      <div className="relative flex flex-col items-center gap-4">
        <LogoMark className="h-20 w-20 animate-pulse drop-shadow-[0_18px_35px_rgba(124,58,237,0.28)] max-md:h-16 max-md:w-16" />
        <span className="font-display text-[32px] font-extrabold tracking-tight bg-gradient-to-r from-brand via-[#C738C9] to-coral bg-clip-text text-transparent max-md:text-[27px]">
          Sharely
        </span>
      </div>

      <div className="absolute bottom-10 left-1/2 flex -translate-x-1/2 items-center gap-2 max-md:bottom-8">
        {dotColors.map((color, index) => (
          <span
            key={color}
            className="splash-dot h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: color, animationDelay: `${index * 0.12}s` }}
          />
        ))}
      </div>
    </div>
  );
}

export default SplashScreen;
