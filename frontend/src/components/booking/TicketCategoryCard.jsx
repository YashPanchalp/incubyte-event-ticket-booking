import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import TicketQuantitySelector from "./TicketQuantitySelector.jsx";
import { formatEventPrice } from "../../utils/eventHelpers.js";

function TicketCategoryCard({
  category,
  quantity = 0,
  remainingGlobalAllowance = 10,
  onQuantityChange
}) {
  const [expanded, setExpanded] = useState(false);

  const seatsAvailable = Number(category.seatsAvailable ?? 0);
  const isFastFilling = seatsAvailable > 0 && seatsAvailable <= 10;

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs transition hover:border-[var(--text-secondary)]/45">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)] sm:text-[15px]">
            {category.label || category.name}
          </h3>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <span>{formatEventPrice(category.price)}</span>
            {isFastFilling ? (
              <span className="text-xs font-medium text-[var(--primary)]">
                | Fast Filling
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:text-[var(--primary-hover)]"
          >
            <span>Know more</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <TicketQuantitySelector
          quantity={quantity}
          maxAvailable={seatsAvailable}
          remainingGlobalAllowance={remainingGlobalAllowance}
          onChange={(nextQty) => onQuantityChange(category.name, nextQty)}
        />
      </div>

      {expanded ? (
        <div className="mt-3 border-t border-[var(--border)] pt-2.5 text-xs text-[var(--text-secondary)]">
          <p>{category.description || "Standard ticket entry pass."}</p>
          <p className="mt-1 font-medium">
            {seatsAvailable > 0
              ? `${seatsAvailable} seats remaining in this category`
              : "Sold out"}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default TicketCategoryCard;
