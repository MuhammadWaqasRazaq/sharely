import { Link } from "react-router-dom";
import LogoMark from "./Logo";

// Login, Signup, Forgot Password aur Reset Password charon ka same layout.
// Screen ke center mein rounded card: left par logo + tagline + bari illustration,
// right par form. Choti screen par illustration compact ho jati hai.
function AuthLayout({ description, children }) {
  return (
    <div className="flex h-[100dvh] items-center justify-center overflow-hidden bg-[#F6F3FF] p-3 dark:bg-night sm:p-5 lg:p-6">
      <div className="grid h-full max-h-[780px] w-full max-w-[1120px] overflow-hidden rounded-[28px] border border-white bg-white shadow-[0_24px_70px_rgba(42,23,88,0.14)] dark:border-night-line dark:bg-night-card lg:grid-cols-[1.05fr_0.95fr]">
        {/* ---------- Left: logo + tagline + big illustration (desktop) ---------- */}
        <div className="relative m-2.5 hidden min-h-0 flex-col overflow-hidden rounded-[22px] bg-[#EFE9FF] p-7 dark:bg-[#241A47] lg:flex xl:p-8">
          <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#FF5A7A]/15" />
          <div className="pointer-events-none absolute -bottom-16 -left-12 h-52 w-52 rounded-full bg-[#7C3AED]/15" />

          <Link
            to="/"
            className="relative z-10 flex w-fit shrink-0 items-center gap-2.5"
            aria-label="Sharely home"
          >
            <LogoMark className="h-9 w-9 flex-none" />
            <span className="font-display text-xl font-extrabold tracking-[-0.5px] text-ink dark:text-night-text">
              Sharely
            </span>
          </Link>

          <div className="relative z-10 flex min-h-0 flex-1 flex-col py-3">
            <span className="mb-2.5 inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand dark:bg-night-lavender dark:text-[#b79bff]">
              <span className="h-1.5 w-1.5 rounded-full bg-coral" />
              Share your moments
            </span>
            <h1 className="shrink-0 font-display text-[32px] font-extrabold leading-[1.08] tracking-[-0.8px] text-ink dark:text-night-text xl:text-[38px]">
              Share what you love.
              <br />
              Stay close to your people.
            </h1>
            <p className="mt-2.5 line-clamp-2 max-w-[430px] shrink-0 text-[13.5px] leading-relaxed text-muted dark:text-night-muted">
              {description}
            </p>

            <div className="mt-3 min-h-0 flex-1">
              <img
                src="/loginpng.png"
                alt="Friends sharing moments on Sharely"
                className="h-full w-full object-contain drop-shadow-[0_24px_40px_rgba(124,58,237,0.16)]"
              />
            </div>
          </div>

          <div className="relative z-10 flex shrink-0 items-center gap-2 text-[12px] font-semibold text-muted dark:text-night-muted">
            <span className="h-2 w-2 rounded-full bg-[#22c55e]" />
            Real people. Real moments. Real-time conversations.
          </div>
        </div>

        {/* ---------- Right: form area ---------- */}
        <div className="min-h-0 overflow-y-auto">
          <div className="flex min-h-full flex-col justify-center">
            {/* Mobile compact logo + tagline + illustration */}
            <div className="flex flex-col items-center px-5 pt-5 lg:hidden">
              <Link to="/" className="flex items-center gap-2" aria-label="Sharely home">
                <LogoMark className="h-8 w-8 flex-none" />
                <span className="font-display text-lg font-extrabold tracking-[-0.4px] text-ink dark:text-night-text">
                  Sharely
                </span>
              </Link>
              <p className="mt-1.5 text-center font-display text-base font-extrabold text-ink dark:text-night-text">
                Share what you love.
              </p>
              <img
                src="/loginpng.png"
                alt="Friends sharing moments on Sharely"
                className="mt-1 w-full max-w-[150px] object-contain sm:max-w-[190px]"
              />
            </div>

            <div className="px-5 pb-6 pt-4 sm:px-8 lg:px-10 lg:py-7 xl:px-12">
              <div className="mx-auto w-full max-w-[440px]">{children}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Auth forms ke andar bar bar use hone wali classes.
export const authFormClass = "flex w-full flex-col";
export const authTitleClass =
  "font-display text-[30px] font-extrabold leading-tight tracking-[-0.8px] text-ink dark:text-night-text max-[520px]:text-[25px]";
export const authSubtitleClass = "mb-5 mt-1.5 text-[14.5px] leading-relaxed text-muted dark:text-night-muted";
export const authLabelClass = "mb-1.5 mt-3 text-[12.5px] font-bold text-[#374151] dark:text-night-text";
export const authInputBaseClass =
  "h-[48px] w-full rounded-[14px] border border-line bg-surface text-[15px] text-ink outline-none transition placeholder:text-[#9ca3af] focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 dark:border-night-line dark:bg-night-surface dark:text-night-text dark:placeholder:text-night-muted dark:focus:border-brand dark:focus:bg-night-card";
export const authInputClass = `${authInputBaseClass} px-4`;
export const authSubmitClass =
  "mt-5 flex h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-extrabold text-white shadow-[0_12px_28px_rgba(124,58,237,0.25)] transition hover:-translate-y-0.5 hover:bg-[#6D28D9] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0";

export default AuthLayout;
