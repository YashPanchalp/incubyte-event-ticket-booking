import { Loader2 } from "lucide-react";

const SPINNER_SIZES = {
  sm: "h-5 w-5",
  md: "h-8 w-8",
  lg: "h-11 w-11"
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
      <Loader2
        aria-hidden="true"
        className={`animate-spin text-[var(--primary)] ${spinnerSize}`}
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
