import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";

const DESCRIPTION_PREVIEW_LIMIT = 180;

const DEFAULT_TERMS = [
  "Entry requires a valid digital booking pass generated after confirmation.",
  "Tickets are subject to real-time seat availability at the time of booking.",
  "Cancellations are permitted only before the scheduled event start time."
];

function EventDescription({ event }) {
  const [expanded, setExpanded] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const descriptionText =
    event?.description ||
    `${event?.name} hosted at ${event?.venue}. Book tickets securely in advance to reserve your seats.`;

  const isLongDescription = descriptionText.length > DESCRIPTION_PREVIEW_LIMIT;
  const visibleDescription =
    isLongDescription && !expanded
      ? `${descriptionText.slice(0, DESCRIPTION_PREVIEW_LIMIT).trimEnd()}...`
      : descriptionText;

  const highlights = Array.isArray(event?.highlights) ? event.highlights : [];
  const termsList =
    Array.isArray(event?.terms) && event.terms.length > 0
      ? event.terms
      : DEFAULT_TERMS;

  return (
    <section aria-label="About the event" className="mt-7 space-y-6">
      <div>
        <h2 className="text-[17px] font-bold text-[var(--text-primary)]">
          About The Event
        </h2>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          {visibleDescription}
        </p>

        {isLongDescription ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-2 text-[13px] font-medium text-[var(--primary)] hover:text-[var(--primary-hover)]"
          >
            {expanded ? "Read Less" : "Read More"}
          </button>
        ) : null}
      </div>

      {highlights.length > 0 ? (
        <div className="border-t border-[var(--border)] pt-5">
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Event Highlights
          </h3>
          <ul className="mt-3 space-y-2">
            {highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="border-t border-[var(--border)] pt-4">
        <button
          type="button"
          onClick={() => setShowTerms((prev) => !prev)}
          aria-expanded={showTerms}
          className="flex w-full items-center justify-between py-1 text-left text-base font-bold text-[var(--text-primary)]"
        >
          <span>Terms &amp; Conditions</span>
          {showTerms ? (
            <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
          )}
        </button>

        {showTerms ? (
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
            {termsList.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export default EventDescription;
