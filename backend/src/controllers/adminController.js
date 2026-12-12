import {
    getAdminDashboard,
    listAdminEvents,
    createAdminEvent,
    updateAdminEvent,
    deleteOrArchiveAdminEvent,
    listAdminBookings,
    cancelAdminBooking,
    listAdminUsers,
    getAdminUserDetails,
    updateAdminUserStatus,
    getAnalyticsOverview,
    getBookingAnalytics,
    getEventAnalytics,
    getCategoryAnalytics
} from "../services/adminService.js";

const dashboard = async (req, res, next) => {
    try {
        const data = await getAdminDashboard();
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return next(error);
    }
};

const getEvents = async (req, res, next) => {
    try {
        const result = await listAdminEvents(req.validatedQuery || req.query);
        return res.status(200).json({
            success: true,
            data: result.events,
            pagination: result.pagination
        });
    } catch (error) {
        return next(error);
    }
};

const createEventHandler = async (req, res, next) => {
    try {
        const event = await createAdminEvent(req.body);
        return res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: event
        });
    } catch (error) {
        return next(error);
    }
};

const updateEventHandler = async (req, res, next) => {
    try {
        const event = await updateAdminEvent(req.params.id, req.body);
        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: event
        });
    } catch (error) {
        return next(error);
    }
};

const deleteEventHandler = async (req, res, next) => {
    try {
        const archive = String(req.query.archive || "").toLowerCase() === "true";
        const event = await deleteOrArchiveAdminEvent(req.params.id, { archive });
        return res.status(200).json({
            success: true,
            message: archive
                ? "Event archived successfully"
                : "Event deleted successfully",
            data: event
        });
    } catch (error) {
        return next(error);
    }
};

const getBookings = async (req, res, next) => {
    try {
        const result = await listAdminBookings(req.validatedQuery || req.query);
        return res.status(200).json({
            success: true,
            data: result.bookings,
            pagination: result.pagination
        });
    } catch (error) {
        return next(error);
    }
};

const cancelBookingHandler = async (req, res, next) => {
    try {
        const booking = await cancelAdminBooking(req.params.id);
        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: booking
        });
    } catch (error) {
        return next(error);
    }
};

const getUsers = async (req, res, next) => {
    try {
        const result = await listAdminUsers(req.validatedQuery || req.query);
        return res.status(200).json({
            success: true,
            data: result.users,
            pagination: result.pagination
        });
    } catch (error) {
        return next(error);
    }
};

const getUserDetailsHandler = async (req, res, next) => {
    try {
        const data = await getAdminUserDetails(req.params.id);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return next(error);
    }
};

const patchUserStatusHandler = async (req, res, next) => {
    try {
        const user = await updateAdminUserStatus(
            req.params.id,
            req.body.status,
            req.user._id
        );
        return res.status(200).json({
            success: true,
            message: `User account ${
                user.status === "RESTRICTED" ? "restricted" : "reactivated"
            } successfully`,
            data: user
        });
    } catch (error) {
        return next(error);
    }
};

const analyticsOverview = async (req, res, next) => {
    try {
        const data = await getAnalyticsOverview();
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return next(error);
    }
};

const analyticsBookings = async (req, res, next) => {
    try {
        const data = await getBookingAnalytics();
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return next(error);
    }
};

const analyticsEvents = async (req, res, next) => {
    try {
        const data = await getEventAnalytics();
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return next(error);
    }
};

const analyticsCategories = async (req, res, next) => {
    try {
        const data = await getCategoryAnalytics();
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return next(error);
    }
};

export {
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
};
