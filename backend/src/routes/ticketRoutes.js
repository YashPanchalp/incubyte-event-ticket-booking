import express from "express";
import authenticate from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";
import {
    getByBooking,
    verifyTicket,
    checkInTicket
} from "../controllers/ticketController.js";

const router = express.Router();

const ticketGateLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    max: 60,
    keyGenerator: (req) => `ticket-gate:${req.user?._id || req.ip}`,
    message: "Too many ticket verification attempts. Please wait a moment."
});

router.use(authenticate);

router.get("/booking/:bookingId", getByBooking);

router.get("/verify/:ticketNumber", ticketGateLimiter, verifyTicket);

router.post(
    "/check-in/:ticketNumber",
    ticketGateLimiter,
    authorizeRoles("ADMIN", "ORGANIZER"),
    checkInTicket
);

export default router;
