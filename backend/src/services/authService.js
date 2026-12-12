import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";

const registerUser = async ({ name, email, password }) => {
    const normalizedEmail = email.toLowerCase();

    const existingUser = await User.findOne({
        email: normalizedEmail
    });

    if (existingUser) {
        const error = new Error("Email already registered");
        error.statusCode = 409;
        throw error;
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
            const duplicateError = new Error("Email already registered");
            duplicateError.statusCode = 409;
            throw duplicateError;
        }

        throw error;
    }
};

const loginUser = async ({ email, password }) => {
    const user = await User.findOne({
        email: email.toLowerCase()
    }).select("+password");

    if (!user) {
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
    }

    const passwordMatches = await bcrypt.compare(
        password,
        user.password
    );

    if (!passwordMatches) {
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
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