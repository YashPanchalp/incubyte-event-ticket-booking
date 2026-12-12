import mongoose from "mongoose";
import Event from "../models/Event.js";
import Booking from "../models/Booking.js";
import createHttpError from "../utils/createHttpError.js";
import runInTransaction from "../utils/transaction.js";

const assertValidObjectId = (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw createHttpError(400, "Invalid event ID");
    }
};

const normalizePagination = (page = 1, limit = 10) => {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    const safePage = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const safeLimit =
        Number.isInteger(parsedLimit) && parsedLimit >= 1 && parsedLimit <= 100
            ? parsedLimit
            : 10;

    return {
        page: safePage,
        limit: safeLimit,
        skip: (safePage - 1) * safeLimit
    };
};

const formatPaginatedEvents = (events, total, pagination) => ({
    events,
    pagination: {
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: Math.ceil(total / pagination.limit)
    }
});

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const normalizeEndDate = (endDate) => {
    const parsed = new Date(endDate);
    const isMidnightUtc =
        parsed.getUTCHours() === 0 &&
        parsed.getUTCMinutes() === 0 &&
        parsed.getUTCSeconds() === 0 &&
        parsed.getUTCMilliseconds() === 0;

    if (isMidnightUtc) {
        parsed.setUTCHours(23, 59, 59, 999);
    }

    return parsed;
};

const createEvent = async (eventData) => {
    try {
        return await Event.create(eventData);
    } catch (error) {
        if (error.code === 11000) {
            throw createHttpError(409, "Event code already exists");
        }

        if (error.name === "ValidationError") {
            throw createHttpError(400, error.message);
        }

        throw error;
    }
};

const getUpcomingEvents = async ({ page = 1, limit = 10 } = {}) => {
    const pagination = normalizePagination(page, limit);
    const filter = {
        dateTime: { $gt: new Date() },
        status: { $nin: ["draft", "archived"] }
    };

    const [events, total] = await Promise.all([
        Event.find(filter)
            .sort({ dateTime: 1 })
            .skip(pagination.skip)
            .limit(pagination.limit)
            .lean(),
        Event.countDocuments(filter)
    ]);

    return formatPaginatedEvents(events, total, pagination);
};

const searchEvents = async (filters = {}) => {
    const {
        name,
        venue,
        category,
        startDate,
        endDate,
        minPrice,
        maxPrice,
        page,
        limit
    } = filters;

    const pagination = normalizePagination(page, limit);
    const query = {
        dateTime: { $gt: new Date() },
        status: { $nin: ["draft", "archived"] }
    };

    if (name) {
        query.name = {
            $regex: escapeRegex(name),
            $options: "i"
        };
    }

    if (venue) {
        query.venue = {
            $regex: escapeRegex(venue),
            $options: "i"
        };
    }

    if (category) {
        query.category = category;
    }

    if (startDate || endDate) {
        const parsedStart = startDate ? new Date(startDate) : undefined;
        const parsedEnd = endDate ? normalizeEndDate(endDate) : undefined;

        if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
            throw createHttpError(400, "Start date cannot be after end date");
        }

        query.dateTime = {
            ...query.dateTime,
            ...(parsedStart && { $gte: parsedStart }),
            ...(parsedEnd && { $lte: parsedEnd })
        };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
        const parsedMin = minPrice !== undefined ? Number(minPrice) : undefined;
        const parsedMax = maxPrice !== undefined ? Number(maxPrice) : undefined;

        if (parsedMin !== undefined && parsedMax !== undefined && parsedMin > parsedMax) {
            throw createHttpError(400, "Minimum price cannot exceed maximum price");
        }

        query.ticketPrice = {
            ...(parsedMin !== undefined && { $gte: parsedMin }),
            ...(parsedMax !== undefined && { $lte: parsedMax })
        };
    }

    const [events, total] = await Promise.all([
        Event.find(query)
            .sort({ dateTime: 1 })
            .skip(pagination.skip)
            .limit(pagination.limit)
            .lean(),
        Event.countDocuments(query)
    ]);

    return formatPaginatedEvents(events, total, pagination);
};

