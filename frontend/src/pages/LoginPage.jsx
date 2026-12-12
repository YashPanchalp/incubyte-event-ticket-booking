import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthOptions from "../components/auth/AuthOptions.jsx";
import useAuth from "../hooks/useAuth.js";
import {
  getAuthProviders,
  startGoogleLogin
} from "../services/authService.js";

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const [providers, setProviders] = useState({
    email: true,
    google: false,
    loading: false
  });
  const [providerMessage, setProviderMessage] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("oauthError") || "";
  });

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
    return (
      <Navigate
        to={user?.role === "ADMIN" ? "/admin" : redirectTo}
        replace
      />
    );
  }

  const handleGoogleClick = () => {
    if (!providers.google) {
      setProviderMessage(
        "Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env to enable Google sign-in."
      );
      return;
    }

    startGoogleLogin(redirectTo);
  };

  return (
    <section className="app-container flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <div className="w-full max-w-[428px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-7 pt-6 pb-6 shadow-sm sm:px-11 sm:pt-7 sm:pb-7">
        <div className="mb-6 text-center">
          <h1 className="text-[16px] font-semibold text-[var(--text-primary)]">
            Get Started
          </h1>
        </div>

        <AuthOptions
          providers={providers}
          providerMessage={providerMessage}
          onSelectGoogle={handleGoogleClick}
          onSuccess={(result) =>
            navigate(
              result?.user?.role === "ADMIN" ? "/admin" : redirectTo,
              { replace: true }
            )
          }
        />
      </div>
    </section>
  );
}

export default LoginPage;
