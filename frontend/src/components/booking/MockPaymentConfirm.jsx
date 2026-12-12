import { useCallback, useRef, useState } from "react";
import { CheckCircle2, Smartphone, CreditCard, Building2, Wallet } from "lucide-react";
import Button from "../common/Button.jsx";
import {
  confirmBooking,
  extractTicketError
} from "../../services/ticketService.js";
import { formatEventPrice } from "../../utils/eventHelpers.js";

const SIMULATED_METHODS = [
  {
    id: "upi",
    label: "UPI (Mock)",
    subtitle: "Simulated instant confirmation",
    icon: Smartphone
  },
  {
    id: "card",
    label: "Card (Mock)",
    subtitle: "Simulated card confirmation",
    icon: CreditCard
  },
  {
    id: "netbanking",
    label: "Net Banking (Mock)",
    subtitle: "Simulated bank confirmation",
    icon: Building2
  },
  {
    id: "wallet",
    label: "Wallet (Mock)",
    subtitle: "Simulated wallet confirmation",
    icon: Wallet
  }
];

function MockPaymentConfirm({
  booking,
  amount,
  disabled = false,
  compact = false,
  buttonLabel,
  size = "md",
  className = "",
  onSuccess,
  onFailure,
  onStatusChange
}) {
  const [selectedMethod, setSelectedMethod] = useState("upi");
  const [busy, setBusy] = useState(false);
  const inFlightRef = useRef(false);

  const bookingId = booking?._id || booking?.bookingId;
  const displayAmount = amount ?? booking?.totalPrice ?? 0;

  const updateBusy = useCallback(
    (nextBusy, label = "") => {
      setBusy(nextBusy);
      inFlightRef.current = nextBusy;
      onStatusChange?.({ busy: nextBusy, label });
    },
    [onStatusChange]
  );

  const handleConfirmBooking = async () => {
    if (!bookingId || inFlightRef.current || disabled) {
      return;
    }

    updateBusy(true, "Confirming booking & generating QR ticket...");

    try {
      const result = await confirmBooking(bookingId);
      updateBusy(false, "");
      onSuccess?.(result);
    } catch (error) {
      const reason = extractTicketError(error);
      updateBusy(false, "");
      onFailure?.({
        bookingId,
        reason,
        statusCode: error?.response?.status
      });
    }
  };

  if (compact) {
    return (
      <Button
        type="button"
        variant="primary"
        size={size}
        loading={busy}
        disabled={disabled || busy || !bookingId}
        onClick={handleConfirmBooking}
        className={className}
      >
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{busy ? "Confirming..." : buttonLabel || "Confirm Booking"}</span>
      </Button>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#666666]">
          Select Confirmation Mode (Simulated — No Real Charge)
        </p>
        <div
          role="radiogroup"
          aria-label="Simulated Payment Method"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        >
          {SIMULATED_METHODS.map((method) => {
            const Icon = method.icon;
            const isSelected = selectedMethod === method.id;

            return (
              <button
                key={method.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={busy || disabled}
                onClick={() => setSelectedMethod(method.id)}
                className={`flex items-start gap-3 rounded-lg border p-3 text-left transition ${
                  isSelected
                    ? "border-[#E84D68] bg-[#E84D68]/5 ring-1 ring-[#E84D68]"
                    : "border-[#DDDDDD] bg-[#FFFFFF] hover:border-[#E84D68]/60"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                    isSelected
                      ? "bg-[#E84D68] text-white"
                      : "bg-[#F0F3F9] text-[#666666]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#333333]">
                    {method.label}
                  </span>
                  <span className="block truncate text-[11px] text-[#666666]">
                    {method.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Button
        type="button"
        variant="primary"
        size={size}
        loading={busy}
        disabled={disabled || busy || !bookingId}
        onClick={handleConfirmBooking}
        className={`w-full ${className}`}
      >
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        <span>
          {busy
            ? "Confirming Booking..."
            : buttonLabel ||
              `Confirm Booking (${formatEventPrice(displayAmount)} Simulated)`}
        </span>
      </Button>
      <p className="text-center text-[11px] text-[#666666]">
        Payment Method: MOCK &bull; Payment Status: SIMULATED &bull; No real payment is processed
      </p>
    </div>
  );
}

export default MockPaymentConfirm;
