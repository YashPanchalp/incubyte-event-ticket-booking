import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

function SectionHeading({
  title,
  subtitle,
  actionLabel,
  onAction,
  actionHref,
  actionTo,
  rightContent,
  className = ""
}) {
  const actionClasses =
    "inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] transition hover:text-[var(--primary-hover)]";

  return (
    <div
      className={`flex flex-wrap items-end justify-between gap-3 ${className}`}
    >
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
        ) : null}
      </div>

      {rightContent ? (
        <div>{rightContent}</div>
      ) : actionLabel && actionTo ? (
        <Link to={actionTo} className={actionClasses}>
          <span>{actionLabel}</span>
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      ) : actionLabel && actionHref ? (
        <a href={actionHref} className={actionClasses}>
          <span>{actionLabel}</span>
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </a>
      ) : actionLabel && onAction ? (
        <button type="button" onClick={onAction} className={actionClasses}>
          <span>{actionLabel}</span>
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

export default SectionHeading;
