import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, Clock, Download, MapPin, QrCode, Ticket } from "lucide-react";
import Button from "../components/common/Button.jsx";
import Loader from "../components/common/Loader.jsx";
import SectionHeading from "../components/common/SectionHeading.jsx";
import RazorpayCheckout from "../components/payments/RazorpayCheckout.jsx";
import {
  cancelBookingById,
  extractBookingError,
  getMyBookings
} from "../services/bookingService.js";
import {
  downloadTicketPdf,
  extractPaymentError
} from "../services/paymentService.js";
import { formatEventPrice, formatShortEventDate } from "../utils/eventHelpers.js";

function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadInitialBookings = async () => {
      try {
        const result = await getMyBookings({ limit: 50 }, controller.signal);
        if (!controller.signal.aborted) {
          setBookings(result.bookings);
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") {
          return;
        }
        setErrorMessage(extractBookingError(error));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadInitialBookings();
    return () => controller.abort();
  }, []);

  const handleCancelBooking = async (bookingId) => {
    setActionError("");
    setCancellingId(bookingId);
    try {
      const updated = await cancelBookingById(bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item._id === bookingId
            ? {
                ...item,
                status: updated?.status || "cancelled",
                reservationState: updated?.reservationState || "cancelled"
              }
            : item
        )
      );
    } catch (error) {
      setActionError(extractBookingError(error));
    } finally {
      setCancellingId(null);
    }
  };

  const handleDownloadPdf = async (booking) => {
    setActionError("");
    setDownloadingId(booking._id);
    try {
      await downloadTicketPdf(
        booking._id,
        booking.ticketNumber || `ticket-${booking._id}`
      );
    } catch (error) {
      setActionError(extractPaymentError(error));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section className="app-container py-8">
      <SectionHeading
        title="My Bookings"
        subtitle="Your confirmed tickets, pending checkouts, and cancellations"
        actionLabel="Explore Events"
        actionTo="/"
        className="mb-6"
      />

      {actionError ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-4 py-2.5 text-xs font-medium text-[var(--primary-hover)]"
        >
          {actionError}
        </div>
      ) : null}

      {loading ? (
        <Loader label="Loading your bookings..." />
      ) : errorMessage ? (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--primary-hover)]">
            {errorMessage}
          </p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            You haven&apos;t booked any event passes yet.
          </p>
          <div className="mt-4">
            <Link to="/">
              <Button variant="primary" size="sm">
                Browse Upcoming Events
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const evt = booking.event || {};
            const isConfirmed = booking.status === "confirmed";
            const isPendingHold =
              isConfirmed && booking.reservationState === "pending";
            const isPaidTicket =
              isConfirmed &&
              booking.paymentStatus === "paid" &&
              Boolean(booking.ticketNumber);
            const isRefundPending = booking.paymentStatus === "refund_pending";

            return (
              <article
                key={booking._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                        isRefundPending
                          ? "bg-amber-100 text-amber-800"
                          : isPendingHold
                            ? "bg-amber-100 text-amber-800"
                            : isConfirmed
                              ? "bg-[var(--success)]/15 text-[var(--success)]"
                              : "bg-[var(--navigation)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {isRefundPending
                        ? "Late Payment — Refund Pending"
                        : isPendingHold
                          ? "Pending Checkout"
                          : booking.reservationState === "expired"
                            ? "Expired"
                            : booking.status}
                    </span>
                    {evt.eventCode ? (
                      <span className="font-mono text-xs text-[var(--text-secondary)]">
                        {evt.eventCode}
                      </span>
                    ) : null}
                    {booking.ticketNumber ? (
                      <span className="rounded bg-[#2C314A] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                        {booking.ticketNumber}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                    {evt.name || "Event Booking"}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
                    {booking.showDate ? (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {booking.showDate}
                      </span>
                    ) : evt.dateTime ? (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatShortEventDate(evt.dateTime)}
                      </span>
                    ) : null}

                    {booking.showTime ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {booking.showTime}
                      </span>
                    ) : null}

                    {evt.venue ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {evt.venue}
                      </span>
                    ) : null}
                  </div>

                  {booking.selectedSeats?.length > 0 ? (
                    <p className="mt-1.5 text-xs font-semibold text-[var(--primary)]">
                      Seats: {booking.selectedSeats.join(", ")}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <div className="text-right">
                    <p className="inline-flex items-center justify-end gap-1 text-xs text-[var(--text-secondary)]">
                      <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {booking.tickets}{" "}
                        {booking.tickets === 1 ? "ticket" : "tickets"}
                      </span>
                    </p>
                    <p className="text-base font-bold text-[var(--text-primary)]">
                      {formatEventPrice(booking.totalPrice)}
                    </p>
                  </div>

                  {isPaidTicket ? (
                    <>
                      <Link to={`/bookings/${booking._id}/confirmation`}>
                        <Button variant="primary" size="sm">
                          <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>QR Ticket</span>
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        loading={downloadingId === booking._id}
                        onClick={() => handleDownloadPdf(booking)}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>PDF</span>
                      </Button>
                    </>
                  ) : null}

                  {isPendingHold && Number(booking.totalPrice) > 0 ? (
                    <RazorpayCheckout
                      booking={booking}
                      compact
                      buttonLabel="Pay Now"
                      size="sm"
                      onSuccess={(verifiedResult) =>
                        navigate(`/bookings/${booking._id}/confirmation`, {
                          state: { verifiedResult }
                        })
                      }
                      onFailure={({ reason }) => setActionError(reason)}
                    />
                  ) : null}

                  {isConfirmed ? (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={cancellingId === booking._id}
                      onClick={() => handleCancelBooking(booking._id)}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default MyBookings;
