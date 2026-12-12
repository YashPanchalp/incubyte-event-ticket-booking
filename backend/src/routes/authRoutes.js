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

const router = express.Router();

router.get("/providers", getProviders);
router.get("/google", googleLogin);
router.get("/google/callback", googleCallback);

router.post(
    "/register",
    validate(registerSchema),
    register
);

router.post(
    "/login",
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
    validate(sendOtpSchema),
    sendOtp
);

router.post(
    "/verify-otp",
    validate(verifyOtpSchema),
    verifyOtp
);

router.get(
    "/me",
    authenticate,
    getMe
);

export default router;
