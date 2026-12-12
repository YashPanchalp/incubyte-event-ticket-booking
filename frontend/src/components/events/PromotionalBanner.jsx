import Button from "../common/Button";

function PromotionalBanner({
  eyebrow = "Live Experiences",
  title = "Book Concerts, Conferences, Sports & Theatre Passes",
  description = "Discover upcoming events near you, check real-time seat availability, and reserve tickets in seconds.",
  ctaLabel = "Browse Upcoming Events",
  onCtaClick,
  badge = "Instant Confirmation",
  highlights = ["Live Seat Availability", "Instant Pass Booking", "Easy Cancellations"]
}) {
  return (
    <section className="overflow-hidden rounded-2xl bg-[var(--premiere)] text-white shadow-md">
      <div className="grid items-center gap-6 px-6 py-8 sm:px-10 sm:py-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[var(--primary)] px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
              {eyebrow}
            </span>
            {badge ? (
              <span className="rounded-full border border-white/25 px-3 py-0.5 text-xs font-medium text-white/90">
                {badge}
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
            {description}
          </p>

          {onCtaClick ? (
            <div className="mt-6">
              <Button variant="primary" size="md" onClick={onCtaClick}>
                {ctaLabel}
              </Button>
            </div>
          ) : null}
        </div>

        <ul className="space-y-2.5 rounded-xl bg-white/10 p-5 backdrop-blur-xs">
          {highlights.map((item) => (
            <li key={item} className="flex items-center gap-2.5 text-sm font-medium">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--success)] text-xs font-bold text-white">
                ✓
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default PromotionalBanner;
