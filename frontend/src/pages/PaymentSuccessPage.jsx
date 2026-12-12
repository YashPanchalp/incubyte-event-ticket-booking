import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, Ticket } from "lucide-react";
import Button from "../components/common/Button.jsx";
import Loader from "../components/common/Loader.jsx";
import TicketCard from "../components/payments/TicketCard.jsx";
import {
  extractPaymentError,
  getPaymentStatusByBooking
} from "../services/paymentService.js";
import { formatEventPrice } from "../utils/eventHelpers.js";

function PaymentSuccessPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const initialData = location.state?.verifiedResult || null;

  const [details, setDetails] = useState(initialData);
  const [loading, setLoading] = useState(!initialData);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!bookingId) return undefined;
    const controller = new AbortController();

    const syncPaymentDetails = async () => {
      try {
        const result = await getPaymentStatusByBooking(bookingId, controller.signal);
        if (!controller.signal.aborted) {
          setDetails(result);
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") {
          return;
        }
        if (!initialData) {
          setErrorMessage(extractPaymentError(error));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    syncPaymentDetails();
    return () => controller.abort();
  }, [bookingId, initialData]);

  if (loading) {
    return <Loader fullPage label="Loading your confirmed ticket..." />;
  }

  if (errorMessage) {
    return (
      <section className="app-container py-10">
        <div className="mx-auto max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] p-7 text-center">
          <p className="text-sm font-medium text-[var(--primary-hover)]">
            {errorMessage}
          </p>
          <div className="mt-5">
            <Link to="/my-bookings">
              <Button variant="primary" size="sm">
                Go to My Bookings
              </Button>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const booking = details?.booking;
  const payment = details?.payment;
  const ticket = details?.ticket;

  return (
    <section className="app-container py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Confirmation Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xs">
          <div className="flex items-start gap-3.5">
            <CheckCircle2
              className="mt-0.5 h-8 w-8 shrink-0 text-[var(--success)]"
              aria-hidden="true"
            />
            <div>
              <span className="inline-block rounded-full bg-[var(--success)]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[var(--success)]">
                Payment Successful
              </span>
              <h1 className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
                Booking Confirmed!
              </h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Booking ID:{" "}
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {booking?._id || bookingId}
                </span>
              </p>
            </div>
          </div>

          {payment ? (
            <div className="rounded-lg bg-[var(--background)] px-4 py-2.5 text-right text-xs">
              <p className="text-[var(--text-secondary)]">Total Paid</p>
              <p className="text-base font-bold text-[var(--text-primary)]">
                {formatEventPrice(payment.amountInr ?? booking?.totalPrice)}
              </p>
              <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                Order: {payment.razorpayOrderId}
              </p>
            </div>
          ) : null}
        </div>

        {/* E-Ticket with QR & PDF Download */}
        {ticket ? (
          <TicketCard ticket={ticket} payment={payment} />
        ) : (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
            Ticket generation is pending payment capture confirmation.
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
          <Link to="/my-bookings">
            <Button variant="primary" size="md">
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>View My Bookings</span>
            </Button>
          </Link>
          <Link to="/">
            <Button variant="outline" size="md">
              Browse More Events
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default PaymentSuccessPage;
