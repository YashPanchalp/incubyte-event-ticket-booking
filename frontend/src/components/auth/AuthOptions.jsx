import { Mail } from "lucide-react";
import GoogleLoginButton from "./GoogleLoginButton.jsx";
import MobileLoginForm from "./MobileLoginForm.jsx";

function AuthOptions({
  providers,
  providerMessage,
  onSelectGoogle,
  onSelectEmail,
  onSelectApple,
  onOtpSent
}) {
  return (
    <div>
      {providerMessage ? (
        <div
          role="status"
          className="mb-4 rounded-[4px] border border-[var(--border)] bg-[var(--navigation)] px-3 py-2 text-center text-xs font-medium text-[var(--text-primary)]"
        >
          {providerMessage}
        </div>
      ) : null}

      <div className="space-y-4">
        <GoogleLoginButton
          onClick={onSelectGoogle}
          disabled={providers?.loading}
        />

        <button
          type="button"
          onClick={onSelectEmail}
          className="relative flex h-11 w-full items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--text-secondary)]/70 hover:bg-[var(--navigation)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <Mail
            aria-hidden="true"
            strokeWidth={1.5}
            className="absolute left-5 h-[18px] w-[18px] text-[var(--text-secondary)]"
          />
          <span>Continue with Email</span>
        </button>

        <button
          type="button"
          onClick={onSelectApple}
          disabled={providers?.loading}
          className="relative flex h-11 w-full items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--text-secondary)]/70 hover:bg-[var(--navigation)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="absolute left-5 h-[18px] w-[18px] text-black"
          >
            <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z" />
          </svg>
          <span>Continue with Apple</span>
        </button>
      </div>

      <div className="my-5 flex items-center justify-center">
        <span className="text-[13px] font-normal uppercase tracking-wide text-[var(--text-secondary)]">
          OR
        </span>
      </div>

      <MobileLoginForm onOtpSent={onOtpSent} />

      <p className="mt-14 text-center text-[11px] leading-relaxed text-[var(--text-secondary)] sm:mt-16">
        By continuing, you agree to our
        <br />
        <span className="underline">Terms &amp; Conditions</span> and{" "}
        <span className="underline">Privacy Policy</span>
      </p>
    </div>
  );
}

export default AuthOptions;
