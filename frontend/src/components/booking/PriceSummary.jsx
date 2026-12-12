import { formatEventPrice } from "../../utils/eventHelpers.js";

function PriceSummary({
  priceBreakdown,
  totalTickets = 0,
  validating = false
}) {
  const subtotal = Number(priceBreakdown?.subtotal ?? 0);
  const convenienceFee = Number(priceBreakdown?.convenienceFee ?? 0);
  const taxAmount = Number(priceBreakdown?.taxAmount ?? 0);
  const total = Number(priceBreakdown?.total ?? 0);

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Booking Summary
        </h3>
        {validating ? (
          <span className="text-[11px] font-medium text-[var(--text-secondary)]">
            Updating...
          </span>
        ) : null}
      </div>

      <dl className="mt-3.5 space-y-2.5 text-sm">
        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <dt>
            Ticket Subtotal ({totalTickets}{" "}
            {totalTickets === 1 ? "Ticket" : "Tickets"})
          </dt>
          <dd className="font-medium text-[var(--text-primary)]">
            {formatEventPrice(subtotal)}
          </dd>
        </div>

        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <dt>Convenience Fee</dt>
          <dd className="font-medium text-[var(--text-primary)]">
            {convenienceFee === 0 ? "₹0" : `₹${convenienceFee.toFixed(2)}`}
          </dd>
        </div>

        <div className="flex items-center justify-between text-[var(--text-secondary)]">
          <dt>Integrated GST (18% on fee)</dt>
          <dd className="font-medium text-[var(--text-primary)]">
            {taxAmount === 0 ? "₹0" : `₹${taxAmount.toFixed(2)}`}
          </dd>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-base font-bold text-[var(--text-primary)]">
          <dt>Amount Payable</dt>
          <dd>{total === 0 ? "Free" : `₹${total.toFixed(2)}`}</dd>
        </div>
      </dl>
    </div>
  );
}

export default PriceSummary;
