import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthOptions from "../components/auth/AuthOptions.jsx";
import EmailLoginForm from "../components/auth/EmailLoginForm.jsx";
import OTPVerification from "../components/auth/OTPVerification.jsx";
import useAuth from "../hooks/useAuth.js";
import { getAuthProviders } from "../services/authService.js";

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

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

  const redirectTo = location.state?.from || "/";

  useEffect(() => {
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
  }, []);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSuccess = () => {
    navigate(redirectTo, { replace: true });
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
    <section className="app-container flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <div className="w-full max-w-[428px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-7 pt-6 pb-6 shadow-sm sm:px-11 sm:pt-7 sm:pb-7">
        <div className="relative mb-7 flex min-h-[28px] items-center justify-center">
          {step !== "options" ? (
            <button
              type="button"
              onClick={() => {
                setStep("options");
                setProviderMessage("");
              }}
              aria-label="Back to sign-in options"
              className="absolute -left-2 rounded p-1 text-[var(--text-secondary)] transition hover:bg-[var(--background)] hover:text-[var(--text-primary)] sm:-left-5"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}

          <h1 className="text-[16px] font-semibold text-[var(--text-primary)]">
            {titleByStep[step] || "Get Started"}
          </h1>
        </div>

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
          <EmailLoginForm onSuccess={handleSuccess} />
        ) : null}

        {step === "otp" && otpPayload ? (
          <OTPVerification
            countryCode={otpPayload.countryCode}
            phoneNumber={otpPayload.phoneNumber}
            initialCooldown={otpPayload.resendAfterSeconds}
            onChangeNumber={() => setStep("options")}
            onSuccess={handleSuccess}
          />
        ) : null}
      </div>
    </section>
  );
}

export default LoginPage;
