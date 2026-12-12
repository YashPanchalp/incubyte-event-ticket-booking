import { useState } from "react";
import { CalendarDays, Clock, Download, MapPin, QrCode, Ticket } from "lucide-react";
import Button from "../common/Button.jsx";
import { downloadTicketPdf, extractPaymentError } from "../../services/paymentService.js";
import { formatEventPrice, formatShortEventDate } from "../../utils/eventHelpers.js";

function TicketCard({ ticket, payment }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  if (!ticket) {
    return null;
  }

  const eventInfo = ticket.event || {};
  const bookingId = ticket.bookingId || ticket._id;

  const handleDownloadPdf = async () => {
    if (!bookingId || downloading) return;
    setDownloadError("");
    setDownloading(true);
    try {
      await downloadTicketPdf(bookingId, ticket.ticketNumber || "stagepass-ticket");
    } catch (error) {
      setDownloadError(extractPaymentError(error));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
      {/* Dark Navy Ticket Header matching Featured Navy #2C314A */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#2C314A] px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <Ticket className="h-5 w-5 text-[#E84D68]" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
              Official E-Ticket
            </p>
            <p className="font-mono text-sm font-bold tracking-wide">
              {ticket.ticketNumber}
            </p>
          </div>
        </div>

        <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
          Confirmed Pass
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-12 sm:p-6">
        <div className="space-y-4 sm:col-span-8">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {eventInfo.name || "Event Ticket"}
            </h2>
            {eventInfo.venue ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{eventInfo.venue}</span>
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--text-primary)]">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--background)] px-2.5 py-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              {ticket.showDate || formatShortEventDate(eventInfo.dateTime)}
            </span>
            {ticket.showTime ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--background)] px-2.5 py-1.5">
                <Clock className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                {ticket.showTime}
              </span>
            ) : null}
          </div>

          <div className="space-y-1.5 border-t border-dashed border-[var(--border)] pt-3 text-xs">
            {Array.isArray(ticket.ticketSelections) &&
            ticket.ticketSelections.length > 0 ? (
              ticket.ticketSelections.map((sel) => (
                <div
                  key={sel.categoryName}
                  className="flex items-center justify-between text-[var(--text-primary)]"
                >
                  <span>
                    {sel.label || sel.categoryName} &times; {sel.quantity}
                  </span>
                  <span className="font-semibold">
                    {formatEventPrice(sel.subtotal)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-[var(--text-primary)]">
                Quantity: {ticket.tickets}{" "}
                {ticket.tickets === 1 ? "Ticket" : "Tickets"}
              </p>
            )}

            {ticket.selectedSeats?.length > 0 ? (
              <p className="pt-1 font-semibold text-[var(--primary)]">
                Assigned Seats: {ticket.selectedSeats.join(", ")}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
            <div>
              <span className="text-[var(--text-secondary)]">Amount Paid: </span>
              <span className="text-sm font-bold text-[var(--text-primary)]">
                {formatEventPrice(ticket.totalPrice)}
              </span>
              {payment?.razorpayPaymentId ? (
                <p className="mt-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                  Ref: {payment.razorpayPaymentId}
                </p>
              ) : null}
            </div>

            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={downloading}
              onClick={handleDownloadPdf}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download PDF Ticket</span>
            </Button>
          </div>

          {downloadError ? (
            <p role="alert" className="text-xs font-medium text-[var(--primary-hover)]">
              {downloadError}
            </p>
          ) : null}
        </div>

        {/* QR Pass Box */}
        <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--background)]/60 p-4 text-center sm:col-span-4">
          {ticket.qrCodeData ? (
            <img
              src={ticket.qrCodeData}
              alt={`QR Code for ticket ${ticket.ticketNumber}`}
              className="h-36 w-36 rounded-md bg-white p-1.5 shadow-xs"
            />
          ) : (
            <div className="flex h-36 w-36 items-center justify-center rounded-md bg-white text-[var(--text-secondary)]">
              <QrCode className="h-12 w-12" aria-hidden="true" />
            </div>
          )}
          <p className="mt-2.5 text-[11px] font-semibold text-[var(--text-primary)]">
            Scan at Venue Entry
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
            {ticket.ticketNumber}
          </p>
        </div>
      </div>
    </div>
  );
}

export default TicketCard;
