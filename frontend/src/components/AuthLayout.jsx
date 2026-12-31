import { Link } from "react-router-dom";

// Login, Signup, Forgot Password aur Reset Password charon ka same split layout.
// Bari screen par: left branding + right form. Choti screen par upar-neeche stack.
function AuthLayout({ description, children }) {
  return (
    <div className="flex min-h-screen max-lg:flex-col">
      {/* Left: branding */}
      <div className="flex flex-1 flex-col items-center justify-center border-r border-line bg-white px-16 py-12 text-center dark:border-night-line dark:bg-night max-lg:flex-none max-lg:border-b max-lg:border-r-0 max-lg:px-6 max-lg:py-8 max-[520px]:px-[18px] max-[520px]:py-[22px]">
        <Link
          to="/"
          className="mb-9 flex cursor-pointer items-center justify-center gap-2.5 max-lg:mb-[18px]"
          aria-label="Sharely home"
        >
          <div className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-[11px] bg-gradient-to-br from-brand to-coral font-display text-[21px] font-extrabold text-white max-[520px]:h-[34px] max-[520px]:w-[34px] max-[520px]:text-[19px]">
            S
          </div>
          <span className="font-display text-2xl font-extrabold tracking-[-0.5px] text-ink dark:text-night-text">
            Sharely
          </span>
        </Link>

        <div className="mx-auto w-full max-w-[560px] text-center">
          <h1 className="mb-3.5 text-[44px] font-bold leading-[1.12] text-ink dark:text-night-text max-lg:text-[32px] max-[520px]:text-[26px]">
            Share your moments
          </h1>
          <p className="mx-auto max-w-[480px] text-base leading-relaxed text-muted dark:text-night-muted max-lg:text-[15px] max-[520px]:text-sm">
            {description}
          </p>

          {/* Preview photo sirf bar i screen par dikhti hai */}
          <div className="mx-auto mt-[30px] max-w-[520px] rounded-3xl border border-line bg-white p-[10px] shadow-[0_16px_44px_rgba(17,24,39,0.10)] dark:border-night-line dark:bg-night-card max-lg:hidden">
            <img
              src="/images/image_3.jpg"
              alt="Kyoto evening lanterns"
              className="block h-[270px] w-full rounded-2xl object-cover"
            />
          </div>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex flex-1 items-center justify-center p-12 max-lg:items-start max-lg:px-6 max-lg:pb-12 max-lg:pt-9 max-[520px]:px-[18px] max-[520px]:pb-10 max-[520px]:pt-7">
        {children}
      </div>
    </div>
  );
}

// Auth forms ke andar bar bar use hone wali classes.
export const authFormClass = "flex w-full max-w-[440px] flex-col";
export const authTitleClass = "mb-2 text-[32px] font-bold max-[520px]:text-[26px]";
export const authSubtitleClass = "mb-7 text-muted dark:text-night-muted";
export const authLabelClass = "mb-[7px] mt-3.5 text-[13px] font-bold";
export const authInputClass =
  "h-12 rounded-[14px] border border-line bg-surface px-4 outline-none focus:border-brand focus:bg-white dark:border-night-line dark:bg-night-surface dark:text-night-text dark:focus:border-brand dark:focus:bg-night-card";

export default AuthLayout;
