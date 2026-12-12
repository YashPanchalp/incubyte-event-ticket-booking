import { useEffect, useRef, useState } from "react";
import Button from "../common/Button.jsx";
import useAuth from "../../hooks/useAuth.js";
import { extractAuthError } from "../../services/authService.js";

const OTP_LENGTH = 6;

function OTPVerification({
  countryCode,
  phoneNumber,
  initialCooldown = 30,
  onSuccess,
  onChangeNumber
}) {
  const { verifyOtp, sendOtp } = useAuth();

  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [cooldown, setCooldown] = useState(initialCooldown);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleDigitChange = (index, rawValue) => {
    const clean = rawValue.replace(/\D/g, "");
    setErrorMessage("");

    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, OTP_LENGTH).split("");
      setDigits((prev) => {
        const next = [...prev];
        pasted.forEach((char, offset) => {
          if (index + offset < OTP_LENGTH) {
            next[index + offset] = char;
          }
        });
        return next;
      });
      const focusIdx = Math.min(index + pasted.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const otpCode = digits.join("");

  const handleVerify = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (otpCode.length !== OTP_LENGTH) {
      setErrorMessage("Please enter the complete 6-digit OTP.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await verifyOtp({
        countryCode,
        phoneNumber,
        otp: otpCode
      });
      onSuccess?.(result);
    } catch (error) {
      setErrorMessage(extractAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) {
      return;
    }

    setErrorMessage("");
    setStatusMessage("");
    setResending(true);

    try {
      const result = await sendOtp({ countryCode, phoneNumber });
      setCooldown(result?.resendAfterSeconds || 30);
      setDigits(Array(OTP_LENGTH).fill(""));
      setStatusMessage("A new 6-digit OTP has been sent.");
      inputRefs.current[0]?.focus();
    } catch (error) {
      setErrorMessage(extractAuthError(error));
    } finally {
      setResending(false);
    }
  };

  return (
    <div>
      <div className="mb-5 text-center">
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Verify your Mobile Number
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Enter the 6-digit OTP sent to{" "}
          <span className="font-semibold text-[var(--text-primary)]">
            {countryCode} {phoneNumber}
          </span>
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mb-4 rounded-[4px] border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-2 text-center text-xs font-medium text-[var(--primary-hover)]"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="mb-4 rounded-[4px] border border-[var(--success)]/30 bg-[var(--success)]/10 px-3 py-2 text-center text-xs font-medium text-[var(--success)]"
        >
          {statusMessage}
        </div>
      ) : null}

      <form onSubmit={handleVerify}>
        <div
          role="group"
          aria-label="6-digit OTP code"
          className="mb-5 flex justify-center gap-2 sm:gap-2.5"
        >
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={OTP_LENGTH}
              aria-label={`OTP digit ${index + 1}`}
              value={digit}
              onChange={(event) => handleDigitChange(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              className="h-11 w-10 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-center text-base font-bold text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none sm:w-11"
            />
          ))}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          loading={submitting}
          disabled={otpCode.length !== OTP_LENGTH}
          className="w-full"
        >
          Verify &amp; Continue
        </Button>
      </form>

      <div className="mt-4 flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <button
          type="button"
          onClick={onChangeNumber}
          className="font-medium hover:text-[var(--primary)]"
        >
          Change number
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || resending}
          className="font-semibold text-[var(--primary)] hover:text-[var(--primary-hover)] disabled:cursor-not-allowed disabled:text-[var(--text-secondary)]"
        >
          {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
        </button>
      </div>
    </div>
  );
}

export default OTPVerification;
