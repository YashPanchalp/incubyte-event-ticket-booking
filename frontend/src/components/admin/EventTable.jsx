import { Archive, Edit3, Trash2 } from "lucide-react";
import Button from "../common/Button.jsx";
import { formatEventPrice, formatShortEventDate } from "../../utils/eventHelpers.js";

const STATUS_BADGE = {
  published: "bg-[#159447]/15 text-[#159447]",
  draft: "bg-amber-100 text-amber-800",
  archived: "bg-[#F5F5F5] text-[#666666]"
};

function EventTable({
  events = [],
  busyId = null,
  onEdit,
  onArchive,
  onDelete
}) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#DDDDDD] bg-[#FFFFFF] p-8 text-center text-sm text-[#666666]">
        No events match the selected filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#DDDDDD] bg-[#FFFFFF] shadow-xs">
      <table className="min-w-full divide-y divide-[#DDDDDD] text-left text-xs">
        <thead className="bg-[#F5F5F5] text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
          <tr>
            <th className="px-4 py-3">Event</th>
            <th className="px-4 py-3">Category &amp; Mode</th>
            <th className="px-4 py-3">Date &amp; Venue</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Inventory</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DDDDDD]">
          {events.map((evt) => {
            const statusKey = evt.status || "published";
            const isBusy = busyId === evt._id;

            return (
              <tr key={evt._id} className="hover:bg-[#F0F3F9]/40">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {evt.posterUrl ? (
                      <img
                        src={evt.posterUrl}
                        alt={evt.name}
                        loading="lazy"
                        decoding="async"
                        className="h-11 w-9 shrink-0 rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-9 shrink-0 items-center justify-center rounded bg-[#2C314A] text-[10px] font-bold text-white">
                        {evt.eventCode?.slice(0, 3) || "EVT"}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#333333]">
                        {evt.name}
                      </p>
                      <p className="font-mono text-[11px] text-[#666666]">
                        {evt.eventCode}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3 capitalize text-[#333333]">
                  <p className="font-medium">{evt.category}</p>
                  <p className="text-[11px] text-[#666666]">
                    {evt.bookingType || "general"} (max {evt.maxTicketsPerBooking || 10})
                  </p>
                </td>

                <td className="px-4 py-3 text-[#666666]">
                  <p className="font-medium text-[#333333]">
                    {formatShortEventDate(evt.dateTime)}
                  </p>
                  <p className="max-w-[200px] truncate">{evt.venue}</p>
                </td>

                <td className="px-4 py-3 font-semibold text-[#333333]">
                  {formatEventPrice(evt.ticketPrice)}
                </td>

                <td className="px-4 py-3">
                  <span className="font-semibold text-[#333333]">
                    {evt.seatsAvailable}
                  </span>{" "}
                  <span className="text-[#666666]">seats</span>
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      STATUS_BADGE[statusKey] || STATUS_BADGE.published
                    }`}
                  >
                    {statusKey}
                  </span>
                </td>

                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onEdit?.(evt)}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>

                    {statusKey !== "archived" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => onArchive?.(evt)}
                        title="Archive event"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    ) : null}

                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => onDelete?.(evt)}
                      title="Delete event"
                      className="text-[#E84D68] hover:text-[#D93D59]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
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

export default EventTable;
