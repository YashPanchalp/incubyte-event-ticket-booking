const SPINNER_SIZES = {
  sm: "h-5 w-5 border-2",
  md: "h-8 w-8 border-[3px]",
  lg: "h-11 w-11 border-4"
};

function Loader({
  label = "Loading...",
  size = "md",
  fullPage = false,
  className = ""
}) {
  const spinnerSize = SPINNER_SIZES[size] || SPINNER_SIZES.md;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-center ${
        fullPage ? "min-h-[60vh] w-full" : "py-8"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`animate-spin rounded-full border-[var(--border)] border-t-[var(--primary)] ${spinnerSize}`}
      />
      {label ? (
        <span className="text-sm font-medium text-[var(--text-secondary)]">
          {label}
        </span>
      ) : null}
    </div>
  );
}

export default Loader;
