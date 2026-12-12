import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import { deleteEvent } from "./eventService.js";
import createHttpError from "../utils/createHttpError.js";
import runInTransaction from "../utils/transaction.js";

const SIMULATED_NOTICE =
    "All monetary totals represent simulated booking values (MOCK / SIMULATED), not live gateway revenue.";

const assertValidObjectId = (id, label = "resource") => {
    if (!mongoose.isValidObjectId(id)) {
        throw createHttpError(400, `Invalid ${label} ID`);
    }
};

const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizePagination = (page = 1, limit = 10) => {
    const p = Number(page);
    const l = Number(limit);
    const safePage = Number.isInteger(p) && p >= 1 ? p : 1;
    const safeLimit = Number.isInteger(l) && l >= 1 && l <= 100 ? l : 10;
    return {
        page: safePage,
        limit: safeLimit,
        skip: (safePage - 1) * safeLimit
    };
};

const formatShowDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const assertSalesWindow = (salesStartDate, salesEndDate) => {
    if (salesStartDate && salesEndDate) {
        const start = new Date(salesStartDate);
        const end = new Date(salesEndDate);
        if (start > end) {
            throw createHttpError(
                400,
                "Sales start date cannot be after sales end date"
            );
        }
    }
};

const getEventAnalytics = async ({ limit = 8 } = {}) => {
    const safeLimit = Math.min(25, Math.max(1, Number(limit) || 8));

    const popularEvents = await Booking.aggregate([
        { $match: { status: "confirmed" } },
        {
            $group: {
                _id: "$event",
                bookingsCount: { $sum: 1 },
                ticketsSold: { $sum: "$tickets" },
                simulatedValue: { $sum: "$totalPrice" }
            }
        },
        { $sort: { ticketsSold: -1, bookingsCount: -1 } },
        { $limit: safeLimit },
        {
            $lookup: {
                from: "events",
                localField: "_id",
                foreignField: "_id",
                as: "eventDoc"
            }
        },
        { $unwind: { path: "$eventDoc", preserveNullAndEmptyArrays: true } },
        {
            $project: {
                _id: 0,
                eventId: "$_id",
                name: { $ifNull: ["$eventDoc.name", "Removed Event"] },
                eventCode: { $ifNull: ["$eventDoc.eventCode", "N/A"] },
                category: { $ifNull: ["$eventDoc.category", "other"] },
                venue: { $ifNull: ["$eventDoc.venue", ""] },
                dateTime: "$eventDoc.dateTime",
                seatsAvailable: { $ifNull: ["$eventDoc.seatsAvailable", 0] },
                bookingsCount: 1,
                ticketsSold: 1,
                simulatedValue: { $round: ["$simulatedValue", 2] }
            }
        }
    ]);

    return {
        popularEvents,
        isSimulatedValueOnly: true,
        simulatedNotice: SIMULATED_NOTICE
    };
};

const getCategoryAnalytics = async () => {
    const categories = await Booking.aggregate([
        { $match: { status: "confirmed" } },
        {
            $lookup: {
                from: "events",
                localField: "event",
                foreignField: "_id",
                as: "eventDoc"
            }
        },
        { $unwind: "$eventDoc" },
        {
            $group: {
                _id: "$eventDoc.category",
                bookingsCount: { $sum: 1 },
                ticketsSold: { $sum: "$tickets" },
                simulatedValue: { $sum: "$totalPrice" }
            }
        },
        { $sort: { ticketsSold: -1 } },
        {
            $project: {
                _id: 0,
                category: "$_id",
                bookingsCount: 1,
                ticketsSold: 1,
                simulatedValue: { $round: ["$simulatedValue", 2] }
            }
        }
    ]);

    return {
        categories,
        isSimulatedValueOnly: true,
        simulatedNotice: SIMULATED_NOTICE
    };
};

const getBookingAnalytics = async () => {
    const [trends, statusBreakdown] = await Promise.all([
        Booking.aggregate([
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$bookedAt"
                        }
                    },
                    bookingsCount: { $sum: 1 },
                    ticketsSold: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "confirmed"] }, "$tickets", 0]
                        }
                    },
                    simulatedValue: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "confirmed"] },
                                "$totalPrice",
                                0
                            ]
                        }
                    }
                }
            },
            { $sort: { _id: 1 } },
            { $limit: 30 },
            {
                $project: {
                    _id: 0,
                    date: "$_id",
                    bookingsCount: 1,
                    ticketsSold: 1,
                    simulatedValue: { $round: ["$simulatedValue", 2] }
                }
            }
        ]),
        Booking.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                    tickets: { $sum: "$tickets" },
                    simulatedValue: { $sum: "$totalPrice" }
                }
            },
            {
                $project: {
                    _id: 0,
                    status: "$_id",
                    count: 1,
                    tickets: 1,
                    simulatedValue: { $round: ["$simulatedValue", 2] }
                }
            }
        ])
    ]);

    return {
        trends,
        statusBreakdown,
        isSimulatedValueOnly: true,
        simulatedNotice: SIMULATED_NOTICE
    };
};

