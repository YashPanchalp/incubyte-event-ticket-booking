import { useNavigate } from "react-router-dom";
import Button from "../common/Button.jsx";
import EventMetadata from "./EventMetadata.jsx";
import { formatEventPrice } from "../../utils/eventHelpers.js";

function BookingCard({ event }) {
  const navigate = useNavigate();

  const eventId = event?._id || event?.id;
  const seatsAvailable = Number(event?.seatsAvailable ?? 0);
  const isPast = Boolean(event?.isPast);
  const isSoldOut = seatsAvailable <= 0;
  const isUnavailable = isPast || isSoldOut;

  const availabilityLabel = isPast
    ? "Event Ended"
    : isSoldOut
      ? "Sold Out"
      : seatsAvailable <= 10
        ? `Filling Fast (${seatsAvailable} left)`
        : `Available (${seatsAvailable} seats)`;

  const handleBookNow = () => {
    if (isUnavailable || !eventId) {
      return;
    }

    navigate(`/events/${eventId}/book`, { state: { event } });
  };

  return (
    <aside
      aria-label="Event summary and booking"
      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 lg:sticky lg:top-28"
    >
      <EventMetadata event={event} />

      <div className="mt-5 flex items-center justify-between gap-4 border-t border-[var(--border)] pt-4">
        <div>
          <p className="text-[15px] font-bold leading-tight text-[var(--text-primary)]">
            {formatEventPrice(event?.ticketPrice)}
            {Number(event?.ticketPrice) > 0 ? " onwards" : ""}
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              isUnavailable
                ? "text-[var(--primary)]"
                : "text-[var(--success)]"
            }`}
          >
            {availabilityLabel}
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          disabled={isUnavailable}
          onClick={handleBookNow}
          className="h-10 shrink-0 rounded-[6px] px-7 text-sm font-semibold"
        >
          {isPast ? "Closed" : isSoldOut ? "Sold Out" : "Book Now"}
        </Button>
      </div>
    </aside>
  );
}

export default BookingCard;
