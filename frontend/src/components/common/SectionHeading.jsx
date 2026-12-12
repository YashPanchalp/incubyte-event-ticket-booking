function SectionHeading({
  title,
  subtitle,
  actionLabel,
  onAction,
  actionHref,
  rightContent,
  className = ""
}) {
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
      ) : actionLabel && actionHref ? (
        <a
          href={actionHref}
          className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] transition hover:text-[var(--primary-hover)]"
        >
          <span>{actionLabel}</span>
          <span aria-hidden="true">&rsaquo;</span>
        </a>
      ) : actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] transition hover:text-[var(--primary-hover)]"
        >
          <span>{actionLabel}</span>
          <span aria-hidden="true">&rsaquo;</span>
        </button>
      ) : null}
    </div>
  );
}

export default SectionHeading;