const updateEvent = async (eventId, updateData) => {
    assertValidObjectId(eventId);

    try {
        const event = await Event.findByIdAndUpdate(
            eventId,
            updateData,
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!event) {
            throw createHttpError(404, "Event not found");
        }

        return event;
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

const deleteEvent = async (eventId) => {
    assertValidObjectId(eventId);

    return runInTransaction(async (session) => {
        const activeBookings = await Booking.exists({
            event: eventId,
            status: "confirmed"
        }).session(session);

        if (activeBookings) {
            throw createHttpError(409, "Cannot delete an event with confirmed bookings");
        }

        const event = await Event.findByIdAndDelete(eventId, { session });

        if (!event) {
            throw createHttpError(404, "Event not found");
        }

        return event;
    });
};

const addEventSeats = async (eventId, seats) => {
    assertValidObjectId(eventId);

    if (!Number.isInteger(seats) || seats < 1) {
        throw createHttpError(400, "Seats must be a positive whole number");
    }

    const now = new Date();
    const updated = await Event.findOneAndUpdate(
        {
            _id: eventId,
            dateTime: { $gt: now }
        },
        { $inc: { seatsAvailable: seats } },
        { returnDocument: "after", runValidators: true }
    );

    if (!updated) {
        const existing = await Event.findById(eventId).lean();

        if (!existing) {
            throw createHttpError(404, "Event not found");
        }

        throw createHttpError(400, "Cannot add seats to a past event");
    }

    return updated;
};

const formatEventDetailsDto = (event, currentUserId) => {
    const interestedList = Array.isArray(event.interestedUsers)
        ? event.interestedUsers
        : [];
    const userIdStr = currentUserId ? currentUserId.toString() : null;
    const isInterested = userIdStr
        ? interestedList.some((id) => id.toString() === userIdStr)
        : false;

    const { interestedUsers, ...rest } = event;

    return {
        ...rest,
        interestedCount: interestedList.length,
        isInterested,
        isPast: new Date(event.dateTime) <= new Date()
    };
};

const getEventById = async (eventId, requesterOrId = null) => {
    assertValidObjectId(eventId);

    const event = await Event.findById(eventId).lean();

    if (!event) {
        throw createHttpError(404, "Event not found");
    }

    const requesterRole =
        requesterOrId && typeof requesterOrId === "object" && requesterOrId.role
            ? requesterOrId.role
            : null;
    const currentUserId =
        requesterOrId && typeof requesterOrId === "object" && requesterOrId._id
            ? requesterOrId._id
            : requesterOrId;

    if (
        requesterRole !== "ADMIN" &&
        (event.status === "draft" || event.status === "archived")
    ) {
        throw createHttpError(404, "Event not found");
    }

    return formatEventDetailsDto(event, currentUserId);
};

const toggleEventInterest = async (eventId, userId) => {
    assertValidObjectId(eventId);

    const existing = await Event.findById(eventId).select("interestedUsers").lean();

    if (!existing) {
        throw createHttpError(404, "Event not found");
    }

    const userIdStr = userId.toString();
    const alreadyInterested = Array.isArray(existing.interestedUsers)
        ? existing.interestedUsers.some((id) => id.toString() === userIdStr)
        : false;

    const updateOp = alreadyInterested
        ? { $pull: { interestedUsers: userId } }
        : { $addToSet: { interestedUsers: userId } };

    const updated = await Event.findByIdAndUpdate(eventId, updateOp, {
        returnDocument: "after"
    }).lean();

    const interestedList = Array.isArray(updated?.interestedUsers)
        ? updated.interestedUsers
        : [];

    return {
        interestedCount: interestedList.length,
        isInterested: interestedList.some((id) => id.toString() === userIdStr)
    };
};

export {
    createEvent,
    getUpcomingEvents,
    searchEvents,
    getEventById,
    toggleEventInterest,
    updateEvent,
    deleteEvent,
    addEventSeats
};
