import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PromotionalBanner from "./PromotionalBanner.jsx";

const DEFAULT_BANNERS = [
  {
    id: "live-concerts",
    badge: "Live Music Tour",
    title: "AR Rahman & Top Live Music Nights",
    subtitle:
      "Reserve stadium and auditorium seats in seconds with instant digital passes across Vadodara, Ahmedabad, and Mumbai.",
    ctaLabel: "Book Music Concerts",
    dateLabel: "Upcoming Weekends",
    locationLabel: "Multi-City Venues",
    to: "/category/music",
    bgColor: "#2C314A",
    accentColor: "#E84D68",
    imageUrl: "/assets/events/concert-live.jpg"
  },
  {
    id: "stadium-sports",
    badge: "Season Highlight",
    title: "T20 Clashes, Marathons & Arena Finals",
    subtitle:
      "Feel the stadium energy live. Compare ticket tiers and grab remaining seats before matches sell out.",
    ctaLabel: "Explore Sports Events",
    dateLabel: "This Month",
    locationLabel: "Ahmedabad • Vadodara • Mumbai",
    to: "/category/outdoor",
    bgColor: "#1E3246",
    accentColor: "#159447",
    imageUrl: "/assets/events/sports-stadium.jpg"
  },
  {
    id: "tech-theatre",
    badge: "Conferences & Stage",
    title: "Tech Summits, Workshops & Grand Theatre",
    subtitle:
      "Discover builder conferences, contemporary plays, and comedy specials curated for your weekend.",
    ctaLabel: "Discover Workshops & Summits",
    dateLabel: "Open Registrations",
    locationLabel: "Auditoriums & Convention Halls",
    to: "/category/workshops",
    bgColor: "#3A253B",
    accentColor: "#E84D68",
    imageUrl: "/assets/events/conference-tech.jpg"
  }
];

function BannerCarousel({ slides = DEFAULT_BANNERS, autoRotateMs = 5000 }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slideCount = slides.length;

  useEffect(() => {
    if (slideCount <= 1 || isPaused) {
      return undefined;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReducedMotion) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, autoRotateMs);

    return () => window.clearInterval(timer);
  }, [slideCount, isPaused, autoRotateMs]);

  if (slideCount === 0) {
    return null;
  }

  const goToPrevious = () => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const goToNext = () => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  };

  return (
    <section
      aria-label="Featured promotional banners"
      className="bg-[var(--background)] pt-3 pb-2 sm:pt-4"
    >
      <div
        className="app-container"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
      >
        <div className="relative overflow-hidden rounded-lg">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {slides.map((slide) => (
              <div key={slide.id} className="w-full shrink-0">
                <PromotionalBanner slide={slide} />
              </div>
            ))}
          </div>

          {slideCount > 1 ? (
            <>
              <button
                type="button"
                onClick={goToPrevious}
                aria-label="Previous promotional banner"
                className="absolute top-1/2 left-0 z-10 flex h-10 w-8 -translate-y-1/2 items-center justify-center rounded-r-md bg-black/45 text-white transition hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-11 sm:w-9"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={goToNext}
                aria-label="Next promotional banner"
                className="absolute top-1/2 right-0 z-10 flex h-10 w-8 -translate-y-1/2 items-center justify-center rounded-l-md bg-black/45 text-white transition hover:bg-black/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-11 sm:w-9"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <div
                role="tablist"
                aria-label="Banner slide selector"
                className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5"
              >
                {slides.map((slide, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Show banner ${index + 1}: ${slide.title}`}
                      onClick={() => setActiveIndex(index)}
                      className={`h-2 rounded-full transition-all ${
                        isActive
                          ? "w-5 bg-white"
                          : "w-2 bg-white/50 hover:bg-white/80"
                      }`}
                    />
                  );
                })}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default BannerCarousel;
