import { Minus, Plus } from "lucide-react";

function TicketQuantitySelector({
  quantity = 0,
  maxAvailable = 0,
  remainingGlobalAllowance = 10,
  onChange
}) {
  const isSoldOut = maxAvailable <= 0;
  const canIncrement =
    !isSoldOut &&
    quantity < maxAvailable &&
    remainingGlobalAllowance > 0;

  if (isSoldOut) {
    return (
      <span className="inline-flex h-8 items-center rounded-[4px] border border-[var(--border)] bg-[var(--navigation)] px-4 text-xs font-semibold text-[var(--text-secondary)]">
        Sold Out
      </span>
    );
  }

  if (quantity === 0) {
    return (
      <button
        type="button"
        disabled={!canIncrement}
        onClick={() => onChange(1)}
        className="inline-flex h-8 min-w-[74px] items-center justify-center rounded-[4px] border border-[var(--primary)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--primary)] transition hover:bg-[var(--primary)] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        Add
      </button>
    );
  }

  return (
    <div className="inline-flex h-8 items-center rounded-[4px] border border-[var(--primary)] bg-[var(--primary)]/5">
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        aria-label="Decrease ticket quantity"
        className="flex h-full w-8 items-center justify-center text-[var(--primary)] transition hover:bg-[var(--primary)]/15"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span className="min-w-[28px] text-center text-xs font-bold text-[var(--text-primary)]">
        {quantity}
      </span>
      <button
        type="button"
        disabled={!canIncrement}
        onClick={() => onChange(quantity + 1)}
        aria-label="Increase ticket quantity"
        className="flex h-full w-8 items-center justify-center text-[var(--primary)] transition hover:bg-[var(--primary)]/15 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export default TicketQuantitySelector;
