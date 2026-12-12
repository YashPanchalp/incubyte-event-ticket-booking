import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

const JWT_ERROR_NAMES = new Set([
    "JsonWebTokenError",
    "TokenExpiredError",
    "NotBeforeError"
]);

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Authentication token required"
            });
        }

        const parts = authHeader.trim().split(" ");
        if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
            return res.status(401).json({
                success: false,
                message: "Authentication token required"
            });
        }

        const token = parts[1];

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"]
            }
        );

        if (
            !decoded ||
            typeof decoded !== "object" ||
            typeof decoded.sub !== "string" ||
            !mongoose.isValidObjectId(decoded.sub)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token"
            });
        }

        const userQuery = User.findById(decoded.sub);
        const user =
            typeof userQuery?.select === "function"
                ? await userQuery.select("+tokenVersion")
                : await userQuery;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account no longer exists"
            });
        }

        if (
            decoded.tv !== undefined &&
            decoded.tv !== (user.tokenVersion ?? 0)
        ) {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please sign in again."
            });
        }

        if (user.status === "RESTRICTED") {
            return res.status(403).json({
                success: false,
                message: "Your account has been restricted by an administrator"
            });
        }

        req.user = user;

        next();
    } catch (error) {
        if (JWT_ERROR_NAMES.has(error.name)) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token"
            });
        }

        next(error);
    }
};

export default authenticate;
