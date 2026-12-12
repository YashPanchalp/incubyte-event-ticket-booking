import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import createHttpError from "../utils/createHttpError.js";

// Precomputed valid bcrypt hash used to equalize login timing when a user does not exist.
const DUMMY_BCRYPT_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO9Y7vM9lQ7sC9e6Z0V5i8wR2xK4yP6aW";

const formatUserDto = (user) => ({
    id: user._id,
    name: user.name,
    ...(user.email ? { email: user.email } : {}),
    ...(user.phone ? { phone: user.phone } : {}),
    role: user.role,
    ...(user.status ? { status: user.status } : {})
});

const registerUser = async ({ name, email, password }) => {
    const normalizedEmail = email.toLowerCase();

    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        throw createHttpError(409, "Email already registered");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    try {
        const user = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword
        });

        return formatUserDto(user);
    } catch (error) {
        // Handles simultaneous registration attempts for the same email.
        if (error.code === 11000) {
            throw createHttpError(409, "Email already registered");
        }

        throw error;
    }
};

const loginUser = async ({ email, password }) => {
    const user = await User.findOne({
        email: email.toLowerCase()
    }).select("+password +tokenVersion");

    const hashToCompare = user ? user.password : DUMMY_BCRYPT_HASH;
    const passwordMatches = await bcrypt.compare(
        password,
        hashToCompare
    );

    if (!user || !passwordMatches) {
        throw createHttpError(401, "Invalid email or password");
    }

    if (user.status === "RESTRICTED") {
        throw createHttpError(
            403,
            "Your account has been restricted by an administrator"
        );
    }

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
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

    return {
        token,
        user: formatUserDto(user)
    };
};

const logoutUser = async (userId) => {
    await User.findByIdAndUpdate(userId, {
        $inc: { tokenVersion: 1 }
    });
};

const getAuthProviders = () => ({
    email: true,
    mobileOtp: true,
    google: Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ),
    apple: Boolean(
        process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID
    )
});

export {
    registerUser,
    loginUser,
    logoutUser,
    getAuthProviders
};
