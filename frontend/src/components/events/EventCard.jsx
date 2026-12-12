import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Star, Ticket } from "lucide-react";
import {
  CATEGORY_POSTER_PALETTES,
  extractCityFromVenue,
  formatEventPrice,
  formatShortEventDate,
  getCategoryLabel,
  getEventTopicMedia,
  isPromotedEvent
} from "../../utils/eventHelpers.js";

function EventCard({ event, variant = "light", className = "" }) {
  const [imageError, setImageError] = useState(false);

  const eventId = event?._id || event?.id || event?.eventCode;
  const posterUrl =
    event?.posterUrl || event?.bannerUrl || event?.imageUrl || getEventTopicMedia(event);
  const hasPosterImage = Boolean(posterUrl) && !imageError;

  const isDark = variant === "dark";
  const isSoldOut = event?.seatsAvailable === 0;
  const promoted = isPromotedEvent(event);

  const palette = CATEGORY_POSTER_PALETTES[event?.category] || {
    bg: "#2C314A",
    accent: "#E84D68",
    tag: "LIVE EVENT"
  };

  const hasRating =
    event?.rating !== undefined &&
    event?.rating !== null &&
    !Number.isNaN(Number(event.rating));

  const cityLabel = extractCityFromVenue(event?.venue || "");

  return (
    <Link
      to={`/events/${eventId}`}
      state={{ event }}
      className={`group block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:rounded-lg ${className}`}
    >
      <article className="flex h-full flex-col">
        {/* Poster Container */}
        <div
          className="relative aspect-[2/3] w-full overflow-hidden rounded-lg shadow-xs transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-md"
          style={{ backgroundColor: palette.bg }}
        >
          {hasPosterImage ? (
            <img
              src={posterUrl}
              alt={event.name}
              loading="lazy"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full flex-col justify-between p-4 text-white">
              <div className="flex items-start justify-between gap-2">
                <span
                  className="rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: palette.accent }}
                >
                  {palette.tag}
                </span>
              </div>

              <div className="my-auto py-3">
                <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-md bg-white/10 text-white">
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                </div>
                <p className="line-clamp-3 text-base font-bold leading-snug tracking-tight text-white">
                  {event.name}
                </p>
                <p className="mt-1.5 truncate text-[11px] font-medium text-white/75">
                  {cityLabel}
                </p>
              </div>

              <div className="pb-6 text-[10px] font-medium uppercase tracking-widest text-white/60">
                {event.eventCode}
              </div>
            </div>
          )}

          {/* Top-right Promoted or Featured badge */}
          {promoted ? (
            <span className="absolute top-2 right-2 rounded-sm bg-[var(--primary)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
              Promoted
            </span>
          ) : null}

          {/* Bottom dark metadata strip */}
          <div className="absolute right-0 bottom-0 left-0 flex items-center justify-between gap-2 bg-[#111318]/90 px-2.5 py-1.5 text-xs font-medium text-white">
            <span className="inline-flex items-center gap-1.5 truncate">
              <CalendarDays
                className="h-3.5 w-3.5 shrink-0 text-white/80"
                aria-hidden="true"
              />
              <span className="truncate">
                {formatShortEventDate(event.dateTime)}
              </span>
            </span>

            {hasRating ? (
              <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                <Star
                  className="h-3.5 w-3.5 fill-[var(--primary)] text-[var(--primary)]"
                  aria-hidden="true"
                />
                <span>{Number(event.rating).toFixed(1)}/10</span>
              </span>
            ) : isSoldOut ? (
              <span className="shrink-0 rounded-sm bg-[var(--primary)] px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                Sold Out
              </span>
            ) : null}
          </div>
        </div>

        {/* Metadata below poster */}
        <div className="pt-2.5">
          <h3
            className={`line-clamp-2 text-[15px] font-semibold leading-snug transition group-hover:text-[var(--primary)] ${
              isDark ? "text-white" : "text-[var(--text-primary)]"
            }`}
          >
            {event.name}
          </h3>

          <p
            className={`mt-1 truncate text-xs ${
              isDark ? "text-white/75" : "text-[var(--text-secondary)]"
            }`}
          >
            {event.venue}
          </p>

          <div
            className={`mt-1 flex items-center justify-between gap-2 text-xs ${
              isDark ? "text-white/80" : "text-[var(--text-secondary)]"
            }`}
          >
            <span className="truncate">{getCategoryLabel(event.category)}</span>
            <span
              className={`shrink-0 font-semibold ${
                isDark ? "text-white" : "text-[var(--text-primary)]"
              }`}
            >
              {formatEventPrice(event.ticketPrice)}
              {event.ticketPrice > 0 ? " onwards" : ""}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}

export default EventCard;
