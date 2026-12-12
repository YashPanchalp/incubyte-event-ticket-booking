import { useCallback, useEffect, useMemo, useState } from "react";
import AuthContext from "./authContextObject.js";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  sendOtpCode,
  verifyOtpCode
} from "../services/authService.js";
import {
  clearStoredToken,
  getStoredToken,
  isTokenExpired,
  setStoredToken
} from "../utils/tokenUtils.js";

const getInitialValidToken = () => {
  const stored = getStoredToken();
  if (!stored || isTokenExpired(stored)) {
    if (stored) {
      clearStoredToken();
    }
    return null;
  }
  return stored;
};

function AuthProvider({ children }) {
  const [token, setToken] = useState(getInitialValidToken);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getInitialValidToken()));
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const refreshUser = useCallback(async (signal) => {
    const activeToken = getStoredToken();
    if (!activeToken || isTokenExpired(activeToken)) {
      clearStoredToken();
      setToken(null);
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const currentUser = await fetchCurrentUser(signal);
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      if (error?.code === "ERR_CANCELED") {
        return null;
      }
      clearStoredToken();
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token || user) {
      return undefined;
    }

    const controller = new AbortController();

    const restoreSession = async () => {
      try {
        const currentUser = await fetchCurrentUser(controller.signal);
        if (!controller.signal.aborted) {
          setUser(currentUser);
        }
      } catch (error) {
        if (controller.signal.aborted || error?.code === "ERR_CANCELED") {
          return;
        }
        clearStoredToken();
        setToken(null);
        setUser(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => controller.abort();
  }, [token, user]);

  const login = useCallback(async ({ email, password }) => {
    const result = await loginUser({ email, password });
    setToken(result.token);
    setUser(result.user);
    setLoading(false);
    return result;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    await registerUser({ name, email, password });
    const result = await loginUser({ email, password });
    setToken(result.token);
    setUser(result.user);
    setLoading(false);
    return result;
  }, []);

  const sendOtp = useCallback(async ({ countryCode, phoneNumber }) => {
    return sendOtpCode({ countryCode, phoneNumber });
  }, []);

  const verifyOtp = useCallback(
    async ({ countryCode, phoneNumber, otp, name }) => {
      const result = await verifyOtpCode({
        countryCode,
        phoneNumber,
        otp,
        name
      });
      setToken(result.token);
      setUser(result.user);
      setLoading(false);
      return result;
    },
    []
  );

  const completeOAuthLogin = useCallback(async (oauthToken) => {
    if (!oauthToken || isTokenExpired(oauthToken)) {
      clearStoredToken();
      throw new Error("Invalid or expired authentication token");
    }

    setStoredToken(oauthToken);
    setToken(oauthToken);
    setLoading(true);
    const currentUser = await fetchCurrentUser();
    setUser(currentUser);
    setLoading(false);
    return currentUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await logoutUser();
      } else {
        clearStoredToken();
      }
    } catch {
      clearStoredToken();
    } finally {
      setToken(null);
      setUser(null);
      setLoading(false);
    }
  }, []);

  const openAuthModal = useCallback(() => {
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      sendOtp,
      verifyOtp,
      completeOAuthLogin,
      logout,
      refreshUser,
      isAuthModalOpen,
      openAuthModal,
      closeAuthModal
    }),
    [
      user,
      token,
      loading,
      login,
      register,
      sendOtp,
      verifyOtp,
      completeOAuthLogin,
      logout,
      refreshUser,
      isAuthModalOpen,
      openAuthModal,
      closeAuthModal
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
