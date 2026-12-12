import { useState } from "react";
import { CalendarDays, CheckCircle2, Clock, MapPin, Ticket } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../common/Button.jsx";
import PriceSummary from "./PriceSummary.jsx";
import RazorpayCheckout from "../payments/RazorpayCheckout.jsx";
import { formatEventPrice } from "../../utils/eventHelpers.js";

function BookingReview({
  availability,
  showDate,
  showTime,
  selections = [],
  selectedSeats = [],
  priceBreakdown,
  totalTickets = 0,
  submitting = false,
  submitError = "",
  createdBooking = null,
  onBack,
  onConfirmReservation
}) {
  const navigate = useNavigate();
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);

  if (createdBooking) {
    const expiresLabel = createdBooking.expiresAt
      ? new Date(createdBooking.expiresAt).toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true
        })
      : null;

    const isPaidBooking = Number(createdBooking.totalPrice) > 0;

    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs sm:p-8">
        <div className="flex items-start gap-3.5 border-b border-[var(--border)] pb-5">
          <CheckCircle2
            className="mt-0.5 h-7 w-7 shrink-0 text-[var(--success)]"
            aria-hidden="true"
          />
          <div>
            <span className="inline-block rounded-full bg-[var(--success)]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[var(--success)]">
              Reservation Hold Created
            </span>
            <h2 className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
              {isPaidBooking
                ? "Seats Reserved — Complete Payment"
                : "Free Pass Reserved"}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Booking ID:{" "}
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {createdBooking._id}
              </span>
              {expiresLabel ? ` • Hold active until ${expiresLabel}` : ""}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-2.5 text-sm text-[var(--text-primary)]">
          <p className="font-bold">{availability?.name}</p>
          <p className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{availability?.venue}</span>
          </p>
          <p className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {createdBooking.showDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {createdBooking.showTime}
            </span>
          </p>

          {createdBooking.selectedSeats?.length > 0 ? (
            <p className="text-xs font-semibold text-[var(--primary)]">
              Reserved Seats: {createdBooking.selectedSeats.join(", ")}
            </p>
          ) : null}

          <div className="rounded-lg border border-[var(--border)] bg-[var(--background)]/60 p-4 text-xs">
            <p className="font-semibold text-[var(--text-primary)]">
              Total Payable ({createdBooking.tickets}{" "}
              {createdBooking.tickets === 1 ? "Ticket" : "Tickets"}):{" "}
              {formatEventPrice(createdBooking.totalPrice)}
            </p>
            <p className="mt-1 text-[var(--text-secondary)]">
              {isPaidBooking
                ? "Select a payment method below and click Pay to confirm your booking and generate your QR e-ticket."
                : "Your complimentary reservation has been saved in My Bookings."}
            </p>
          </div>

          {paymentMessage ? (
            <div
              role="alert"
              className="rounded-md border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-4 py-3 text-xs font-medium text-[var(--primary-hover)]"
            >
              {paymentMessage}
            </div>
          ) : null}
        </div>

        <div className="mt-6 space-y-3">
          {isPaidBooking ? (
            <RazorpayCheckout
              booking={createdBooking}
              eventName={availability?.name}
              amount={createdBooking.totalPrice}
              onStatusChange={({ busy }) => setPaymentBusy(busy)}
              onSuccess={(verifiedResult) => {
                navigate(`/bookings/${createdBooking._id}/confirmation`, {
                  replace: true,
                  state: { verifiedResult }
                });
              }}
              onFailure={({ reason, statusCode }) => {
                setPaymentMessage(reason);
                if (statusCode === 409 || statusCode === 410) {
                  navigate(`/bookings/${createdBooking._id}/payment-failed`, {
                    replace: true,
                    state: { reason }
                  });
                }
              }}
              onDismiss={({ reason }) => setPaymentMessage(reason)}
              className="w-full"
            />
          ) : null}

          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/my-bookings">
              <Button variant="outline" size="md" disabled={paymentBusy}>
                <Ticket className="h-4 w-4" aria-hidden="true" />
                <span>View My Bookings</span>
              </Button>
            </Link>
            <Link to="/">
              <Button variant="ghost" size="md" disabled={paymentBusy}>
                Browse More Events
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Review Your Booking
          </h2>

          <div className="mt-4 space-y-2 border-b border-[var(--border)] pb-4 text-sm">
            <p className="font-semibold text-[var(--text-primary)]">
              {availability?.name}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {availability?.venue}
            </p>
            <p className="text-xs font-medium text-[var(--text-primary)]">
              {showDate} &bull; {showTime}
            </p>
          </div>

          <ul className="mt-4 space-y-2.5 text-sm">
            {selections.map((item) => (
              <li
                key={item.categoryName}
                className="flex items-center justify-between"
              >
                <span className="text-[var(--text-secondary)]">
                  {item.label || item.categoryName} &times; {item.quantity}
                </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {formatEventPrice(item.subtotal)}
                </span>
              </li>
            ))}
          </ul>

          {selectedSeats.length > 0 ? (
            <div className="mt-4 border-t border-[var(--border)] pt-3 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                Selected Seats:{" "}
              </span>
              <span className="font-bold text-[var(--primary)]">
                {selectedSeats.join(", ")}
              </span>
            </div>
          ) : null}
        </div>

        {submitError ? (
          <div
            role="alert"
            className="rounded-md border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-4 py-3 text-xs font-medium text-[var(--primary-hover)]"
          >
            {submitError}
          </div>
        ) : null}
      </div>

      <div className="space-y-4 lg:col-span-5">
        <PriceSummary
          priceBreakdown={priceBreakdown}
          totalTickets={totalTickets}
        />

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            variant="outline"
            size="md"
            disabled={submitting}
            onClick={onBack}
            className="sm:w-1/3"
          >
            Back
          </Button>
          <Button
            variant="primary"
            size="md"
            loading={submitting}
            onClick={onConfirmReservation}
            className="flex-1"
          >
            Proceed to Checkout
          </Button>
        </div>
      </div>
    </div>
  );
}

export default BookingReview;
