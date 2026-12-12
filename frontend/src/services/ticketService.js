import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import api from "./api.js";

const extractTicketError = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Unable to process ticket request.";

export const confirmBooking = async (bookingId) => {
  const response = await api.post(`/bookings/${bookingId}/confirm`, {});
  return response.data?.data;
};

export const getBookingConfirmationDetails = async (bookingId, signal) => {
  const response = await api.get(`/payments/booking/${bookingId}`, { signal });
  return response.data?.data;
};

export const verifyTicketNumber = async (ticketNumber, signal) => {
  const response = await api.get(
    `/tickets/verify/${encodeURIComponent(ticketNumber)}`,
    { signal }
  );
  return response.data?.data;
};

export const checkInTicketNumber = async (ticketNumber) => {
  const response = await api.post(
    `/tickets/check-in/${encodeURIComponent(ticketNumber)}`,
    {}
  );
  return response.data?.data;
};

export const downloadTicketPdfWithJsPdf = async ({
  booking,
  ticket,
  event
}) => {
  const evt = event || ticket?.event || booking?.event || {};
  const ticketNumber =
    ticket?.ticketNumber || booking?.ticketNumber || `TKT-${booking?._id}`;
  const bookingReference =
    ticket?.bookingReference ||
    `BK-${String(booking?._id || ticket?.bookingId || "")
      .slice(-8)
      .toUpperCase()}`;

  const bookingStatus =
    booking?.bookingStatus ||
    ticket?.bookingStatus ||
    (booking?.status === "cancelled" ? "CANCELLED" : "CONFIRMED");

  let qrDataUrl = ticket?.qrCode || ticket?.qrCodeData || booking?.qrCodeData;
  if (!qrDataUrl) {
    qrDataUrl = await QRCode.toDataURL(
      JSON.stringify({
        ticketNumber,
        bookingReference,
        bookingId: booking?._id || ticket?.bookingId
      }),
      { width: 220, margin: 1 }
    );
  }

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a5" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Branded StagePass header (#E84D68)
  doc.setFillColor(232, 77, 104);
  doc.rect(0, 0, pageWidth, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("StagePass Event E-Ticket", 14, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`Ticket #${ticketNumber}  |  Status: ${bookingStatus}`, 14, 20);

  // Event & schedule details
  doc.setTextColor(51, 51, 51);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(evt.name || "Event Pass", 14, 38, { maxWidth: pageWidth - 28 });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(102, 102, 102);
  doc.text(`Venue: ${evt.venue || "TBA"}`, 14, 48, {
    maxWidth: pageWidth - 28
  });
  doc.text(
    `Date & Time: ${booking?.showDate || ticket?.showDate || "Scheduled"} | ${
      booking?.showTime || ticket?.showTime || ""
    }`,
    14,
    55
  );
  doc.text(`Booking Reference: ${bookingReference}`, 14, 62);

  // Divider
  doc.setDrawColor(221, 221, 221);
  doc.line(14, 68, pageWidth - 14, 68);

  // Ticket category, quantity & total
  let y = 76;
  doc.setTextColor(51, 51, 51);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("Booking Summary", 14, y);
  y += 7;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const selections =
    ticket?.ticketSelections || booking?.ticketSelections || [];
  if (selections.length > 0) {
    for (const sel of selections) {
      doc.text(
        `${sel.label || sel.categoryName} x ${sel.quantity}  —  INR ${Number(
          sel.subtotal || 0
        ).toFixed(2)}`,
        14,
        y
      );
      y += 6;
    }
  } else {
    doc.text(
      `Quantity: ${ticket?.tickets ?? booking?.tickets ?? 1} ticket(s)`,
      14,
      y
    );
    y += 6;
  }

  const seats = ticket?.selectedSeats || booking?.selectedSeats || [];
  if (seats.length > 0) {
    doc.setTextColor(232, 77, 104);
    doc.setFont("helvetica", "bold");
    doc.text(`Seats: ${seats.join(", ")}`, 14, y);
    doc.setTextColor(51, 51, 51);
    doc.setFont("helvetica", "normal");
    y += 6;
  }

  const totalAmount = Number(
    booking?.totalPrice ?? ticket?.totalPrice ?? 0
  ).toFixed(2);
  doc.setFont("helvetica", "bold");
  doc.text(`Total Amount: INR ${totalAmount}`, 14, y + 2);
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(102, 102, 102);
  doc.text(
    `Payment Mode: ${
      booking?.paymentMethod || ticket?.paymentMethod || "MOCK"
    } (${booking?.paymentStatus || ticket?.paymentStatus || "SIMULATED"})`,
    14,
    y
  );

  // Embedded QR Code
  const qrSize = 48;
  const qrX = (pageWidth - qrSize) / 2;
  const qrY = Math.max(y + 8, 120);
  doc.addImage(qrDataUrl, "PNG", qrX, qrY, qrSize, qrSize);

  doc.setFontSize(8.5);
  doc.text("Scan QR at entry gate to verify ticket", pageWidth / 2, qrY + qrSize + 6, {
    align: "center"
  });

  doc.save(`${ticketNumber}.pdf`);
};

export { extractTicketError };
