import express from "express";

import authenticate from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";

import {
    createBookingSchema,
    bookingIdParamSchema,
    listBookingsQuerySchema
} from "../validators/bookingValidator.js";

import {
    create,
    getMyBookings,
    getById,
    cancel
} from "../controllers/bookingController.js";

const router = express.Router();

// All booking routes require an authenticated user.
router.use(authenticate);

router.post(
    "/",
    validate(createBookingSchema),
    create
);

router.get(
    "/",
    validate(listBookingsQuerySchema, "query"),
    getMyBookings
);

router.get(
    "/:id",
    validate(bookingIdParamSchema, "params"),
    getById
);

router.patch(
    "/:id/cancel",
    validate(bookingIdParamSchema, "params"),
    cancel
);

export default router;
