import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, RotateCcw } from "lucide-react";
import Button from "../components/common/Button.jsx";
import Loader from "../components/common/Loader.jsx";
import RazorpayCheckout from "../components/payments/RazorpayCheckout.jsx";
import {
  extractPaymentError,
  getPaymentStatusByBooking
} from "../services/paymentService.js";
import { formatEventPrice } from "../utils/eventHelpers.js";

function PaymentFailurePage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateReason = location.state?.reason || "";
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(Boolean(bookingId));
  const [errorMessage, setErrorMessage] = useState("");
  const [retryFeedback, setRetryFeedback] = useState(stateReason);

  useEffect(() => {
    if (!bookingId) return undefined;
    const controller = new AbortController();

    const fetchBookingStatus = async () => {
      try {
        const data = await getPaymentStatusByBooking(bookingId, controller.signal);
        if (!controller.signal.aborted) {
          setDetails(data);
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") return;
        setErrorMessage(extractPaymentError(error));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchBookingStatus();
    return () => controller.abort();
  }, [bookingId]);

  if (loading) {
    return <Loader fullPage label="Checking reservation status..." />;
  }

  const booking = details?.booking;
  const payment = details?.payment;
  const isRefundPending = payment?.reconciliationStatus === "late_payment_refund_required";
  const canRetry =
    booking &&
    booking.status === "confirmed" &&
    booking.reservationState === "pending" &&
    booking.paymentStatus !== "paid";

  return (
    <section className="app-container py-10">
      <div className="mx-auto max-w-xl rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs sm:p-8">
        <div className="flex items-start gap-3.5 border-b border-[var(--border)] pb-5">
          <AlertTriangle
            className="mt-0.5 h-8 w-8 shrink-0 text-[var(--primary)]"
            aria-hidden="true"
          />
          <div>
            <span className="inline-block rounded-full bg-[var(--primary)]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[var(--primary-hover)]">
              {isRefundPending ? "Hold Expired — Reconciliation" : "Payment Incomplete"}
            </span>
            <h1 className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
              {isRefundPending
                ? "Reservation Expired Before Payment Completion"
                : "Payment Could Not Be Completed"}
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {retryFeedback ||
                payment?.failureReason ||
                errorMessage ||
                "Your payment was cancelled or declined."}
            </p>
          </div>
        </div>

        {booking ? (
          <div className="mt-5 space-y-2 rounded-lg border border-[var(--border)] bg-[var(--background)]/60 p-4 text-xs">
            <p className="font-bold text-[var(--text-primary)]">
              {booking.event?.name || "Event Reservation"}
            </p>
            <p className="text-[var(--text-secondary)]">
              Booking ID: <span className="font-mono">{booking._id}</span>
            </p>
            <p className="font-semibold text-[var(--text-primary)]">
              Amount: {formatEventPrice(booking.totalPrice)} &bull; Status:{" "}
              <span className="uppercase">{booking.reservationState}</span>
            </p>
          </div>
        ) : null}

        <div className="mt-6 space-y-3">
          {canRetry ? (
            <RazorpayCheckout
              booking={booking}
              eventName={booking.event?.name}
              buttonLabel="Retry Payment Now"
              onSuccess={(verified) =>
                navigate(`/bookings/${booking._id}/confirmation`, {
                  replace: true,
                  state: { verifiedResult: verified }
                })
              }
              onFailure={({ reason }) => setRetryFeedback(reason)}
              onDismiss={({ reason }) => setRetryFeedback(reason)}
            />
          ) : null}

          <div className="flex flex-wrap gap-3 pt-1">
            {booking?.event?._id ? (
              <Link to={`/events/${booking.event._id}/book`}>
                <Button variant="outline" size="sm">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start New Booking</span>
                </Button>
              </Link>
            ) : null}
            <Link to="/my-bookings">
              <Button variant="outline" size="sm">
                View My Bookings
              </Button>
            </Link>
            <Link to="/">
              <Button variant="ghost" size="sm">
                Browse Events
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PaymentFailurePage;
