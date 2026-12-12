import api from "./api.js";

const extractPaymentError = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Unable to process payment request.";

export const createPaymentOrder = async (bookingId) => {
  const response = await api.post("/payments/create-order", { bookingId });
  return response.data?.data;
};

export const completeDirectCheckout = async ({ bookingId, method }) => {
  const response = await api.post("/payments/checkout", { bookingId, method });
  return response.data?.data;
};

export const verifyPayment = async ({
  bookingId,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature
}) => {
  const response = await api.post("/payments/verify", {
    bookingId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature
  });
  return response.data?.data;
};

export const recordPaymentFailure = async ({
  bookingId,
  razorpay_order_id,
  razorpay_payment_id,
  reason
}) => {
  const response = await api.post("/payments/failure", {
    bookingId,
    razorpay_order_id,
    razorpay_payment_id,
    reason
  });
  return response.data?.data;
};

export const getPaymentStatusByBooking = async (bookingId, signal) => {
  const response = await api.get(`/payments/booking/${bookingId}`, { signal });
  return response.data?.data;
};

export const getTicketByBooking = async (bookingId, signal) => {
  const response = await api.get(`/payments/ticket/${bookingId}`, { signal });
  return response.data?.data;
};

export const downloadTicketPdf = async (bookingId, ticketNumber = "ticket") => {
  const response = await api.get(`/payments/ticket/${bookingId}/pdf`, {
    responseType: "blob"
  });

  const blob = new Blob([response.data], { type: "application/pdf" });
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = `${ticketNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
};

export { extractPaymentError };
