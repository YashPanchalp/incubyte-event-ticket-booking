import api from "./api.js";

const extractAdminError = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Unable to complete admin request.";

export const getAdminDashboard = async (signal) => {
  const res = await api.get("/admin/dashboard", { signal });
  return res.data?.data;
};

export const getAdminEvents = async (params = {}, signal) => {
  const res = await api.get("/admin/events", { params, signal });
  return {
    events: Array.isArray(res.data?.data) ? res.data.data : [],
    pagination: res.data?.pagination || {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0
    }
  };
};

export const createAdminEvent = async (payload) => {
  const res = await api.post("/admin/events", payload);
  return res.data?.data;
};

export const updateAdminEvent = async (eventId, payload) => {
  const res = await api.put(`/admin/events/${eventId}`, payload);
  return res.data?.data;
};

export const deleteOrArchiveAdminEvent = async (eventId, archive = true) => {
  const res = await api.delete(`/admin/events/${eventId}`, {
    params: { archive }
  });
  return res.data?.data;
};

export const getAdminBookings = async (params = {}, signal) => {
  const res = await api.get("/admin/bookings", { params, signal });
  return {
    bookings: Array.isArray(res.data?.data) ? res.data.data : [],
    pagination: res.data?.pagination || {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0
    }
  };
};

export const cancelAdminBooking = async (bookingId) => {
  const res = await api.post(`/admin/bookings/${bookingId}/cancel`, {});
  return res.data?.data;
};

export const getAdminUsers = async (params = {}, signal) => {
  const res = await api.get("/admin/users", { params, signal });
  return {
    users: Array.isArray(res.data?.data) ? res.data.data : [],
    pagination: res.data?.pagination || {
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0
    }
  };
};

export const getAdminUserDetails = async (userId, signal) => {
  const res = await api.get(`/admin/users/${userId}`, { signal });
  return res.data?.data;
};

export const updateAdminUserStatus = async (userId, status) => {
  const res = await api.patch(`/admin/users/${userId}/status`, { status });
  return res.data?.data;
};

export const getAnalyticsOverview = async (signal) => {
  const res = await api.get("/admin/analytics/overview", { signal });
  return res.data?.data;
};

export const getBookingAnalytics = async (signal) => {
  const res = await api.get("/admin/analytics/bookings", { signal });
  return res.data?.data;
};

export const getEventAnalytics = async (signal) => {
  const res = await api.get("/admin/analytics/events", { signal });
  return res.data?.data;
};

export const getCategoryAnalytics = async (signal) => {
  const res = await api.get("/admin/analytics/categories", { signal });
  return res.data?.data;
};

export { extractAdminError };
