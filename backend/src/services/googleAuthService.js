import jwt from "jsonwebtoken";

import User from "../models/User.js";
import createHttpError from "../utils/createHttpError.js";

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo";

const isGoogleConfigured = () =>
    Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    );

const getGoogleRedirectUri = () =>
    process.env.GOOGLE_REDIRECT_URI ||
    `http://localhost:${process.env.PORT || 5000}/api/auth/google/callback`;

const getClientOrigin = () => {
    if (process.env.CLIENT_URL) {
        return process.env.CLIENT_URL.trim();
    }
    const firstCorsOrigin = (process.env.CORS_ORIGIN || "")
        .split(",")
        .map((origin) => origin.trim())
        .find((origin) => origin && origin !== "*");
    return firstCorsOrigin || "http://localhost:5173";
};

const sanitizeReturnTo = (value) => {
    if (typeof value !== "string") {
        return "/";
    }

    const trimmed = value.trim();
    if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
        return "/";
    }

    return trimmed;
};

const getJwtSecret = () => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }
    return process.env.JWT_SECRET;
};

const createGoogleAuthUrl = (returnTo = "/") => {
    if (!isGoogleConfigured()) {
        throw createHttpError(
            503,
            "Google OAuth is not configured on the server"
        );
    }

    const safeReturnTo = sanitizeReturnTo(returnTo);
    const state = jwt.sign(
        {
            purpose: "google_oauth",
            returnTo: safeReturnTo
        },
        getJwtSecret(),
        {
            algorithm: "HS256",
            expiresIn: "10m"
        }
    );

    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        redirect_uri: getGoogleRedirectUri(),
        response_type: "code",
        scope: "openid email profile",
        access_type: "online",
        prompt: "select_account",
        state
    });

    return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`;
};

const handleGoogleCallback = async ({ code, state, error }) => {
    if (error) {
        throw createHttpError(400, "Google authentication was cancelled");
    }

    if (!isGoogleConfigured()) {
        throw createHttpError(
            503,
            "Google OAuth is not configured on the server"
        );
    }

    if (!code || !state) {
        throw createHttpError(400, "Missing Google OAuth authorization code or state");
    }

    let decodedState;
    try {
        decodedState = jwt.verify(state, getJwtSecret(), {
            algorithms: ["HS256"]
        });
    } catch {
        throw createHttpError(400, "Invalid or expired OAuth state");
    }

    if (!decodedState || decodedState.purpose !== "google_oauth") {
        throw createHttpError(400, "Invalid OAuth state payload");
    }

    const returnTo = sanitizeReturnTo(decodedState.returnTo);

    const tokenRes = await fetch(GOOGLE_TOKEN_ENDPOINT, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
            code: String(code),
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            redirect_uri: getGoogleRedirectUri(),
            grant_type: "authorization_code"
        })
    });

    if (!tokenRes.ok) {
        throw createHttpError(401, "Failed to verify authorization code with Google");
    }

    const tokenPayload = await tokenRes.json();
    if (!tokenPayload?.access_token) {
        throw createHttpError(401, "Google did not return an access token");
    }

    const profileRes = await fetch(GOOGLE_USERINFO_ENDPOINT, {
        headers: {
            Authorization: `Bearer ${tokenPayload.access_token}`
        }
    });

    if (!profileRes.ok) {
        throw createHttpError(401, "Failed to retrieve user profile from Google");
    }

    const profile = await profileRes.json();
    if (!profile?.sub || !profile?.email || profile.email_verified !== true) {
        throw createHttpError(401, "Verified Google email account is required");
    }

    const normalizedEmail = profile.email.toLowerCase();
    let user = await User.findOne({
        $or: [{ googleId: profile.sub }, { email: normalizedEmail }]
    }).select("+tokenVersion");

    if (!user) {
        const displayName =
            profile.name?.trim() || normalizedEmail.split("@")[0];
        user = await User.create({
            name: displayName.slice(0, 100),
            email: normalizedEmail,
            googleId: profile.sub,
            authProvider: "google"
        });
        user = await User.findById(user._id).select("+tokenVersion");
    } else if (!user.googleId) {
        user.googleId = profile.sub;
        await user.save();
    }

    if (user.status === "RESTRICTED") {
        throw createHttpError(
            403,
            "Your account has been restricted by an administrator"
        );
    }

    const token = jwt.sign(
        {
            sub: user._id.toString(),
            tv: user.tokenVersion ?? 0
        },
        getJwtSecret(),
        {
            algorithm: "HS256",
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    );

    return {
        token,
        returnTo,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status || "ACTIVE"
        }
    };
};

export {
    isGoogleConfigured,
    getGoogleRedirectUri,
    getClientOrigin,
    sanitizeReturnTo,
    createGoogleAuthUrl,
    handleGoogleCallback
};
