import express from "express";
import authenticate from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import { verifyTicket, checkInTicket } from "../controllers/ticketController.js";

const router = express.Router();

router.use(authenticate);

router.get("/verify/:ticketNumber", verifyTicket);

router.post(
    "/check-in/:ticketNumber",
    authorizeRoles("ADMIN", "ORGANIZER"),
    checkInTicket
);

export default router;
