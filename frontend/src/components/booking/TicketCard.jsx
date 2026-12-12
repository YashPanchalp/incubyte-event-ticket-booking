import { CalendarDays, Clock, MapPin, Ticket } from "lucide-react";
import TicketQRCode from "./TicketQRCode.jsx";
import { formatEventPrice, formatShortEventDate } from "../../utils/eventHelpers.js";

function TicketCard({ ticket, booking }) {
  if (!ticket && !booking) {
    return null;
  }

  const evt = ticket?.event || booking?.event || {};
  const ticketNumber = ticket?.ticketNumber || booking?.ticketNumber;
  const bookingReference =
    ticket?.bookingReference ||
    `BK-${String(booking?._id || ticket?.bookingId || "")
      .slice(-8)
      .toUpperCase()}`;
  const showDate = ticket?.showDate || booking?.showDate;
  const showTime = ticket?.showTime || booking?.showTime;
  const selections = ticket?.ticketSelections || booking?.ticketSelections || [];
  const selectedSeats = ticket?.selectedSeats || booking?.selectedSeats || [];
  const totalTickets = ticket?.tickets ?? booking?.tickets ?? 1;
  const totalAmount = ticket?.totalPrice ?? booking?.totalPrice ?? 0;
  const ticketStatus = ticket?.status || "ACTIVE";

  return (
    <div className="overflow-hidden rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] shadow-xs">
      {/* BookMyShow-inspired #2C314A Navy Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#2C314A] px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <Ticket className="h-5 w-5 text-[#E84D68]" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-300">
              Digital Event Ticket
            </p>
            <p className="font-mono text-sm font-bold tracking-wide">
              {ticketNumber}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#E84D68] px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
            {ticketStatus}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-12 sm:p-6">
        <div className="space-y-4 sm:col-span-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
              Booking Ref: <span className="font-mono text-[#333333]">{bookingReference}</span>
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#333333]">
              {evt.name || "StagePass Event"}
            </h2>
            {evt.venue ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#666666]">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{evt.venue}</span>
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#333333]">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F0F3F9] px-2.5 py-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[#E84D68]" aria-hidden="true" />
              {showDate || formatShortEventDate(evt.dateTime)}
            </span>
            {showTime ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F0F3F9] px-2.5 py-1.5">
                <Clock className="h-3.5 w-3.5 text-[#E84D68]" aria-hidden="true" />
                {showTime}
              </span>
            ) : null}
          </div>

          <div className="space-y-1.5 border-t border-dashed border-[#DDDDDD] pt-3 text-xs">
            {selections.length > 0 ? (
              selections.map((sel) => (
                <div
                  key={sel.categoryName}
                  className="flex items-center justify-between text-[#333333]"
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
              <p className="text-[#333333]">
                Quantity: {totalTickets} {totalTickets === 1 ? "Ticket" : "Tickets"}
              </p>
            )}

            {selectedSeats.length > 0 ? (
              <p className="pt-1 font-semibold text-[#E84D68]">
                Seats: {selectedSeats.join(", ")}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDDDDD] pt-3 text-xs">
            <div>
              <span className="text-[#666666]">Total Amount: </span>
              <span className="text-sm font-bold text-[#333333]">
                {formatEventPrice(totalAmount)}
              </span>
            </div>

            <span className="rounded bg-[#F0F3F9] px-2 py-1 text-[11px] font-medium text-[#666666]">
              Payment: {booking?.paymentMethod || ticket?.paymentMethod || "MOCK"} (
              {booking?.paymentStatus || ticket?.paymentStatus || "SIMULATED"})
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg border border-[#DDDDDD] bg-[#F0F3F9] p-4 text-center sm:col-span-4">
          <TicketQRCode
            qrCode={ticket?.qrCode || ticket?.qrCodeData || booking?.qrCodeData}
            ticketNumber={ticketNumber}
            payload={{ ticketNumber, bookingReference }}
          />
          <p className="mt-2.5 text-[11px] font-semibold text-[#333333]">
            Scan QR at Entry
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-[#666666]">
            {ticketNumber}
          </p>
        </div>
      </div>
    </div>
  );
}

export default TicketCard;
