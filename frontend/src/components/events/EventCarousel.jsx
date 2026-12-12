import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import EventCard from "./EventCard.jsx";

function EventCarousel({ events = [], variant = "light" }) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [events.length, updateScrollButtons]);

  const scrollTrack = (direction) => {
    const el = trackRef.current;
    if (!el) return;

    const scrollAmount = Math.max(el.clientWidth * 0.85, 280);
    el.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth"
    });
  };

  return (
    <div className="relative">
      {canScrollLeft ? (
        <button
          type="button"
          onClick={() => scrollTrack("left")}
          aria-label="Scroll events left"
          className="absolute top-[36%] -left-3 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow-md transition hover:bg-black/75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] md:flex"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}

      <div
        ref={trackRef}
        onScroll={updateScrollButtons}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1 sm:gap-5 lg:gap-6"
      >
        {events.map((event) => (
          <div
            key={event._id || event.id || event.eventCode}
            className="w-[56%] shrink-0 snap-start sm:w-[calc((100%-40px)/3)] md:w-[calc((100%-60px)/4)] lg:w-[calc((100%-96px)/5)]"
          >
            <EventCard event={event} variant={variant} />
          </div>
        ))}
      </div>

      {canScrollRight ? (
        <button
          type="button"
          onClick={() => scrollTrack("right")}
          aria-label="Scroll events right"
          className="absolute top-[36%] -right-3 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow-md transition hover:bg-black/75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] md:flex"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export default EventCarousel;
