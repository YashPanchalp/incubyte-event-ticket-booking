import { useState } from "react";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import {
  CATEGORY_POSTER_PALETTES,
  extractCityFromVenue,
  formatShortEventDate,
  getCategoryLabel,
  getEventTopicMedia
} from "../../utils/eventHelpers.js";

function EventBanner({ event }) {
  const [imageError, setImageError] = useState(false);

  const imageUrl =
    event?.bannerUrl || event?.posterUrl || event?.imageUrl || getEventTopicMedia(event);
  const hasImage = Boolean(imageUrl) && !imageError;

  const palette = CATEGORY_POSTER_PALETTES[event?.category] || {
    bg: "#2C314A",
    accent: "#E84D68",
    tag: "LIVE EVENT"
  };

  const cityLabel = extractCityFromVenue(event?.venue || "");

  return (
    <div
      className="relative aspect-[16/9] max-h-[380px] w-full overflow-hidden rounded-lg"
      style={{ backgroundColor: palette.bg }}
    >
      {hasImage ? (
        <img
          src={imageUrl}
          alt={event.name}
          decoding="async"
          onError={() => setImageError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full flex-col justify-between p-6 text-white sm:p-10">
          <div className="flex items-center justify-between gap-3">
            <span
              className="rounded-sm px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: palette.accent }}
            >
              {getCategoryLabel(event?.category)}
            </span>
            {event?.eventCode ? (
              <span className="rounded bg-white/10 px-2.5 py-1 font-mono text-xs text-white/90">
                {event.eventCode}
              </span>
            ) : null}
          </div>

          <div className="my-auto max-w-2xl py-4">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-white/10 text-white">
              <Ticket className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="line-clamp-2 text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {event?.name}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-white/85 sm:text-sm">
              {event?.dateTime ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  <span>{formatShortEventDate(event.dateTime)}</span>
                </span>
              ) : null}
              {cityLabel ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>{cityLabel}</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="text-[11px] font-medium uppercase tracking-widest text-white/60">
            StagePass Live Experience
          </div>
        </div>
      )}
    </div>
  );
}

export default EventBanner;
