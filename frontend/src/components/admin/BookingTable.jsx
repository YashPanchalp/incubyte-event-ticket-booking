import { Ban, Eye } from "lucide-react";
import Button from "../common/Button.jsx";
import { formatEventPrice, formatShortEventDate } from "../../utils/eventHelpers.js";

function BookingTable({
  bookings = [],
  cancellingId = null,
  onViewDetails,
  onCancelBooking
}) {
  if (bookings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#DDDDDD] bg-[#FFFFFF] p-8 text-center text-sm text-[#666666]">
        No bookings found for the selected filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] shadow-xs">
      <table className="min-w-full divide-y divide-[#DDDDDD] text-left text-xs">
        <thead className="bg-[#F5F5F5] text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
          <tr>
            <th className="px-4 py-3">Booking &amp; Ticket</th>
            <th className="px-4 py-3">Customer</th>
            <th className="px-4 py-3">Event</th>
            <th className="px-4 py-3">Tickets</th>
            <th className="px-4 py-3">Simulated Value</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DDDDDD]">
          {bookings.map((bk) => {
            const evt = bk.event || {};
            const customer = bk.user || {};
            const ticketNumber = bk.ticket?.ticketNumber || bk.ticketNumber;
            const isConfirmed = bk.status === "confirmed";
            const isUpcoming =
              evt.dateTime && new Date(evt.dateTime) > new Date();

            return (
              <tr key={bk._id} className="hover:bg-[#F0F3F9]/40">
                <td className="px-4 py-3">
                  <p className="font-mono font-semibold text-[#333333]">
                    BK-{String(bk._id).slice(-8).toUpperCase()}
                  </p>
                  {ticketNumber ? (
                    <span className="mt-0.5 inline-block rounded bg-[#2C314A] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      {ticketNumber}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#666666]">No ticket yet</span>
                  )}
                </td>

                <td className="px-4 py-3">
                  <p className="font-semibold text-[#333333]">
                    {customer.name || "Unknown"}
                  </p>
                  <p className="text-[11px] text-[#666666]">
                    {customer.email || ""}
                  </p>
                </td>

                <td className="px-4 py-3">
                  <p className="max-w-[200px] truncate font-medium text-[#333333]">
                    {evt.name || "Removed Event"}
                  </p>
                  <p className="text-[11px] text-[#666666]">
                    {bk.showDate || formatShortEventDate(evt.dateTime)}
                  </p>
                </td>

                <td className="px-4 py-3 text-[#333333]">
                  <span className="font-semibold">{bk.tickets}</span>
                  {bk.selectedSeats?.length > 0 ? (
                    <p className="text-[10px] text-[#E84D68]">
                      {bk.selectedSeats.join(", ")}
                    </p>
                  ) : null}
                </td>

                <td className="px-4 py-3">
                  <p className="font-semibold text-[#333333]">
                    {formatEventPrice(bk.totalPrice)}
                  </p>
                  <p className="text-[10px] text-[#666666]">
                    {bk.paymentMethod || "MOCK"} / {bk.paymentStatus || "SIMULATED"}
                  </p>
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                      bk.reservationState === "pending" && isConfirmed
                        ? "bg-amber-100 text-amber-800"
                        : isConfirmed
                          ? "bg-[#159447]/15 text-[#159447]"
                          : "bg-[#F5F5F5] text-[#666666]"
                    }`}
                  >
                    {bk.reservationState === "expired"
                      ? "EXPIRED"
                      : bk.reservationState === "pending" && isConfirmed
                        ? "PENDING HOLD"
                        : bk.status}
                  </span>
                </td>

                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onViewDetails?.(bk)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Details</span>
                    </Button>

                    {isConfirmed && isUpcoming ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={cancellingId === bk._id}
                        onClick={() => onCancelBooking?.(bk)}
                        className="text-[#E84D68] hover:text-[#D93D59]"
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default BookingTable;
