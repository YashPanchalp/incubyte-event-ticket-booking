import { useRef } from "react";
import SectionHeading from "../common/SectionHeading";
import EventCard from "./EventCard";

function EventCarousel({
  title,
  subtitle,
  events = [],
  onSelectEvent,
  onBookEvent,
  onSeeAll,
  emptyMessage = "No upcoming events available right now."
}) {
  const trackRef = useRef(null);

  const scrollTrack = (direction) => {
    if (!trackRef.current) return;
    const offset = direction === "left" ? -320 : 320;
    trackRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  return (
    <section className="py-6">
      <SectionHeading
        title={title}
        subtitle={subtitle}
        actionLabel={onSeeAll ? "See All" : undefined}
        onAction={onSeeAll}
        className="mb-4"
      />

      {events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center text-sm text-[var(--text-secondary)]">
          {emptyMessage}
        </div>
      ) : (
        <div className="relative">
          <button
            type="button"
            aria-label="Scroll events left"
            onClick={() => scrollTrack("left")}
            className="absolute top-1/2 -left-3 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--text-primary)] shadow-md transition hover:border-[var(--primary)] hover:text-[var(--primary)] md:flex"
          >
            &lsaquo;
          </button>

          <div
            ref={trackRef}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 scroll-smooth"
          >
            {events.map((event) => (
              <div
                key={event._id || event.eventCode}
                className="w-[270px] shrink-0 snap-start sm:w-[290px]"
              >
                <EventCard
                  event={event}
                  onSelect={onSelectEvent}
                  onBook={onBookEvent}
                  className="h-full"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            aria-label="Scroll events right"
            onClick={() => scrollTrack("right")}
            className="absolute top-1/2 -right-3 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--text-primary)] shadow-md transition hover:border-[var(--primary)] hover:text-[var(--primary)] md:flex"
          >
            &rsaquo;
          </button>
        </div>
      )}
    </section>
  );
}

export default EventCarousel;
