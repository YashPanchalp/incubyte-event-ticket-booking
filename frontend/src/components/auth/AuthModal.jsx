import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Modal from "../common/Modal.jsx";
import AuthOptions from "./AuthOptions.jsx";
import {
  getAuthProviders,
  startGoogleLogin
} from "../../services/authService.js";

function AuthModal({ isOpen, onClose, onSuccess }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [providers, setProviders] = useState({
    email: true,
    google: false,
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
    setProviderMessage("");
    onClose?.();
  };

  const handleAuthSuccess = (result) => {
    setProviderMessage("");
    onSuccess?.(result);
    onClose?.();
    if (result?.user?.role === "ADMIN") {
      navigate("/admin", { replace: true });
    }
  };

  const handleGoogleClick = () => {
    if (!providers.google) {
      setProviderMessage(
        "Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env to enable Google sign-in."
      );
      return;
    }

    const returnTo = `${location.pathname}${location.search}`;
    startGoogleLogin(returnTo);
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Get Started">
      <AuthOptions
        providers={providers}
        providerMessage={providerMessage}
        onSelectGoogle={handleGoogleClick}
        onSuccess={handleAuthSuccess}
      />
    </Modal>
  );
}

export default AuthModal;
