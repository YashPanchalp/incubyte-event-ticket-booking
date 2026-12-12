import { ExternalLink, MapPin } from "lucide-react";
import { extractCityFromVenue } from "../../utils/eventHelpers.js";

function VenueInformation({ event }) {
  if (!event?.venue) {
    return null;
  }

  const city = extractCityFromVenue(event.venue);
  const addressLine = event.address && event.address !== event.venue
    ? event.address
    : null;
  const mapQuery = encodeURIComponent(event.address || event.venue);
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  return (
    <section
      aria-label="Venue information"
      className="mt-6 border-t border-[var(--border)] pt-5"
    >
      <h2 className="text-base font-bold text-[var(--text-primary)]">
        Venue Information
      </h2>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex items-start gap-3">
          <MapPin
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {event.venue}
            </p>
            {addressLine ? (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {addressLine}
              </p>
            ) : null}
            {city ? (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                City: {city}
              </p>
            ) : null}
          </div>
        </div>

        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
        >
          <span>View on Map</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

export default VenueInformation;
