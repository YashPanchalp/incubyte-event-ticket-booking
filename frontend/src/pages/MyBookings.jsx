import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, MapPin, Ticket } from "lucide-react";
import api from "../services/api.js";
import Button from "../components/common/Button.jsx";
import Loader from "../components/common/Loader.jsx";
import SectionHeading from "../components/common/SectionHeading.jsx";
import { formatEventPrice, formatShortEventDate } from "../utils/eventHelpers.js";

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadBookings = async () => {
      setLoading(true);
      setErrorMessage("");
      try {
        const response = await api.get("/bookings/me", {
          signal: controller.signal
        });
        if (!controller.signal.aborted) {
          setBookings(
            Array.isArray(response.data?.data) ? response.data.data : []
          );
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") {
          return;
        }
        setErrorMessage(
          error?.response?.data?.message || "Unable to load your bookings."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadBookings();
    return () => controller.abort();
  }, []);

  return (
    <section className="app-container py-8">
      <SectionHeading
        title="My Bookings"
        subtitle="Your confirmed passes and cancelled booking history"
        actionLabel="Explore Events"
        actionTo="/"
        className="mb-6"
      />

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

            return (
              <article
                key={booking._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                        isConfirmed
                          ? "bg-[var(--success)]/15 text-[var(--success)]"
                          : "bg-[var(--navigation)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {booking.status}
                    </span>
                    {evt.eventCode ? (
                      <span className="font-mono text-xs text-[var(--text-secondary)]">
                        {evt.eventCode}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                    {evt.name || "Event Booking"}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
                    {evt.dateTime ? (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatShortEventDate(evt.dateTime)}
                      </span>
                    ) : null}
                    {evt.venue ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {evt.venue}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-5">
                  <div className="text-right">
                    <p className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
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
