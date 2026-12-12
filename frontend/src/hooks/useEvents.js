import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import AuthContext from "../context/authContextObject.js";
import {
  extractApiError,
  getUpcomingEvents,
  searchEvents
} from "../services/eventService.js";

const hasSearchFilters = (filters = {}) =>
  Boolean(
    filters.name ||
      filters.venue ||
      filters.category ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined
  );

function useEvents(filters = {}, options = {}) {
  const { enabled = true } = options;
  const auth = useContext(AuthContext);
  const authToken = auth?.token || null;

  const serializedFilters = useMemo(
    () =>
      JSON.stringify({
        name: filters.name || undefined,
        venue: filters.venue || undefined,
        category: filters.category || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        page: filters.page || 1,
        limit: filters.limit || 50
      }),
    [
      filters.name,
      filters.venue,
      filters.category,
      filters.startDate,
      filters.endDate,
      filters.minPrice,
      filters.maxPrice,
      filters.page,
      filters.limit
    ]
  );

  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 50,
    totalPages: 0
  });
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refetch = useCallback(() => {
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const controller = new AbortController();
    const parsedFilters = JSON.parse(serializedFilters);

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = hasSearchFilters(parsedFilters)
          ? await searchEvents(parsedFilters, controller.signal)
          : await getUpcomingEvents(
              { page: parsedFilters.page, limit: parsedFilters.limit },
              controller.signal
            );

        if (!controller.signal.aborted) {
          setEvents(result.events);
          setPagination(result.pagination);
        }
      } catch (err) {
        if (controller.signal.aborted || err?.code === "ERR_CANCELED") {
          return;
        }
        setEvents([]);
        setError(extractApiError(err));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      controller.abort();
    };
  }, [enabled, serializedFilters, refreshTick, authToken]);

  return {
    events,
    pagination,
    loading,
    error,
    refetch
  };
}

export default useEvents;
