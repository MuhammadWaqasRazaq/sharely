import { useState } from "react";
import { authInputBaseClass, authLabelClass } from "./AuthLayout";

// Input ke andar dikhne wale chhote icons.
const fieldIcons = {
  mail: "M4 6h16v12H4z M4 7l8 6 8-6",
  lock: "M7 11V8a5 5 0 0 1 10 0v3 M5 11h14v9H5z M12 15v2",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 20a8 8 0 0 1 16 0",
};

// Label, icon aur (password ho to) show/hide button wala input.
// Login, Signup, Forgot aur Reset sab isi ek component ko use karte hain.
function AuthField({
  label,
  icon,
  type = "text",
  prefix,
  value,
  onChange,
  placeholder,
  autoComplete,
  hint,
  minLength,
  maxLength,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && showPassword ? "text" : type;

  return (
    <div className="flex flex-col">
      <label className={authLabelClass}>{label}</label>
      <div className="relative">
        {icon && (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-4 top-1/2 h-[19px] w-[19px] -translate-y-1/2 text-[#9ca3af] dark:text-night-muted"
          >
            <path d={fieldIcons[icon]} />
          </svg>
        )}
        {prefix && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-bold text-brand dark:text-[#b79bff]">
            {prefix}
          </span>
        )}
        <input
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          required
          className={`${authInputBaseClass} ${prefix ? "pl-9" : icon ? "pl-11" : "pl-4"} ${isPassword ? "pr-12" : "pr-4"}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#9ca3af] transition hover:bg-lavender hover:text-brand dark:text-night-muted dark:hover:bg-night-lavender dark:hover:text-night-text"
          >
            {showPassword ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[19px] w-[19px]">
                <path d="M3 3l18 18M10.6 6.1A10.6 10.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-2.4 3.3M6.3 7.8A16 16 0 0 0 2.5 12s3.5 6 9.5 6c1.5 0 2.8-.3 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[19px] w-[19px]">
                <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        )}
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted dark:text-night-muted">{hint}</p>}
    </div>
  );
}

export default AuthField;
