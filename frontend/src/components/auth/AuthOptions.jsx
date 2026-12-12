import EmailLoginForm from "./EmailLoginForm.jsx";
import GoogleLoginButton from "./GoogleLoginButton.jsx";

function AuthOptions({
  providers,
  providerMessage,
  onSelectGoogle,
  onSuccess
}) {
  return (
    <div>
      {providerMessage ? (
        <div
          role="alert"
          className="mb-4 rounded-[4px] border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-2 text-center text-xs font-medium text-[var(--primary-hover)]"
        >
          {providerMessage}
        </div>
      ) : null}

      <GoogleLoginButton
        onClick={onSelectGoogle}
        disabled={providers?.loading}
      />

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[var(--border)]" />
        <span className="text-[12px] font-medium uppercase tracking-wide text-[var(--text-secondary)]">
          OR
        </span>
        <span className="h-px flex-1 bg-[var(--border)]" />
      </div>

      <EmailLoginForm onSuccess={onSuccess} />

      <p className="mt-6 text-center text-[11px] leading-relaxed text-[var(--text-secondary)]">
        By continuing, you agree to our
        <br />
        <span className="underline">Terms &amp; Conditions</span> and{" "}
        <span className="underline">Privacy Policy</span>
      </p>
    </div>
  );
}

export default AuthOptions;
