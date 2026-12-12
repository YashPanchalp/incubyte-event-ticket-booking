import api from "./api.js";

const buildQueryParams = (params = {}) => {
  const cleaned = {};

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      cleaned[key] = value;
    }
  }

  return cleaned;
};

const normalizeEventResponse = (payload) => ({
  events: Array.isArray(payload?.data) ? payload.data : [],
  pagination: payload?.pagination || {
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0
  }
});

const extractApiError = (error) => {
  const status = error?.response?.status || null;
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "Unable to load events right now.";

  return {
    message,
    status,
    isNotFound: status === 404,
    isAuthError: status === 401 || status === 403
  };
};

export const getUpcomingEvents = async (params = {}, signal) => {
  const response = await api.get("/events", {
    params: buildQueryParams(params),
    signal
  });

  return normalizeEventResponse(response.data);
};

export const searchEvents = async (filters = {}, signal) => {
  const response = await api.get("/events/search", {
    params: buildQueryParams(filters),
    signal
  });

  return normalizeEventResponse(response.data);
};

export const getEventById = async (eventId, signal) => {
  const response = await api.get(`/events/${eventId}`, { signal });
  return response.data?.data;
};

export const toggleEventInterest = async (eventId) => {
  const response = await api.post(`/events/${eventId}/interest`);
  return response.data?.data;
};

export { extractApiError };

const eventService = {
  getUpcomingEvents,
  searchEvents,
  getEventById,
  toggleEventInterest,
  extractApiError
};

export default eventService;
