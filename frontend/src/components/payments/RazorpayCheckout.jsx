import { useCallback, useRef, useState } from "react";
import { Building2, CreditCard, Lock, Smartphone, Wallet } from "lucide-react";
import Button from "../common/Button.jsx";
import {
  completeDirectCheckout,
  extractPaymentError
} from "../../services/paymentService.js";
import { formatEventPrice } from "../../utils/eventHelpers.js";

const PAYMENT_METHODS = [
  {
    id: "upi",
    label: "UPI",
    subtitle: "Google Pay, PhonePe, Paytm, BHIM",
    icon: Smartphone
  },
  {
    id: "card",
    label: "Credit / Debit Card",
    subtitle: "Visa, Mastercard, RuPay",
    icon: CreditCard
  },
  {
    id: "netbanking",
    label: "Net Banking",
    subtitle: "HDFC, ICICI, SBI, Axis & other banks",
    icon: Building2
  },
  {
    id: "wallet",
    label: "Mobile Wallets",
    subtitle: "Amazon Pay, Mobikwik, Freecharge",
    icon: Wallet
  }
];

function RazorpayCheckout({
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

  const handlePayNow = async () => {
    if (!bookingId || inFlightRef.current || disabled) {
      return;
    }

    updateBusy(true, "Completing payment & generating ticket...");

    try {
      const result = await completeDirectCheckout({
        bookingId,
        method: selectedMethod
      });
      updateBusy(false, "");
      onSuccess?.(result);
    } catch (error) {
      const reason = extractPaymentError(error);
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
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Payment method"
          value={selectedMethod}
          disabled={busy || disabled}
          onChange={(e) => setSelectedMethod(e.target.value)}
          className="h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
        >
          {PAYMENT_METHODS.map((method) => (
            <option key={method.id} value={method.id}>
              {method.label}
            </option>
          ))}
        </select>

        <Button
          type="button"
          variant="primary"
          size={size}
          loading={busy}
          disabled={disabled || busy || !bookingId}
          onClick={handlePayNow}
          className={className}
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{busy ? "Paying..." : buttonLabel || "Pay Now"}</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Select Payment Method
        </p>
        <div
          role="radiogroup"
          aria-label="Payment Method"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        >
          {PAYMENT_METHODS.map((method) => {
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
                    ? "border-[var(--primary)] bg-[var(--primary)]/5 ring-1 ring-[var(--primary)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)]/60"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                    isSelected
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--background)] text-[var(--text-secondary)]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[var(--text-primary)]">
                    {method.label}
                  </span>
                  <span className="block truncate text-[11px] text-[var(--text-secondary)]">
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
        onClick={handlePayNow}
        className={`w-full ${className}`}
      >
        <Lock className="h-4 w-4" aria-hidden="true" />
        <span>
          {busy
            ? "Processing Payment..."
            : buttonLabel || `Pay ${formatEventPrice(displayAmount)} Now`}
        </span>
      </Button>
    </div>
  );
}

export default RazorpayCheckout;
