function GoogleLoginButton({ onClick, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="relative flex h-11 w-full items-center justify-center rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition hover:border-[var(--text-secondary)]/70 hover:bg-[var(--navigation)]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="absolute left-5 h-[18px] w-[18px]"
      >
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.05 21.18 7.21 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.03 14.04c-.25-.74-.39-1.53-.39-2.34s.14-1.6.39-2.34V6.22H1.03A11.96 11.96 0 0 0 0 11.7c0 1.94.46 3.77 1.03 5.48l4-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.63c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.09 15.3 0 12 0 7.21 0 3.05 2.82 1.03 6.22l4 3.14c.98-2.94 3.73-4.73 6.97-4.73Z"
        />
      </svg>
      <span>Continue with Google</span>
    </button>
  );
}

export default GoogleLoginButton;
