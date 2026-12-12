import express from "express";

import {
    register,
    login,
    logout,
    sendOtp,
    verifyOtp,
    getProviders,
    googleLogin,
    googleCallback,
    getMe
} from "../controllers/authController.js";

import {
    registerSchema,
    loginSchema,
    sendOtpSchema,
    verifyOtpSchema
} from "../validators/authValidator.js";

import validate from "../middleware/validate.js";
import authenticate from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";

const router = express.Router();

const registerLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 25,
    keyGenerator: (req) => `register:${req.ip}`,
    message: "Too many registration attempts. Please try again later."
});

const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    keyGenerator: (req) =>
        `login:${req.ip}:${String(req.body?.email || "").trim().toLowerCase()}`,
    message: "Too many login attempts. Please try again later."
});

const otpRouteLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    keyGenerator: (req) => `otp:${req.ip}`,
    message: "Too many OTP requests. Please try again later."
});

router.get("/providers", getProviders);
router.get("/google", googleLogin);
router.get("/google/callback", googleCallback);

router.post(
    "/register",
    registerLimiter,
    validate(registerSchema),
    register
);

router.post(
    "/login",
    loginLimiter,
    validate(loginSchema),
    login
);

router.post(
    "/logout",
    authenticate,
    logout
);

router.post(
    "/send-otp",
    otpRouteLimiter,
    validate(sendOtpSchema),
    sendOtp
);

router.post(
    "/verify-otp",
    otpRouteLimiter,
    validate(verifyOtpSchema),
    verifyOtp
);

router.get(
    "/me",
    authenticate,
    getMe
);

export default router;
