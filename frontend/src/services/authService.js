import api, { API_BASE_URL } from "./api.js";
import { clearStoredToken, setStoredToken } from "../utils/tokenUtils.js";

const extractAuthError = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Authentication request failed.";

export const loginUser = async ({ email, password }) => {
  const response = await api.post("/auth/login", { email, password });
  const payload = response.data?.data;

  if (payload?.token) {
    setStoredToken(payload.token);
  }

  return payload;
};

export const registerUser = async ({ name, email, password }) => {
  const response = await api.post("/auth/register", {
    name,
    email,
    password
  });

  return response.data?.data;
};

export const sendOtpCode = async ({ countryCode, phoneNumber }) => {
  const response = await api.post("/auth/send-otp", {
    countryCode,
    phoneNumber
  });

  return response.data?.data;
};

export const verifyOtpCode = async ({
  countryCode,
  phoneNumber,
  otp,
  name
}) => {
  const response = await api.post("/auth/verify-otp", {
    countryCode,
    phoneNumber,
    otp,
    ...(name ? { name } : {})
  });
  const payload = response.data?.data;

  if (payload?.token) {
    setStoredToken(payload.token);
  }

  return payload;
};

export const getAuthProviders = async (signal) => {
  const response = await api.get("/auth/providers", { signal });
  return response.data?.data;
};

export const fetchCurrentUser = async (signal) => {
  const response = await api.get("/auth/me", { signal });
  return response.data?.data;
};

export const logoutUser = async () => {
  try {
    await api.post("/auth/logout");
  } finally {
    clearStoredToken();
  }
};

export const getGoogleAuthUrl = (returnTo = "/") => {
  const safeReturnTo =
    typeof returnTo === "string" && returnTo.startsWith("/") ? returnTo : "/";
  return `${API_BASE_URL}/auth/google?returnTo=${encodeURIComponent(safeReturnTo)}`;
};

export const startGoogleLogin = (returnTo = "/") => {
  window.location.assign(getGoogleAuthUrl(returnTo));
};

export { extractAuthError };

const authService = {
  loginUser,
  registerUser,
  sendOtpCode,
  verifyOtpCode,
  getAuthProviders,
  getGoogleAuthUrl,
  startGoogleLogin,
  fetchCurrentUser,
  logoutUser,
  extractAuthError
};

export default authService;
