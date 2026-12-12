import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import OtpChallenge from "../models/OtpChallenge.js";
import User from "../models/User.js";
import createHttpError from "../utils/createHttpError.js";

const OTP_EXPIRY_SECONDS = 300;
const RESEND_COOLDOWN_SECONDS = 30;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_OTP_REQUESTS_PER_WINDOW = 5;
const MAX_VERIFY_ATTEMPTS = 5;

const normalizePhone = (countryCode, phoneNumber) => {
    const cleanCode = countryCode.trim();
    const digitsOnly = phoneNumber.replace(/\D/g, "");
    return `${cleanCode}${digitsOnly}`;
};

const getOtpSigningSecret = () => {
    const secret = process.env.OTP_SECRET || process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }
    return secret;
};

const hashOtp = (phone, otp) => {
    return crypto
        .createHmac("sha256", getOtpSigningSecret())
        .update(`${phone}:${otp}`)
        .digest("hex");
};

const hashesMatch = (expectedHex, candidateHex) => {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    const candidateBuf = Buffer.from(candidateHex, "hex");

    if (expectedBuf.length !== candidateBuf.length) {
        return false;
    }

    return crypto.timingSafeEqual(expectedBuf, candidateBuf);
};

const issueJwtForUser = (user) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        {
            sub: user._id.toString(),
            tv: user.tokenVersion ?? 0
        },
        process.env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    );
};

const sendMobileOtp = async ({ countryCode, phoneNumber }) => {
    const phone = normalizePhone(countryCode, phoneNumber);
    const now = new Date();

    const existing = await OtpChallenge.findOne({ phone });

    let requestCount = 1;
    let windowStart = now;

    if (existing) {
        const withinWindow =
            now.getTime() - existing.windowStart.getTime() < RATE_LIMIT_WINDOW_MS;

        if (withinWindow) {
            if (existing.resendAvailableAt > now && existing.expiresAt > now) {
                const retryAfter = Math.ceil(
                    (existing.resendAvailableAt.getTime() - now.getTime()) / 1000
                );
                throw createHttpError(
                    429,
                    `Please wait ${retryAfter}s before requesting another OTP`
                );
            }

            if (existing.requestCount >= MAX_OTP_REQUESTS_PER_WINDOW) {
                throw createHttpError(
                    429,
                    "Too many OTP requests. Please try again later."
                );
            }

            requestCount = existing.requestCount + 1;
            windowStart = existing.windowStart;
        }
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = hashOtp(phone, otp);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_SECONDS * 1000);
    const resendAvailableAt = new Date(
        now.getTime() + RESEND_COOLDOWN_SECONDS * 1000
    );

    await OtpChallenge.findOneAndUpdate(
        { phone },
        {
            $set: {
                phone,
                otpHash,
                expiresAt,
                resendAvailableAt,
                attempts: 0,
                windowStart,
                requestCount
            }
        },
        { upsert: true, returnDocument: "after", runValidators: true }
    );

    if (process.env.NODE_ENV === "development") {
        console.info(`[DEV OTP] ${phone} -> ${otp} (valid ${OTP_EXPIRY_SECONDS}s)`);
    }

    return {
        phone,
        expiresInSeconds: OTP_EXPIRY_SECONDS,
        resendAfterSeconds: RESEND_COOLDOWN_SECONDS
    };
};

const verifyMobileOtp = async ({ countryCode, phoneNumber, otp, name }) => {
    const phone = normalizePhone(countryCode, phoneNumber);
    const challenge = await OtpChallenge.findOne({ phone });

    if (!challenge || challenge.expiresAt <= new Date()) {
        if (challenge) {
            await OtpChallenge.deleteOne({ _id: challenge._id });
        }
        throw createHttpError(400, "OTP expired or not found. Please request a new OTP.");
    }

    if (challenge.attempts >= MAX_VERIFY_ATTEMPTS) {
        await OtpChallenge.deleteOne({ _id: challenge._id });
        throw createHttpError(429, "Too many failed OTP attempts. Please request a new OTP.");
    }

    const candidateHash = hashOtp(phone, otp);
    if (!hashesMatch(challenge.otpHash, candidateHash)) {
        const updated = await OtpChallenge.findOneAndUpdate(
            { _id: challenge._id },
            { $inc: { attempts: 1 } },
            { returnDocument: "after" }
        );

        if (updated && updated.attempts >= MAX_VERIFY_ATTEMPTS) {
            await OtpChallenge.deleteOne({ _id: challenge._id });
            throw createHttpError(
                429,
                "Too many failed OTP attempts. Please request a new OTP."
            );
        }

        throw createHttpError(401, "Invalid OTP code");
    }

    await OtpChallenge.deleteOne({ _id: challenge._id });

    let user = await User.findOne({ phone }).select("+tokenVersion");

    if (!user) {
        const displayName =
            name?.trim() || `Guest ${phone.slice(-4)}`;
        user = await User.create({
            name: displayName,
            phone
        });
        user = await User.findById(user._id).select("+tokenVersion");
    }

    if (user.status === "RESTRICTED") {
        throw createHttpError(
            403,
            "Your account has been restricted by an administrator"
        );
    }

    const token = issueJwtForUser(user);

    return {
        token,
        user: {
            id: user._id,
            name: user.name,
            ...(user.email ? { email: user.email } : {}),
            ...(user.phone ? { phone: user.phone } : {}),
            role: user.role,
            status: user.status || "ACTIVE"
        }
    };
};

export {
    OTP_EXPIRY_SECONDS,
    RESEND_COOLDOWN_SECONDS,
    MAX_VERIFY_ATTEMPTS,
    normalizePhone,
    hashOtp,
    sendMobileOtp,
    verifyMobileOtp
};
