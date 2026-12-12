import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, Clock, Download, MapPin, QrCode, Ticket } from "lucide-react";
import Button from "../components/common/Button.jsx";
import Loader from "../components/common/Loader.jsx";
import SectionHeading from "../components/common/SectionHeading.jsx";
import MockPaymentConfirm from "../components/booking/MockPaymentConfirm.jsx";
import {
  cancelBookingById,
  extractBookingError,
  getMyBookings
} from "../services/bookingService.js";
import {
  downloadTicketPdfWithJsPdf,
  extractTicketError
} from "../services/ticketService.js";
import { formatEventPrice, formatShortEventDate } from "../utils/eventHelpers.js";

const BOOKING_TABS = [
  { id: "all", label: "All" },
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Past" },
  { id: "cancelled", label: "Cancelled" }
];

const categorizeBooking = (booking, nowTimestamp) => {
  if (
    booking.status === "cancelled" ||
    booking.bookingStatus === "CANCELLED" ||
    booking.reservationState === "expired"
  ) {
    return "cancelled";
  }

  const eventDate = booking.event?.dateTime
    ? new Date(booking.event.dateTime).getTime()
    : null;

  if (eventDate && !Number.isNaN(eventDate) && eventDate <= nowTimestamp) {
    return "past";
  }

  return "upcoming";
};

function MyBookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [cancellingId, setCancellingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [renderTime] = useState(() => Date.now());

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

  const counts = useMemo(() => {
    const bucketCounts = { all: bookings.length, upcoming: 0, past: 0, cancelled: 0 };
    for (const item of bookings) {
      bucketCounts[categorizeBooking(item, renderTime)] += 1;
    }
    return bucketCounts;
  }, [bookings, renderTime]);

  const filteredBookings = useMemo(() => {
    if (activeTab === "all") {
      return bookings;
    }
    return bookings.filter(
      (item) => categorizeBooking(item, renderTime) === activeTab
    );
  }, [bookings, activeTab, renderTime]);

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
                bookingStatus: updated?.bookingStatus || "CANCELLED",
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
      await downloadTicketPdfWithJsPdf({
        booking,
        event: booking.event
      });
    } catch (error) {
      setActionError(extractTicketError(error));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <section className="app-container py-8">
      <SectionHeading
        title="My Bookings"
        subtitle="Upcoming events, past shows, and cancelled passes"
        actionLabel="Explore Events"
        actionTo="/"
        className="mb-5"
      />

      {/* Upcoming / Past / Cancelled filter tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {BOOKING_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={isActive}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? "border-[#E84D68] bg-[#E84D68] text-white"
                  : "border-[#DDDDDD] bg-[#FFFFFF] text-[#333333] hover:border-[#E84D68]"
              }`}
            >
              {tab.label} ({counts[tab.id]})
            </button>
          );
        })}
      </div>

      {actionError ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-[#E84D68]/30 bg-[#E84D68]/10 px-4 py-2.5 text-xs font-medium text-[#D93D59]"
        >
          {actionError}
        </div>
      ) : null}

      {loading ? (
        <Loader label="Loading your bookings..." />
      ) : errorMessage ? (
        <div className="rounded-lg border border-[#DDDDDD] bg-[#FFFFFF] p-6 text-center">
          <p className="text-sm font-medium text-[#D93D59]">{errorMessage}</p>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#DDDDDD] bg-[#FFFFFF] p-10 text-center">
          <p className="text-sm font-medium text-[#333333]">
            {bookings.length === 0
              ? "You haven't booked any event passes yet."
              : `No ${activeTab} bookings found.`}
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
          {filteredBookings.map((booking) => {
            const evt = booking.event || {};
            const category = categorizeBooking(booking, renderTime);
            const isActiveBooking = booking.status === "confirmed";
            const isPendingHold =
              isActiveBooking && booking.reservationState === "pending";
            const hasTicket =
              isActiveBooking && Boolean(booking.ticketNumber);

            return (
              <article
                key={booking._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-5 shadow-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                        category === "cancelled"
                          ? "bg-[#F5F5F5] text-[#666666]"
                          : isPendingHold
                            ? "bg-amber-100 text-amber-800"
                            : category === "past"
                              ? "bg-slate-100 text-slate-700"
                              : "bg-[#159447]/15 text-[#159447]"
                      }`}
                    >
                      {booking.reservationState === "expired"
                        ? "EXPIRED"
                        : category === "cancelled"
                          ? "CANCELLED"
                          : isPendingHold
                            ? "PENDING CONFIRMATION"
                            : category === "past"
                              ? "PAST EVENT"
                              : booking.bookingStatus || "CONFIRMED"}
                    </span>

                    {booking.paymentMethod === "MOCK" ? (
                      <span className="rounded bg-[#F0F3F9] px-2 py-0.5 text-[10px] font-semibold text-[#666666]">
                        {booking.paymentMethod} / {booking.paymentStatus}
                      </span>
                    ) : null}

                    {booking.ticketNumber ? (
                      <span className="rounded bg-[#2C314A] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                        {booking.ticketNumber}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-2 text-base font-bold text-[#333333]">
                    {evt.name || "Event Booking"}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[#666666]">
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
                    <p className="mt-1.5 text-xs font-semibold text-[#E84D68]">
                      Seats: {booking.selectedSeats.join(", ")}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <div className="text-right">
                    <p className="inline-flex items-center justify-end gap-1 text-xs text-[#666666]">
                      <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {booking.tickets}{" "}
                        {booking.tickets === 1 ? "ticket" : "tickets"}
                      </span>
                    </p>
                    <p className="text-base font-bold text-[#333333]">
                      {formatEventPrice(booking.totalPrice)}
                    </p>
                  </div>

                  {hasTicket ? (
                    <>
                      <Link to={`/bookings/${booking._id}/success`}>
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

                  {isPendingHold ? (
                    <MockPaymentConfirm
                      booking={booking}
                      compact
                      buttonLabel="Confirm Booking"
                      size="sm"
                      onSuccess={(confirmationResult) =>
                        navigate(`/bookings/${booking._id}/success`, {
                          state: { confirmationResult }
                        })
                      }
                      onFailure={({ reason }) => setActionError(reason)}
                    />
                  ) : null}

                  {isActiveBooking && category === "upcoming" ? (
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
