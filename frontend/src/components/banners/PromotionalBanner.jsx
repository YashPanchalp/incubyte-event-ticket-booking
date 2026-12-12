import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Ticket } from "lucide-react";

function PromotionalBanner({ slide }) {
  const [imageFailed, setImageFailed] = useState(false);

  const {
    badge,
    title,
    subtitle,
    ctaLabel = "Explore Events",
    dateLabel,
    locationLabel,
    to = "/search",
    bgColor = "#2C314A",
    accentColor = "#E84D68",
    imageUrl
  } = slide;

  const hasValidImage = Boolean(imageUrl) && !imageFailed;

  return (
    <Link
      to={to}
      className="group relative block w-full overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
      style={{ backgroundColor: bgColor }}
    >
      {hasValidImage ? (
        <div className="relative min-h-[200px] w-full sm:min-h-[250px] lg:min-h-[300px]">
          <img
            src={imageUrl}
            alt={title}
            decoding="async"
            onError={() => setImageFailed(true)}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111318]/90 via-[#111318]/65 to-[#111318]/20" />
          <div className="relative z-10 flex min-h-[200px] items-center px-6 py-7 text-white sm:min-h-[250px] sm:px-10 lg:min-h-[300px] lg:px-14">
            <div className="max-w-2xl">
              {badge ? (
                <span
                  className="inline-block rounded-sm px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {badge}
                </span>
              ) : null}

              <h2 className="mt-2.5 text-xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                {title}
              </h2>

              {subtitle ? (
                <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/90 sm:text-sm lg:text-base">
                  {subtitle}
                </p>
              ) : null}

              <div className="mt-3.5 flex flex-wrap items-center gap-4 text-xs text-white/85 sm:text-sm">
                {dateLabel ? (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{dateLabel}</span>
                  </span>
                ) : null}
                {locationLabel ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{locationLabel}</span>
                  </span>
                ) : null}
              </div>

              <div className="mt-4 inline-flex items-center gap-2 rounded-[4px] bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white transition group-hover:bg-[var(--primary-hover)] sm:text-sm">
                <span>{ctaLabel}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative flex min-h-[190px] items-center justify-between gap-6 px-6 py-7 text-white sm:min-h-[250px] sm:px-10 lg:min-h-[300px] lg:px-14">
          <div className="max-w-2xl">
            {badge ? (
              <span
                className="inline-block rounded-sm px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: accentColor }}
              >
                {badge}
              </span>
            ) : null}

            <h2 className="mt-3 text-xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
              {title}
            </h2>

            {subtitle ? (
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/85 sm:text-sm lg:text-base">
                {subtitle}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-white/80 sm:text-sm">
              {dateLabel ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{dateLabel}</span>
                </span>
              ) : null}
              {locationLabel ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{locationLabel}</span>
                </span>
              ) : null}
            </div>

            <div className="mt-5 inline-flex items-center gap-2 rounded-[4px] bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white transition group-hover:bg-[var(--primary-hover)] sm:text-sm">
              <span>{ctaLabel}</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hidden shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 p-6 md:flex lg:p-8"
          >
            <div className="flex flex-col items-center gap-2 text-center">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: accentColor }}
              >
                <Ticket className="h-7 w-7" />
              </div>
              <span className="text-xs font-semibold uppercase tracking-widest text-white/90">
                StagePass Live
              </span>
            </div>
          </div>
        </div>
      )}
    </Link>
  );
}

export default PromotionalBanner;