const getAnalyticsOverview = async () => {
    const [
        totalEvents,
        publishedEvents,
        draftEvents,
        archivedEvents,
        totalUsers,
        restrictedUsers,
        salesAgg
    ] = await Promise.all([
        Event.countDocuments(),
        Event.countDocuments({
            status: { $nin: ["draft", "archived"] }
        }),
        Event.countDocuments({ status: "draft" }),
        Event.countDocuments({ status: "archived" }),
        User.countDocuments(),
        User.countDocuments({ status: "RESTRICTED" }),
        Booking.aggregate([
            {
                $group: {
                    _id: null,
                    totalBookings: { $sum: 1 },
                    confirmedBookings: {
                        $sum: { $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0] }
                    },
                    cancelledBookings: {
                        $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] }
                    },
                    ticketsSold: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "confirmed"] }, "$tickets", 0]
                        }
                    },
                    simulatedBookingValue: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "confirmed"] },
                                "$totalPrice",
                                0
                            ]
                        }
                    }
                }
            }
        ])
    ]);

    const agg = salesAgg[0] || {
        totalBookings: 0,
        confirmedBookings: 0,
        cancelledBookings: 0,
        ticketsSold: 0,
        simulatedBookingValue: 0
    };

    return {
        totalEvents,
        publishedEvents,
        draftEvents,
        archivedEvents,
        totalUsers,
        restrictedUsers,
        totalBookings: agg.totalBookings,
        confirmedBookings: agg.confirmedBookings,
        cancelledBookings: agg.cancelledBookings,
        ticketsSold: agg.ticketsSold,
        simulatedBookingValue: Math.round(agg.simulatedBookingValue * 100) / 100,
        isSimulatedValueOnly: true,
        simulatedNotice: SIMULATED_NOTICE
    };
};

const getAdminDashboard = async () => {
    const now = new Date();

    const [metrics, recentBookings, upcomingEvents, eventAnl, bookingAnl, catAnl] =
        await Promise.all([
            getAnalyticsOverview(),
            Booking.find({})
                .populate("user", "name email status")
                .populate("event", "name eventCode venue dateTime category")
                .sort({ bookedAt: -1 })
                .limit(6)
                .lean(),
            Event.find({
                dateTime: { $gt: now },
                status: { $nin: ["draft", "archived"] }
            })
                .sort({ dateTime: 1 })
                .limit(5)
                .lean(),
            getEventAnalytics({ limit: 5 }),
            getBookingAnalytics(),
            getCategoryAnalytics()
        ]);

    return {
        metrics,
        recentBookings,
        upcomingEvents,
        popularEvents: eventAnl.popularEvents,
        analytics: {
            trends: bookingAnl.trends,
            statusBreakdown: bookingAnl.statusBreakdown,
            categories: catAnl.categories
        },
        isSimulatedValueOnly: true,
        simulatedNotice: SIMULATED_NOTICE
    };
};

const listAdminEvents = async ({
    search,
    category,
    status,
    timeScope,
    page = 1,
    limit = 10
} = {}) => {
    const pagination = normalizePagination(page, limit);
    const query = {};

    if (search) {
        const regex = { $regex: escapeRegex(search), $options: "i" };
        query.$or = [{ name: regex }, { venue: regex }, { eventCode: regex }];
    }

    if (category && category !== "all") {
        query.category = category;
    }

    if (status && status !== "all") {
        query.status = status;
    }

    const now = new Date();
    if (timeScope === "upcoming") {
        query.dateTime = { $gt: now };
    } else if (timeScope === "past") {
        query.dateTime = { $lte: now };
    }

    const [events, total] = await Promise.all([
        Event.find(query)
            .sort({ dateTime: 1, createdAt: -1 })
            .skip(pagination.skip)
            .limit(pagination.limit)
            .lean(),
        Event.countDocuments(query)
    ]);

    return {
        events,
        pagination: {
            total,
            page: pagination.page,
            limit: pagination.limit,
            totalPages: Math.ceil(total / pagination.limit)
        }
    };
};

