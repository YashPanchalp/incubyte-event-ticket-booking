import express from "express";

import authenticate from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";
import validate from "../middleware/validate.js";
import {
    book
} from "../controllers/bookingController.js";

import {
    createBookingSchema
} from "../validators/bookingValidator.js";
import {
    createEventSchema,
    updateEventSchema,
    searchEventSchema,
    eventIdParamSchema,
    addSeatsSchema
} from "../validators/eventValidator.js";

import {
    create,
    getAll,
    search,
    getById,
    toggleInterest,
    update,
    remove,
    addSeats
} from "../controllers/eventController.js";

const router = express.Router();

// All event routes require authentication.
router.use(authenticate);

// Admin-only event creation.
router.post(
    "/",
    authorizeRoles("ADMIN"),
    validate(createEventSchema),
    create
);

// Search must be registered before any /:id route.
router.get(
    "/search",
    validate(searchEventSchema, "query"),
    search
);

// Upcoming events with validated pagination.
router.get(
    "/",
    validate(searchEventSchema, "query"),
    getAll
);

// Single event details by MongoDB ID.
router.get(
    "/:id",
    validate(eventIdParamSchema, "params"),
    getById
);

// Toggle authenticated user interest for an event.
router.post(
    "/:id/interest",
    validate(eventIdParamSchema, "params"),
    toggleInterest
);

// Admin-only event update.
router.put(
    "/:id",
    authorizeRoles("ADMIN"),
    validate(eventIdParamSchema, "params"),
    validate(updateEventSchema),
    update
);

// Admin-only event deletion.
router.delete(
    "/:id",
    authorizeRoles("ADMIN"),
    validate(eventIdParamSchema, "params"),
    remove
);

router.post(
    "/:id/add-seats",
    authorizeRoles("ADMIN"),
    validate(eventIdParamSchema, "params"),
    validate(addSeatsSchema),
    addSeats
);

router.post(
    "/:id/book",
    validate(eventIdParamSchema, "params"),
    validate(createBookingSchema),
    book
);

export default router;
