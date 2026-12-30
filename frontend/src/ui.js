// Baar baar use hone wali Tailwind class strings aik jagah.
// Is se components saaf rehte hain aur rang/design badalna asaan hota hai.

export const cardClass =
  "rounded-3xl border border-line bg-white shadow-card dark:border-night-line dark:bg-night-card";

// Normal input (auth, create, edit, admin forms)
export const fieldClass =
  "rounded-[14px] border border-line bg-surface px-4 outline-none focus:border-brand focus:bg-white dark:border-night-line dark:bg-night-surface dark:text-night-text dark:focus:border-brand dark:focus:bg-night-card";

// Gol search input
export const searchClass =
  "h-12 w-full rounded-full border border-line bg-surface px-5 outline-none focus:border-brand focus:bg-white dark:border-night-line dark:bg-night-surface dark:text-night-text dark:focus:border-brand dark:focus:bg-night-card";

export const btnGradient =
  "flex h-12 items-center justify-center rounded-full bg-gradient-to-r from-brand to-coral text-base font-bold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60";

export const btnPillLight =
  "inline-flex items-center justify-center rounded-full bg-lavender px-5 py-2 text-[13.5px] font-extrabold text-ink transition hover:bg-[#e9e2ff] dark:bg-night-lavender dark:text-night-text";

export const btnPillGradient =
  "inline-flex items-center justify-center rounded-full bg-gradient-to-r from-brand to-coral px-5 py-2 text-[13.5px] font-extrabold text-white transition hover:opacity-95";

export const btnChip =
  "rounded-full bg-lavender px-4 py-2 text-[13.5px] font-bold text-[#374151] transition hover:bg-[#e9e2ff] dark:bg-night-lavender dark:text-night-text";

export const chipActive = "bg-brand text-white hover:bg-brand";

export const errorBox =
  "rounded-[14px] bg-[#ffe9ec] px-4 py-3 text-sm text-[#c81e3a]";

export const successBox =
  "my-3 rounded-[14px] bg-[#e7f8f1] px-4 py-3 text-sm text-[#067647]";

export const pageColumn =
  "mx-auto w-full max-w-[900px] flex-1 p-8 max-lg:p-6 max-md:p-4 max-[520px]:p-3";
