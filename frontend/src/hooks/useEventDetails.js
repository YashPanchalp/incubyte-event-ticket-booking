import { useCallback, useContext, useEffect, useState } from "react";
import AuthContext from "../context/authContextObject.js";
import {
  extractApiError,
  getEventById,
  toggleEventInterest
} from "../services/eventService.js";

function useEventDetails(eventId) {
  const auth = useContext(AuthContext);
  const authToken = auth?.token || null;

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(Boolean(eventId));
  const [error, setError] = useState(null);
  const [togglingInterest, setTogglingInterest] = useState(false);
  const [interestError, setInterestError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const refetch = useCallback(() => {
    setRefreshTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!eventId) {
      return undefined;
    }

    const controller = new AbortController();

    const loadEvent = async () => {
      setLoading(true);
      setError(null);
      setInterestError("");

      try {
        const data = await getEventById(eventId, controller.signal);
        if (!controller.signal.aborted) {
          setEvent(data);
        }
      } catch (err) {
        if (controller.signal.aborted || err?.code === "ERR_CANCELED") {
          return;
        }
        setEvent(null);
        setError(extractApiError(err));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadEvent();

    return () => controller.abort();
  }, [eventId, authToken, refreshTick]);

  const toggleInterest = useCallback(async () => {
    if (!eventId || togglingInterest) {
      return;
    }

    if (!auth?.isAuthenticated) {
      auth?.openAuthModal?.();
      return;
    }

    setTogglingInterest(true);
    setInterestError("");

    try {
      const updated = await toggleEventInterest(eventId);
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              interestedCount: updated.interestedCount,
              isInterested: updated.isInterested
            }
          : prev
      );
    } catch (err) {
      const parsed = extractApiError(err);
      if (parsed.isAuthError) {
        auth?.openAuthModal?.();
      } else {
        setInterestError(parsed.message);
      }
    } finally {
      setTogglingInterest(false);
    }
  }, [eventId, togglingInterest, auth]);

  return {
    event,
    loading,
    error,
    togglingInterest,
    interestError,
    toggleInterest,
    refetch
  };
}

export default useEventDetails;
