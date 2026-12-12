import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SlidersHorizontal, X } from "lucide-react";
import Button from "../components/common/Button.jsx";
import SectionHeading from "../components/common/SectionHeading.jsx";
import EventCard from "../components/events/EventCard.jsx";
import EventSkeleton from "../components/events/EventSkeleton.jsx";
import useAuth from "../hooks/useAuth.js";
import useEvents from "../hooks/useEvents.js";
import useLocationContext from "../hooks/useLocationContext.js";
import {
  CATEGORY_ROUTE_CONFIG,
  sortEvents
} from "../utils/eventHelpers.js";

const DATE_PRESETS = [
  { id: "all", label: "All Dates" },
  { id: "week", label: "Next 7 Days" },
  { id: "month", label: "Next 30 Days" },
  { id: "custom", label: "Custom Range" }
];

const PRICE_PRESETS = [
  { id: "all", label: "All Prices" },
  { id: "free", label: "Free (₹0)", minPrice: 0, maxPrice: 0 },
  { id: "under-500", label: "Under ₹500", minPrice: 0, maxPrice: 500 },
  { id: "500-1500", label: "₹500 – ₹1,500", minPrice: 500, maxPrice: 1500 },
  { id: "1500-plus", label: "₹1,500+", minPrice: 1500 }
];

const SORT_OPTIONS = [
  { id: "date-asc", label: "Date: Soonest First" },
  { id: "date-desc", label: "Date: Latest First" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" }
];

const computePresetDates = (presetId, customStart, customEnd) => {
  const now = new Date();

  if (presetId === "week") {
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return {
      startDate: now.toISOString(),
      endDate: end.toISOString()
    };
  }

  if (presetId === "month") {
    const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return {
      startDate: now.toISOString(),
      endDate: end.toISOString()
    };
  }

  if (presetId === "custom") {
    return {
      startDate: customStart || undefined,
      endDate: customEnd || undefined
    };
  }

  return { startDate: undefined, endDate: undefined };
};

function CategoryEvents({ categorySlug }) {
  const params = useParams();
  const { openAuthModal } = useAuth();
  const { cities } = useLocationContext();

  const resolvedSlug = (categorySlug || params.slug || "").toLowerCase();
  const config = CATEGORY_ROUTE_CONFIG[resolvedSlug];

  const [selectedCity, setSelectedCity] = useState("");
  const [datePreset, setDatePreset] = useState("all");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [pricePreset, setPricePreset] = useState("all");
  const [sortBy, setSortBy] = useState("date-asc");

  const apiFilters = useMemo(() => {
    if (!config) {
      return { page: 1, limit: 100 };
    }

    const priceConfig = PRICE_PRESETS.find((item) => item.id === pricePreset);
    const { startDate, endDate } = computePresetDates(
      datePreset,
      customStartDate,
      customEndDate
    );

    const invalidCustomRange =
      datePreset === "custom" &&
      customStartDate &&
      customEndDate &&
      customStartDate > customEndDate;

    return {
      category: config.backendCategory,
      venue: selectedCity || undefined,
      startDate: invalidCustomRange ? undefined : startDate,
      endDate: invalidCustomRange ? undefined : endDate,
      minPrice: priceConfig?.minPrice,
      maxPrice: priceConfig?.maxPrice,
      page: 1,
      limit: 100
    };
  }, [
    config,
    selectedCity,
    datePreset,
    customStartDate,
    customEndDate,
    pricePreset
  ]);

  const { events, loading, error, refetch } = useEvents(apiFilters, {
    enabled: Boolean(config)
  });

  const filteredEvents = useMemo(() => {
    if (!config) return [];
    const matched = config.matcher ? events.filter(config.matcher) : events;
    return sortEvents(matched, sortBy);
  }, [config, events, sortBy]);

  const hasActiveFilters = Boolean(
    selectedCity ||
      datePreset !== "all" ||
      pricePreset !== "all" ||
      sortBy !== "date-asc"
  );

  const resetFilters = () => {
    setSelectedCity("");
    setDatePreset("all");
    setCustomStartDate("");
    setCustomEndDate("");
    setPricePreset("all");
    setSortBy("date-asc");
  };

  if (!config) {
    return (
      <section className="app-container py-10">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Category Not Found
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            The requested event category does not exist.
          </p>
          <div className="mt-5">
            <Link to="/">
              <Button variant="primary" size="sm">
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const invalidDateRange =
    datePreset === "custom" &&
    customStartDate &&
    customEndDate &&
    customStartDate > customEndDate;

  const eventCountLabel = loading
    ? "Loading upcoming events..."
    : `${filteredEvents.length} ${
        filteredEvents.length === 1 ? "Event" : "Events"
      } available`;

  return (
    <div className="bg-[var(--background)] pb-12">
      <section className="app-container py-7">
        <SectionHeading
          title={config.title}
          subtitle={`${config.subtitle} • ${eventCountLabel}`}
          actionLabel="All Events"
          actionTo="/search"
          className="mb-5"
        />

        {/* Quick category switcher */}
        <div
          aria-label="Event categories"
          className="no-scrollbar mb-5 flex items-center gap-2 overflow-x-auto pb-1"
        >
          {Object.values(CATEGORY_ROUTE_CONFIG).map((item) => {
            const isActive = item.slug === config.slug;
            return (
              <Link
                key={item.slug}
                to={item.to}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                }`}
              >
                {item.title}
              </Link>
            );
          })}
        </div>

        {/* Filter bar */}
        <div className="mb-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters</span>
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Filters</span>
              </button>
            ) : null}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* City Filter */}
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              City
              <select
                aria-label="Filter by city"
                value={selectedCity}
                onChange={(event) => setSelectedCity(event.target.value)}
                className="mt-1 h-9 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              >
                <option value="">All Cities</option>
                {cities.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
            </label>

            {/* Date Filter */}
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Date
              <select
                aria-label="Filter by date"
                value={datePreset}
                onChange={(event) => setDatePreset(event.target.value)}
                className="mt-1 h-9 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              >
                {DATE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>

            {/* Price Filter */}
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Price
              <select
                aria-label="Filter by price"
                value={pricePreset}
                onChange={(event) => setPricePreset(event.target.value)}
                className="mt-1 h-9 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              >
                {PRICE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </label>

            {/* Sorting */}
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Sort By
              <select
                aria-label="Sort events"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="mt-1 h-9 w-full rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {datePreset === "custom" ? (
            <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-[var(--border)] pt-3">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Start Date
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(event) => setCustomStartDate(event.target.value)}
                  className="mt-1 block h-9 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </label>

              <label className="text-xs font-medium text-[var(--text-secondary)]">
                End Date
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(event) => setCustomEndDate(event.target.value)}
                  className="mt-1 block h-9 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </label>

              {invalidDateRange ? (
                <p className="text-xs font-medium text-[var(--primary)]">
                  Start date cannot be after end date.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Listing Area */}
        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => (
              <EventSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-7 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {error.message}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {error.isAuthError ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={openAuthModal}
                >
                  Sign in to view events
                </Button>
              ) : null}
              <Button variant="outline" size="sm" onClick={refetch}>
                Retry
              </Button>
            </div>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No upcoming events found in {config.title}
              {selectedCity ? ` for ${selectedCity}` : ""}.
            </p>
            {hasActiveFilters ? (
              <div className="mt-4">
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filteredEvents.map((event) => (
              <EventCard
                key={event._id || event.id || event.eventCode}
                event={event}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default CategoryEvents;
