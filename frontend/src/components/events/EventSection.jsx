import { Play } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../common/Button.jsx";
import EventCarousel from "./EventCarousel.jsx";
import EventSkeleton from "./EventSkeleton.jsx";

const SKELETON_COUNT = 5;

function EventSection({
  title,
  subtitle,
  events = [],
  loading = false,
  error = null,
  onRetry,
  onSignIn,
  seeAllTo,
  emptyMessage = "No upcoming events found in this section.",
  variant = "default",
  featuredEyebrow = "FEATURED",
  featuredCaption = "Curated live experiences across top venues"
}) {
  const isFeatured = variant === "featured";

  return (
    <section
      className={
        isFeatured
          ? "my-6 bg-[var(--premiere)] py-9 text-white sm:py-11"
          : "py-6 sm:py-7"
      }
    >
      <div className="app-container">
        {isFeatured ? (
          <div className="mb-6 flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-white">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-bold uppercase tracking-widest text-white">
                {featuredEyebrow}
              </p>
              <p className="text-xs text-white/75">{featuredCaption}</p>
            </div>
          </div>
        ) : null}

        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              className={`text-xl font-bold tracking-tight sm:text-[22px] ${
                isFeatured ? "text-white" : "text-[var(--text-primary)]"
              }`}
            >
              {title}
            </h2>
            {subtitle ? (
              <p
                className={`mt-0.5 text-xs sm:text-sm ${
                  isFeatured ? "text-white/75" : "text-[var(--text-secondary)]"
                }`}
              >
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
                <EventSkeleton dark={isFeatured} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            className={`rounded-lg border px-5 py-7 text-center ${
              isFeatured
                ? "border-white/20 bg-white/5 text-white"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)]"
            }`}
          >
            <p className="text-sm font-medium">{error.message}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {error.isAuthError && onSignIn ? (
                <Button variant="primary" size="sm" onClick={onSignIn}>
                  Sign in to view events
                </Button>
              ) : null}
              {onRetry ? (
                <Button
                  variant={isFeatured ? "secondary" : "outline"}
                  size="sm"
                  onClick={onRetry}
                >
                  Retry
                </Button>
              ) : null}
            </div>
          </div>
        ) : events.length === 0 ? (
          <div
            className={`rounded-lg border border-dashed px-6 py-9 text-center text-sm ${
              isFeatured
                ? "border-white/25 bg-white/5 text-white/75"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
            }`}
          >
            {emptyMessage}
          </div>
        ) : (
          <EventCarousel
            events={events}
            variant={isFeatured ? "dark" : "light"}
          />
        )}
      </div>
    </section>
  );
}

export default EventSection;
