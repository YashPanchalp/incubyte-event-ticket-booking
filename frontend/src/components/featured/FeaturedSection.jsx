import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { Link } from "react-router-dom";
import EventSkeleton from "../events/EventSkeleton.jsx";
import FeaturedEventCard from "./FeaturedEventCard.jsx";

const SKELETON_COUNT = 5;

function FeaturedSection({
  title = "Featured Experiences",
  subtitle = "Handpicked concerts, stage plays & upcoming shows",
  eyebrow = "FEATURED",
  caption = "Spotlight live experiences every week",
  seeAllTo = "/search",
  events = [],
  loading = false,
  emptyMessage = "Featured experiences will appear once upcoming events are loaded."
}) {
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
  }, [events.length, loading, updateScrollButtons]);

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
    <section
      aria-label={title}
      className="my-5 bg-[var(--premiere)] py-7 text-white sm:py-9"
    >
      <div className="app-container">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-sm">
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          </span>
          <div>
            <p className="text-base font-extrabold uppercase tracking-[0.22em] text-white sm:text-lg">
              {eyebrow}
            </p>
            <p className="text-xs text-[#D1D5DB]">{caption}</p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white sm:text-[22px]">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-[#D1D5DB]">
                {subtitle}
              </p>
            ) : null}
          </div>

          {seeAllTo ? (
            <Link
              to={seeAllTo}
              className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--primary)] transition hover:text-[var(--primary-hover)] sm:text-sm"
            >
              <span>See All</span>
              <span aria-hidden="true">&rsaquo;</span>
            </Link>
          ) : null}
        </div>

        {loading ? (
          <div className="no-scrollbar flex gap-4 overflow-hidden sm:gap-5 lg:gap-6">
            {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
              <div
                key={index}
                className="w-[56%] shrink-0 sm:w-[calc((100%-40px)/3)] md:w-[calc((100%-60px)/4)] lg:w-[calc((100%-96px)/5)]"
              >
                <EventSkeleton dark />
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-lg border border-white/20 bg-white/5 px-6 py-9 text-center text-sm text-[#D1D5DB]">
            {emptyMessage}
          </div>
        ) : (
          <div className="relative">
            {canScrollLeft ? (
              <button
                type="button"
                onClick={() => scrollTrack("left")}
                aria-label="Scroll featured events left"
                className="absolute top-[36%] -left-3 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white shadow-md transition hover:bg-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] md:flex"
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
                  <FeaturedEventCard event={event} />
                </div>
              ))}
            </div>

            {canScrollRight ? (
              <button
                type="button"
                onClick={() => scrollTrack("right")}
                aria-label="Scroll featured events right"
                className="absolute top-[36%] -right-3 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white shadow-md transition hover:bg-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] md:flex"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

export default FeaturedSection;
