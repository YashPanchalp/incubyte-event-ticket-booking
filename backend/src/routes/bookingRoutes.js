import express from "express";

import authenticate from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";

import {
    bookingIdParamSchema,
    listBookingsQuerySchema
} from "../validators/bookingValidator.js";

import {
    getMyBookings,
    getById,
    cancel
} from "../controllers/bookingController.js";

const router = express.Router();

// All booking routes require an authenticated user.
router.use(authenticate);

// Static /me route must be registered before /:id.
router.get(
    "/me",
    validate(listBookingsQuerySchema, "query"),
    getMyBookings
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
    "/:id/cancel",
    validate(bookingIdParamSchema, "params"),
    cancel
);

router.patch(
    "/:id/cancel",
    validate(bookingIdParamSchema, "params"),
    cancel
);

export default router;
