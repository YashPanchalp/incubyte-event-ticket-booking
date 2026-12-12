import { useState } from "react";
import { ChevronDown, Globe } from "lucide-react";
import Button from "../common/Button.jsx";
import useAuth from "../../hooks/useAuth.js";
import { extractAuthError } from "../../services/authService.js";

const COUNTRY_CODES = [
  { code: "+91", label: "IN (+91)" },
  { code: "+1", label: "US (+1)" },
  { code: "+44", label: "UK (+44)" },
  { code: "+61", label: "AU (+61)" },
  { code: "+971", label: "AE (+971)" },
  { code: "+65", label: "SG (+65)" }
];

function CountryBadge({ countryCode }) {
  if (countryCode === "+91") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 21 15"
        className="h-3.5 w-5 shrink-0 rounded-[1px] border border-black/10"
      >
        <rect width="21" height="5" fill="#FF9933" />
        <rect y="5" width="21" height="5" fill="#FFFFFF" />
        <rect y="10" width="21" height="5" fill="#138808" />
        <circle cx="10.5" cy="7.5" r="1.4" fill="#000080" />
      </svg>
    );
  }

  return (
    <Globe
      aria-hidden="true"
      className="h-3.5 w-4 shrink-0 text-[var(--text-secondary)]"
    />
  );
}

function MobileLoginForm({ onOtpSent }) {
  const { sendOtp } = useAuth();

  const [countryCode, setCountryCode] = useState("+91");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const digits = phoneNumber.replace(/\D/g, "");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (digits.length < 7 || digits.length > 14) {
      setErrorMessage("Please enter a valid 7 to 14 digit mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await sendOtp({
        countryCode,
        phoneNumber: digits
      });

      onOtpSent?.({
        countryCode,
        phoneNumber: digits,
        expiresInSeconds: result?.expiresInSeconds || 300,
        resendAfterSeconds: result?.resendAfterSeconds || 30
      });
    } catch (error) {
      setErrorMessage(extractAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3 pt-1">
        <div className="relative flex shrink-0 items-center gap-1.5 pb-1.5">
          <CountryBadge countryCode={countryCode} />
          <label className="sr-only" htmlFor="auth-country-code">
            Country code
          </label>
          <select
            id="auth-country-code"
            value={countryCode}
            onChange={(event) => setCountryCode(event.target.value)}
            className="appearance-none bg-transparent pr-4 text-[13px] font-medium text-[var(--text-primary)] focus:outline-none"
          >
            {COUNTRY_CODES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-0 h-3.5 w-3.5 -translate-y-[65%] text-[var(--text-secondary)]"
          />
        </div>

        <div className="flex-1 border-b border-[var(--border)] pb-1.5 focus-within:border-[var(--primary)]">
          <label className="sr-only" htmlFor="auth-mobile-input">
            Mobile number
          </label>
          <input
            id="auth-mobile-input"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={phoneNumber}
            onChange={(event) => {
              setPhoneNumber(event.target.value.replace(/[^\d\s-]/g, ""));
              if (errorMessage) setErrorMessage("");
            }}
            placeholder="Continue with mobile number"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
        </div>
      </div>

      {errorMessage ? (
        <p role="alert" className="text-xs font-medium text-[var(--primary-hover)]">
          {errorMessage}
        </p>
      ) : null}

      {digits.length > 0 ? (
        <Button
          type="submit"
          variant="primary"
          size="md"
          loading={submitting}
          className="w-full"
        >
          Continue
        </Button>
      ) : null}
    </form>
  );
}

export default MobileLoginForm;
