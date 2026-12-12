import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Modal from "../common/Modal.jsx";
import AuthOptions from "./AuthOptions.jsx";
import EmailLoginForm from "./EmailLoginForm.jsx";
import OTPVerification from "./OTPVerification.jsx";
import { getAuthProviders } from "../../services/authService.js";

function AuthModal({ isOpen, onClose, onSuccess }) {
  const [step, setStep] = useState("options");
  const [otpPayload, setOtpPayload] = useState(null);
  const [providers, setProviders] = useState({
    email: true,
    mobileOtp: true,
    google: false,
    apple: false,
    loading: false
  });
  const [providerMessage, setProviderMessage] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const controller = new AbortController();

    const loadProviders = async () => {
      try {
        const data = await getAuthProviders(controller.signal);
        if (!controller.signal.aborted && data) {
          setProviders({ ...data, loading: false });
        }
      } catch {
        // Keep safe default (OAuth disabled) if provider check fails.
      }
    };

    loadProviders();
    return () => controller.abort();
  }, [isOpen]);

  const handleClose = () => {
    setStep("options");
    setOtpPayload(null);
    setProviderMessage("");
    onClose?.();
  };

  const handleAuthSuccess = (result) => {
    setStep("options");
    setOtpPayload(null);
    setProviderMessage("");
    onSuccess?.(result);
    onClose?.();
  };

  const handleOAuthAttempt = (providerName, isConfigured) => {
    if (!isConfigured) {
      setProviderMessage(
        `${providerName} sign-in is not configured in this environment. Please continue with Email or Mobile OTP.`
      );
      return;
    }

    setProviderMessage(
      `${providerName} OAuth redirect is configured on the server; initiate the OAuth flow from /api/auth/${providerName.toLowerCase()}.`
    );
  };

  const titleByStep = {
    options: "Get Started",
    email: "Continue with Email",
    otp: "OTP Verification"
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={titleByStep[step] || "Get Started"}
      leftAction={
        step !== "options" ? (
          <button
            type="button"
            onClick={() => {
              setStep("options");
              setProviderMessage("");
            }}
            aria-label="Back to sign-in options"
            className="rounded p-1 text-[var(--text-secondary)] transition hover:bg-[var(--background)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null
      }
    >
      {step === "options" ? (
        <AuthOptions
          providers={providers}
          providerMessage={providerMessage}
          onSelectGoogle={() => handleOAuthAttempt("Google", providers.google)}
          onSelectApple={() => handleOAuthAttempt("Apple", providers.apple)}
          onSelectEmail={() => {
            setProviderMessage("");
            setStep("email");
          }}
          onOtpSent={(payload) => {
            setOtpPayload(payload);
            setProviderMessage("");
            setStep("otp");
          }}
        />
      ) : null}

      {step === "email" ? (
        <EmailLoginForm onSuccess={handleAuthSuccess} />
      ) : null}

      {step === "otp" && otpPayload ? (
        <OTPVerification
          countryCode={otpPayload.countryCode}
          phoneNumber={otpPayload.phoneNumber}
          initialCooldown={otpPayload.resendAfterSeconds}
          onChangeNumber={() => setStep("options")}
          onSuccess={handleAuthSuccess}
        />
      ) : null}
    </Modal>
  );
}

export default AuthModal;
