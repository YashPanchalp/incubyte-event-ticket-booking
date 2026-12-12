import express from "express";

import authenticate from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";

import {
    bookingIdParamSchema,
    eventAvailabilityParamSchema,
    listBookingsQuerySchema,
    validateBookingSchema,
    createStep7BookingSchema
} from "../validators/bookingValidator.js";

import {
    getAvailability,
    validateSelection,
    createReservation,
    confirm,
    getMyBookings,
    getMyBookingsStep7,
    getById,
    cancel
} from "../controllers/bookingController.js";

const router = express.Router();

// All booking routes require an authenticated user.
router.use(authenticate);

// Static routes must be registered before /:id.
router.get(
    "/me",
    validate(listBookingsQuerySchema, "query"),
    getMyBookings
);

router.get(
    "/my-bookings",
    validate(listBookingsQuerySchema, "query"),
    getMyBookingsStep7
);

router.get(
    "/availability/:eventId",
    validate(eventAvailabilityParamSchema, "params"),
    getAvailability
);

router.post(
    "/validate",
    validate(validateBookingSchema),
    validateSelection
);

router.post(
    "/",
    validate(createStep7BookingSchema),
    createReservation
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

router.post(
    "/:id/confirm",
    validate(bookingIdParamSchema, "params"),
    confirm
);

router.post(
    "/:id/cancel",
    validate(bookingIdParamSchema, "params"),
    cancel
);

router.patch(
    "/:id/cancel",
    validate(bookingIdParamSchema, "params"),
    cancel
);

router.delete(
    "/:id",
    validate(bookingIdParamSchema, "params"),
    cancel
);

export default router;
