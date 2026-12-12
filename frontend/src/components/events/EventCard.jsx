import Button from "../common/Button";

const CATEGORY_GRADIENTS = {
  concert: "from-[#2C314A] to-[#6B2D5C]",
  conference: "from-[#1E293B] to-[#0F4C81]",
  sports: "from-[#1B4332] to-[#2D6A4F]",
  theatre: "from-[#4A1C24] to-[#8C2F39]"
};

const formatEventDate = (dateValue) => {
  if (!dateValue) return "Date TBA";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "Date TBA";

  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const formatPrice = (price) => {
  if (price === 0) return "Free";
  return `₹${Number(price).toLocaleString("en-IN")}`;
};

function EventCard({ event, onSelect, onBook, className = "" }) {
  const {
    eventCode,
    name,
    venue,
    category,
    dateTime,
    ticketPrice,
    seatsAvailable
  } = event;

  const isSoldOut = seatsAvailable === 0;
  const headerGradient =
    CATEGORY_GRADIENTS[category] || "from-[var(--premiere)] to-slate-700";

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${className}`}
    >
      <div
        onClick={() => onSelect?.(event)}
        role={onSelect ? "button" : undefined}
        tabIndex={onSelect ? 0 : undefined}
        onKeyDown={(e) => {
          if (onSelect && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onSelect(event);
          }
        }}
        className={`relative flex h-36 flex-col justify-between bg-gradient-to-br p-4 text-white ${headerGradient} ${
          onSelect ? "cursor-pointer" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded bg-white/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-xs">
            {category}
          </span>
          <span className="rounded bg-black/30 px-2 py-0.5 font-mono text-[11px] text-white/90">
            {eventCode}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-white/90">
            {formatEventDate(dateTime)}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isSoldOut
                ? "bg-red-500/90 text-white"
                : "bg-[var(--success)] text-white"
            }`}
          >
            {isSoldOut ? "Sold Out" : `${seatsAvailable} seats`}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="line-clamp-2 text-base font-bold text-[var(--text-primary)]">
            {name}
          </h3>
          <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">
            {venue}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
          <div>
            <p className="text-[11px] text-[var(--text-secondary)]">Price</p>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              {formatPrice(ticketPrice)}
            </p>
          </div>

          <Button
            size="sm"
            variant="primary"
            disabled={isSoldOut}
            onClick={() => onBook?.(event)}
          >
            {isSoldOut ? "Sold Out" : "Book Now"}
          </Button>
        </div>
      </div>
    </article>
  );
}

export default EventCard;
