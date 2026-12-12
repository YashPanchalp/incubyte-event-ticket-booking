import api from "./api.js";

const extractBookingError = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Unable to process booking request.";

export const getEventAvailability = async (eventId, signal) => {
  const response = await api.get(`/bookings/availability/${eventId}`, {
    signal
  });
  return response.data?.data;
};

export const validateBookingSelection = async (payload, signal) => {
  const response = await api.post("/bookings/validate", payload, { signal });
  return response.data?.data;
};

export const createBookingReservation = async (payload) => {
  const response = await api.post("/bookings", payload);
  return response.data?.data;
};

export const getMyBookings = async (params = {}, signal) => {
  const response = await api.get("/bookings/my-bookings", { params, signal });
  return {
    bookings: Array.isArray(response.data?.data) ? response.data.data : [],
    pagination: response.data?.pagination || {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0
    }
  };
};

export const getBookingById = async (bookingId, signal) => {
  const response = await api.get(`/bookings/${bookingId}`, { signal });
  return response.data?.data;
};

export const cancelBookingById = async (bookingId) => {
  const response = await api.delete(`/bookings/${bookingId}`);
  return response.data?.data;
};

export { extractBookingError };

const bookingService = {
  getEventAvailability,
  validateBookingSelection,
  createBookingReservation,
  getMyBookings,
  getBookingById,
  cancelBookingById,
  extractBookingError
};

export default bookingService;
