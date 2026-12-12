import express from "express";

import authenticate from "../middleware/authMiddleware.js";

import authorizeRoles from "../middleware/roleMiddleware.js";

import validate from "../middleware/validate.js";

import {
    createEventSchema,
    updateEventSchema,
    searchEventSchema
} from "../validators/eventValidator.js";

import {
    create,
    getAll,
    search,
    update,
    remove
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
    validate(searchEventSchema),
    search
);

// Upcoming events.
router.get(
    "/",
    getAll
);

// Admin-only event update.
router.put(
    "/:id",
    authorizeRoles("ADMIN"),
    validate(updateEventSchema),
    update
);

// Admin-only event deletion.
router.delete(
    "/:id",
    authorizeRoles("ADMIN"),
    remove
);

export default router;