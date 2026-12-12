import express from "express";
import authenticate from "../middleware/authMiddleware.js";
import requireAdmin from "../middleware/adminMiddleware.js";
import validate from "../middleware/validate.js";
import {
    adminIdParamSchema,
    adminCreateEventSchema,
    adminUpdateEventSchema,
    adminEventListQuerySchema,
    adminBookingListQuerySchema,
    adminUserListQuerySchema,
    adminUpdateUserStatusSchema
} from "../validators/adminValidator.js";
import {
    dashboard,
    getEvents,
    createEventHandler,
    updateEventHandler,
    deleteEventHandler,
    getBookings,
    cancelBookingHandler,
    getUsers,
    getUserDetailsHandler,
    patchUserStatusHandler,
    analyticsOverview,
    analyticsBookings,
    analyticsEvents,
    analyticsCategories
} from "../controllers/adminController.js";

const router = express.Router();

// Protect every admin API with JWT authentication and ADMIN role check
router.use(authenticate, requireAdmin);

router.get("/dashboard", dashboard);

router.get("/events", validate(adminEventListQuerySchema, "query"), getEvents);
router.post("/events", validate(adminCreateEventSchema), createEventHandler);
router.put(
    "/events/:id",
    validate(adminIdParamSchema, "params"),
    validate(adminUpdateEventSchema),
    updateEventHandler
);
router.delete(
    "/events/:id",
    validate(adminIdParamSchema, "params"),
    deleteEventHandler
);

router.get(
    "/bookings",
    validate(adminBookingListQuerySchema, "query"),
    getBookings
);
router.post(
    "/bookings/:id/cancel",
    validate(adminIdParamSchema, "params"),
    cancelBookingHandler
);

router.get("/users", validate(adminUserListQuerySchema, "query"), getUsers);
router.get(
    "/users/:id",
    validate(adminIdParamSchema, "params"),
    getUserDetailsHandler
);
router.patch(
    "/users/:id/status",
    validate(adminIdParamSchema, "params"),
    validate(adminUpdateUserStatusSchema),
    patchUserStatusHandler
);

router.get("/analytics/overview", analyticsOverview);
router.get("/analytics/bookings", analyticsBookings);
router.get("/analytics/events", analyticsEvents);
router.get("/analytics/categories", analyticsCategories);

export default router;
