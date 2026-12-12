import { useState } from "react";
import { CheckCircle2, Download, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../common/Button.jsx";
import TicketCard from "./TicketCard.jsx";
import {
  downloadTicketPdfWithJsPdf,
  extractTicketError
} from "../../services/ticketService.js";
import { formatEventPrice } from "../../utils/eventHelpers.js";

function BookingConfirmation({ booking, ticket }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  if (!booking && !ticket) {
    return null;
  }

  const bookingReference =
    ticket?.bookingReference ||
    `BK-${String(booking?._id || ticket?.bookingId || "")
      .slice(-8)
      .toUpperCase()}`;

  const totalAmount = booking?.totalPrice ?? ticket?.totalPrice ?? 0;

  const handleDownloadTicket = async () => {
    if (downloading) return;
    setDownloadError("");
    setDownloading(true);

    try {
      await downloadTicketPdfWithJsPdf({
        booking,
        ticket,
        event: ticket?.event || booking?.event
      });
    } catch (error) {
      setDownloadError(extractTicketError(error));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Confirmation Indicator Card */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex items-start gap-3.5">
          <CheckCircle2
            className="mt-0.5 h-8 w-8 shrink-0 text-[#159447]"
            aria-hidden="true"
          />
          <div>
            <span className="inline-block rounded-full bg-[#159447]/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#159447]">
              {booking?.bookingStatus || "CONFIRMED"}
            </span>
            <h1 className="mt-1.5 text-xl font-bold text-[#333333]">
              Booking Confirmed!
            </h1>
            <p className="mt-1 text-xs text-[#666666]">
              Booking Reference:{" "}
              <span className="font-mono font-semibold text-[#333333]">
                {bookingReference}
              </span>
            </p>
            <p className="mt-1 text-[11px] text-[#666666]">
              Simulated confirmation ({booking?.paymentMethod || "MOCK"} /{" "}
              {booking?.paymentStatus || "SIMULATED"}) &mdash; no real money was charged.
            </p>
          </div>
        </div>

        <div className="rounded-lg bg-[#F0F3F9] px-4 py-2.5 text-right text-xs">
          <p className="text-[#666666]">Booking Total</p>
          <p className="text-base font-bold text-[#333333]">
            {formatEventPrice(totalAmount)}
          </p>
        </div>
      </div>

      {/* Digital Ticket & QR */}
      <TicketCard booking={booking} ticket={ticket} />

      {downloadError ? (
        <p role="alert" className="text-xs font-medium text-[#E84D68]">
          {downloadError}
        </p>
      ) : null}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="primary"
          size="md"
          loading={downloading}
          onClick={handleDownloadTicket}
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Download Ticket (PDF)</span>
        </Button>

        <Link to="/my-bookings">
          <Button variant="outline" size="md">
            <Ticket className="h-4 w-4" aria-hidden="true" />
            <span>View My Bookings</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default BookingConfirmation;
