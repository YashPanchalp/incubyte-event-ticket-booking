import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import Button from "../components/common/Button.jsx";
import SectionHeading from "../components/common/SectionHeading.jsx";
import EventCard from "../components/events/EventCard.jsx";
import EventSkeleton from "../components/events/EventSkeleton.jsx";
import useAuth from "../hooks/useAuth.js";
import useEvents from "../hooks/useEvents.js";
import useLocationContext from "../hooks/useLocationContext.js";
import { getCategoryLabel } from "../utils/eventHelpers.js";

const VALID_BACKEND_CATEGORIES = new Set([
  "concert",
  "conference",
  "sports",
  "theatre"
]);

function SearchResultsPage() {
  const { openAuthModal } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { city } = useLocationContext();

  const rawQuery = searchParams.get("q") || "";
  const rawCategory = (searchParams.get("category") || "").toLowerCase();
  const venueFilter = searchParams.get("venue") || "";

  const normalizedCategory = VALID_BACKEND_CATEGORIES.has(rawCategory)
    ? rawCategory
    : undefined;

  const filters = useMemo(
    () => ({
      name: rawQuery.trim() || undefined,
      category: normalizedCategory,
      venue: venueFilter.trim() || undefined,
      page: 1,
      limit: 50
    }),
    [rawQuery, normalizedCategory, venueFilter]
  );

  const { events, pagination, loading, error, refetch } = useEvents(filters);

  const headingTitle = rawQuery
    ? `Results for "${rawQuery}"`
    : normalizedCategory
      ? getCategoryLabel(normalizedCategory)
      : "Upcoming Events";

  const handleCategoryFilter = (categoryValue) => {
    const nextParams = new URLSearchParams(searchParams);
    if (!categoryValue) {
      nextParams.delete("category");
    } else {
      nextParams.set("category", categoryValue);
    }
    setSearchParams(nextParams);
  };

  return (
    <section className="app-container py-7">
      <SectionHeading
        title={headingTitle}
        subtitle={`Showing ${pagination.total || events.length} upcoming events • Reference city: ${city}`}
        actionLabel="Back to Home"
        actionTo="/"
        className="mb-5"
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {[
          { label: "All", value: "" },
          { label: "Concerts", value: "concert" },
          { label: "Conferences", value: "conference" },
          { label: "Sports", value: "sports" },
          { label: "Theatre", value: "theatre" }
        ].map((chip) => {
          const isSelected = (normalizedCategory || "") === chip.value;
          return (
            <button
              key={chip.label}
              type="button"
              onClick={() => handleCategoryFilter(chip.value)}
              className={`rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                isSelected
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <EventSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {error.message}
          </p>
          <div className="mt-4 flex justify-center gap-3">
            {error.isAuthError ? (
              <Button
                variant="primary"
                size="sm"
                onClick={openAuthModal}
              >
                Sign in
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={refetch}>
              Retry
            </Button>
          </div>
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
          No upcoming events matched your filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {events.map((event) => (
            <EventCard
              key={event._id || event.id || event.eventCode}
              event={event}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default SearchResultsPage;
