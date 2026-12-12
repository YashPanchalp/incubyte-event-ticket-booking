import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Loader from "../components/common/Loader.jsx";
import useAuth from "../hooks/useAuth.js";

function GoogleCallbackPage() {
  const navigate = useNavigate();
  const { completeOAuthLogin } = useAuth();
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const token = params.get("token");
    const rawReturnTo = params.get("returnTo") || "/";
    const returnTo =
      rawReturnTo.startsWith("/") && !rawReturnTo.startsWith("//")
        ? rawReturnTo
        : "/";

    if (!token) {
      navigate("/login?oauthError=Missing%20Google%20authentication%20token", {
        replace: true
      });
      return;
    }

    // Clear token from the browser URL fragment immediately.
    window.history.replaceState(null, "", window.location.pathname);

    completeOAuthLogin(token)
      .then((currentUser) => {
        navigate(
          currentUser?.role === "ADMIN" ? "/admin" : returnTo,
          { replace: true }
        );
      })
      .catch((error) => {
        setErrorMessage(
          error?.message || "Unable to complete Google sign-in."
        );
        navigate(
          `/login?oauthError=${encodeURIComponent(
            error?.message || "Unable to complete Google sign-in."
          )}`,
          { replace: true }
        );
      });
  }, [completeOAuthLogin, navigate]);

  if (errorMessage) {
    return (
      <section className="app-container py-12 text-center text-sm text-[var(--primary-hover)]">
        {errorMessage}
      </section>
    );
  }

  return <Loader fullPage label="Completing Google sign-in..." />;
}

export default GoogleCallbackPage;
