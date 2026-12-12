import { useState } from "react";
import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";
import {
  CATEGORY_POSTER_PALETTES,
  extractCityFromVenue,
  formatEventPrice,
  formatShortEventDate,
  getCategoryLabel,
  getEventTopicMedia
} from "../../utils/eventHelpers.js";

function FeaturedEventCard({ event }) {
  const [imageError, setImageError] = useState(false);

  const eventId = event?._id || event?.id || event?.eventCode;
  const posterUrl =
    event?.posterUrl || event?.bannerUrl || event?.imageUrl || getEventTopicMedia(event);
  const hasPosterImage = Boolean(posterUrl) && !imageError;

  const palette = CATEGORY_POSTER_PALETTES[event?.category] || {
    bg: "#1E2438",
    accent: "#E84D68",
    tag: "FEATURED"
  };

  const cityLabel = extractCityFromVenue(event?.venue || "");

  return (
    <Link
      to={`/events/${eventId}`}
      state={{ event }}
      className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:rounded-lg"
    >
      <article className="flex h-full flex-col">
        <div
          className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-white/10 shadow-sm transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-lg"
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
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-white/70">
                <span>{getCategoryLabel(event.category)}</span>
                <span>{formatShortEventDate(event.dateTime)}</span>
              </div>

              <div className="my-auto py-3">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-white/10 text-white">
                  <Ticket className="h-4 w-4" aria-hidden="true" />
                </div>
                <p className="line-clamp-3 text-base font-bold leading-snug text-white">
                  {event.name}
                </p>
                <p className="mt-1.5 truncate text-xs text-white/75">
                  {cityLabel}
                </p>
              </div>

              <div className="pb-6 text-[10px] font-medium uppercase tracking-widest text-white/55">
                {event.eventCode}
              </div>
            </div>
          )}

          {/* Premiere-style bottom label strip */}
          <div className="absolute bottom-0 left-0 inline-flex items-center bg-[var(--primary)] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
            FEATURED
          </div>
        </div>

        <div className="pt-3">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-white transition group-hover:text-[var(--primary)]">
            {event.name}
          </h3>
          <p className="mt-1 truncate text-xs text-[#D1D5DB]">
            {cityLabel} &bull; {formatShortEventDate(event.dateTime)}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-white/90">
            {formatEventPrice(event.ticketPrice)}
            {event.ticketPrice > 0 ? " onwards" : ""}
          </p>
        </div>
      </article>
    </Link>
  );
}

export default FeaturedEventCard;