const createAdminEvent = async (payload) => {
    assertSalesWindow(payload.salesStartDate, payload.salesEndDate);

    const eventDate = new Date(payload.dateTime);
    const defaultShowTime = eventDate.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });

    const defaultShows =
        Array.isArray(payload.shows) && payload.shows.length > 0
            ? payload.shows
            : [
                  {
                      showDate: formatShowDateKey(eventDate),
                      showTimes: [defaultShowTime]
                  }
              ];

    const categories =
        Array.isArray(payload.ticketCategories) &&
        payload.ticketCategories.length > 0
            ? payload.ticketCategories
            : undefined;

    try {
        return await Event.create({
            ...payload,
            shows: defaultShows,
            ...(categories ? { ticketCategories: categories } : {})
        });
    } catch (error) {
        if (error.code === 11000) {
            throw createHttpError(409, "Event code already exists");
        }
        if (error.name === "ValidationError" || error.name === "CastError") {
            throw createHttpError(400, error.message);
        }
        throw error;
    }
};

const updateAdminEvent = async (eventId, payload) => {
    assertValidObjectId(eventId, "event");

    const existing = await Event.findById(eventId);
    if (!existing) {
        throw createHttpError(404, "Event not found");
    }

    assertSalesWindow(
        payload.salesStartDate !== undefined
            ? payload.salesStartDate
            : existing.salesStartDate,
        payload.salesEndDate !== undefined
            ? payload.salesEndDate
            : existing.salesEndDate
    );

    try {
        // Explicitly preserve existing Booking price snapshots untouched
        return await Event.findByIdAndUpdate(eventId, payload, {
            returnDocument: "after",
            runValidators: true
        });
    } catch (error) {
        if (error.code === 11000) {
            throw createHttpError(409, "Event code already exists");
        }
        if (error.name === "ValidationError" || error.name === "CastError") {
            throw createHttpError(400, error.message);
        }
        throw error;
    }
};

const deleteOrArchiveAdminEvent = async (eventId, { archive = false } = {}) => {
    assertValidObjectId(eventId, "event");

    if (archive) {
        const archived = await Event.findByIdAndUpdate(
            eventId,
            { status: "archived" },
            { returnDocument: "after" }
        );
        if (!archived) {
            throw createHttpError(404, "Event not found");
        }
        return archived;
    }

    return deleteEvent(eventId);
};

const listAdminBookings = async ({
    search,
    status,
    eventId,
    page = 1,
    limit = 10
} = {}) => {
    const pagination = normalizePagination(page, limit);
    const query = {};

    if (eventId) {
        assertValidObjectId(eventId, "event");
        query.event = eventId;
    }

    if (status && status !== "all") {
        if (status === "pending" || status === "expired") {
            query.reservationState = status;
        } else {
            query.status = status;
        }
    }

    if (search) {
        const regex = { $regex: escapeRegex(search), $options: "i" };
        const [matchedUsers, matchedEvents] = await Promise.all([
            User.find({ $or: [{ name: regex }, { email: regex }] })
                .select("_id")
                .lean(),
            Event.find({ $or: [{ name: regex }, { eventCode: regex }] })
                .select("_id")
                .lean()
        ]);

        query.$or = [
            { ticketNumber: regex },
            { user: { $in: matchedUsers.map((u) => u._id) } },
            { event: { $in: matchedEvents.map((e) => e._id) } },
            ...(mongoose.isValidObjectId(search) ? [{ _id: search }] : [])
        ];
    }

    const [bookings, total] = await Promise.all([
        Booking.find(query)
            .populate("user", "name email role status")
            .populate("event", "name eventCode venue category dateTime")
            .sort({ bookedAt: -1 })
            .skip(pagination.skip)
            .limit(pagination.limit)
            .lean(),
        Booking.countDocuments(query)
    ]);

    const bookingIds = bookings.map((b) => b._id);
    const tickets = await Ticket.find({ booking: { $in: bookingIds } })
        .select("booking ticketNumber bookingReference status issuedAt checkedInAt")
        .lean();
    const ticketMap = new Map(tickets.map((t) => [t.booking.toString(), t]));

    const enriched = bookings.map((booking) => ({
        ...booking,
        ticket: ticketMap.get(booking._id.toString()) || null
    }));

    return {
        bookings: enriched,
        pagination: {
            total,
            page: pagination.page,
            limit: pagination.limit,
            totalPages: Math.ceil(total / pagination.limit)
        }
    };
};

