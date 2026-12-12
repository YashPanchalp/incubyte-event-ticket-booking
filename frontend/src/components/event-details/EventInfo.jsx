import { Star, ThumbsUp } from "lucide-react";
import { extractCityFromVenue, getCategoryLabel } from "../../utils/eventHelpers.js";

function EventInfo({
  event,
  onToggleInterest,
  togglingInterest = false,
  interestError = ""
}) {
  const city = extractCityFromVenue(event?.venue || "");
  const hasRating =
    event?.rating !== undefined &&
    event?.rating !== null &&
    !Number.isNaN(Number(event.rating));

  const hasInterestedCount =
    event?.interestedCount !== undefined && event?.interestedCount !== null;
  const interestedCount = Number(event?.interestedCount || 0);
  const isInterested = Boolean(event?.isInterested);
  const isSoldOut = event?.seatsAvailable === 0;

  return (
    <div className="mt-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-[4px] bg-[var(--premiere)] px-3 py-1 text-xs font-medium text-white">
            {getCategoryLabel(event?.category)}
          </span>

          {city ? (
            <span className="rounded-[4px] bg-[var(--premiere)] px-3 py-1 text-xs font-medium text-white">
              {city}
            </span>
          ) : null}

          {hasRating ? (
            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]">
              <Star
                className="h-3.5 w-3.5 fill-[var(--primary)] text-[var(--primary)]"
                aria-hidden="true"
              />
              <span>{Number(event.rating).toFixed(1)}/10</span>
            </span>
          ) : null}

          {isSoldOut ? (
            <span className="rounded-[4px] bg-[var(--primary)] px-2.5 py-1 text-xs font-semibold text-white">
              Sold Out
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          {hasInterestedCount ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
              <ThumbsUp
                className="h-4 w-4 fill-[var(--success)] text-[var(--success)]"
                aria-hidden="true"
              />
              <span>
                {interestedCount.toLocaleString("en-IN")}{" "}
                {interestedCount === 1 ? "is interested" : "are interested"}
              </span>
            </span>
          ) : null}

          <button
            type="button"
            disabled={togglingInterest}
            onClick={onToggleInterest}
            aria-pressed={isInterested}
            className={`rounded-[4px] border px-3.5 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-60 ${
              isInterested
                ? "border-[var(--primary)] bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
                : "border-[var(--primary)]/70 bg-[var(--surface)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white"
            }`}
          >
            {togglingInterest
              ? "Updating..."
              : isInterested
                ? "Interested ✓"
                : "I'm Interested"}
          </button>
        </div>
      </div>

      {interestError ? (
        <p role="alert" className="text-right text-xs text-[var(--primary-hover)]">
          {interestError}
        </p>
      ) : null}
    </div>
  );
}

export default EventInfo;
