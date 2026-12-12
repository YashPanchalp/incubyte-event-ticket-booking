import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import createHttpError from "../utils/createHttpError.js";

// Precomputed valid bcrypt hash used to equalize login timing when a user does not exist.
const DUMMY_BCRYPT_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO9Y7vM9lQ7sC9e6Z0V5i8wR2xK4yP6aW";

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

        return {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        };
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
    }).select("+password");

    const hashToCompare = user ? user.password : DUMMY_BCRYPT_HASH;
    const passwordMatches = await bcrypt.compare(
        password,
        hashToCompare
    );

    if (!user || !passwordMatches) {
        throw createHttpError(401, "Invalid email or password");
    }

    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
        {
            sub: user._id.toString()
        },
        process.env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    );

    return {
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
};

export {
    registerUser,
    loginUser
};