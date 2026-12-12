import { useEffect } from "react";
import { X } from "lucide-react";

function Modal({
  isOpen,
  onClose,
  title,
  leftAction,
  maxWidthClass = "max-w-[428px]",
  children
}) {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/55 transition-opacity"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || "Dialog"}
        className={`relative z-10 w-full ${maxWidthClass} rounded-lg bg-[var(--surface)] px-7 pt-6 pb-6 shadow-md sm:px-11 sm:pt-7 sm:pb-7`}
      >
        <div className="relative mb-7 flex min-h-[28px] items-center justify-center">
          {leftAction ? (
            <div className="absolute -left-2 sm:-left-5">{leftAction}</div>
          ) : null}

          {title ? (
            <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
              {title}
            </h2>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute -right-2 rounded p-1 text-[var(--text-secondary)] transition hover:bg-[var(--background)] hover:text-[var(--text-primary)] sm:-right-5"
          >
            <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

export default Modal;