const cancelAdminBooking = async (bookingId) => {
    assertValidObjectId(bookingId, "booking");

    return runInTransaction(async (session) => {
        const booking = await Booking.findById(bookingId).session(session);
        if (!booking) {
            throw createHttpError(404, "Booking not found");
        }

        if (booking.status === "cancelled") {
            throw createHttpError(409, "Booking is already cancelled");
        }

        const event = await Event.findById(booking.event).session(session);
        if (!event) {
            throw createHttpError(404, "Event not found");
        }

        if (new Date(event.dateTime) <= new Date()) {
            throw createHttpError(400, "Cannot cancel booking for a past event");
        }

        const cancelled = await Booking.findOneAndUpdate(
            { _id: bookingId, status: "confirmed" },
            {
                status: "cancelled",
                bookingStatus: "CANCELLED",
                reservationState: "cancelled",
                cancelledAt: new Date()
            },
            { returnDocument: "after", session }
        );

        if (!cancelled) {
            throw createHttpError(409, "Booking is already cancelled");
        }

        const hasCategoryRestore =
            Array.isArray(event.ticketCategories) &&
            event.ticketCategories.length > 0 &&
            Array.isArray(booking.ticketSelections) &&
            booking.ticketSelections.length > 0;

        if (hasCategoryRestore) {
            const inc = { seatsAvailable: booking.tickets };
            const arrayFilters = [];
            booking.ticketSelections.forEach((sel, index) => {
                const alias = `cat${index}`;
                inc[`ticketCategories.$[${alias}].seatsAvailable`] = sel.quantity;
                arrayFilters.push({ [`${alias}.name`]: sel.categoryName });
            });
            await Event.findByIdAndUpdate(
                booking.event,
                { $inc: inc },
                { arrayFilters, session }
            );
        } else {
            await Event.findByIdAndUpdate(
                booking.event,
                { $inc: { seatsAvailable: booking.tickets } },
                { session }
            );
        }

        if (booking.ticketNumber) {
            await Ticket.findOneAndUpdate(
                { booking: booking._id },
                { status: "CANCELLED" },
                { session }
            );
        }

        return cancelled;
    });
};

const listAdminUsers = async ({
    search,
    role,
    status,
    page = 1,
    limit = 10
} = {}) => {
    const pagination = normalizePagination(page, limit);
    const query = {};

    if (search) {
        const regex = { $regex: escapeRegex(search), $options: "i" };
        query.$or = [{ name: regex }, { email: regex }];
    }

    if (role && role !== "ALL") {
        query.role = role;
    }

    if (status && status !== "ALL") {
        query.status = status;
    }

    const [users, total] = await Promise.all([
        User.find(query)
            .select("name email phone role status authProvider createdAt")
            .sort({ createdAt: -1 })
            .skip(pagination.skip)
            .limit(pagination.limit)
            .lean(),
        User.countDocuments(query)
    ]);

    const userIds = users.map((u) => u._id);
    const bookingStats = await Booking.aggregate([
        { $match: { user: { $in: userIds } } },
        {
            $group: {
                _id: "$user",
                bookingCount: { $sum: 1 },
                simulatedTotalSpent: {
                    $sum: {
                        $cond: [{ $eq: ["$status", "confirmed"] }, "$totalPrice", 0]
                    }
                }
            }
        }
    ]);

    const statsMap = new Map(bookingStats.map((s) => [s._id.toString(), s]));

    const enriched = users.map((user) => {
        const stat = statsMap.get(user._id.toString());
        return {
            ...user,
            status: user.status || "ACTIVE",
            bookingCount: stat?.bookingCount || 0,
            simulatedTotalSpent:
                Math.round((stat?.simulatedTotalSpent || 0) * 100) / 100
        };
    });

    return {
        users: enriched,
        pagination: {
            total,
            page: pagination.page,
            limit: pagination.limit,
            totalPages: Math.ceil(total / pagination.limit)
        }
    };
};

const getAdminUserDetails = async (userId) => {
    assertValidObjectId(userId, "user");

    const user = await User.findById(userId)
        .select("name email phone role status authProvider createdAt")
        .lean();

    if (!user) {
        throw createHttpError(404, "User not found");
    }

    const bookings = await Booking.find({ user: userId })
        .populate("event", "name eventCode venue category dateTime")
        .sort({ bookedAt: -1 })
        .limit(25)
        .lean();

    return {
        user: {
            ...user,
            status: user.status || "ACTIVE"
        },
        bookings
    };
};

const updateAdminUserStatus = async (userId, nextStatus, actingAdminId) => {
    assertValidObjectId(userId, "user");

    if (actingAdminId && userId.toString() === actingAdminId.toString()) {
        throw createHttpError(
            400,
            "Administrators cannot restrict or modify their own active status"
        );
    }

    const update =
        nextStatus === "RESTRICTED"
            ? { status: nextStatus, $inc: { tokenVersion: 1 } }
            : { status: nextStatus };

    const updated = await User.findByIdAndUpdate(userId, update, {
        returnDocument: "after",
        runValidators: true
    })
        .select("name email phone role status authProvider createdAt")
        .lean();

    if (!updated) {
        throw createHttpError(404, "User not found");
    }

    return updated;
};

export {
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
};
