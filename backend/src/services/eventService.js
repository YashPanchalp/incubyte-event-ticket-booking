import Event from "../models/Event.js";
import Booking from "../models/Booking.js";

const createEvent = async (eventData) => {
    try {
        return await Event.create(eventData);
    } catch (error) {
        if (error.code === 11000) {
            const duplicateError = new Error(
                "Event code already exists"
            );

            duplicateError.statusCode = 409;
            throw duplicateError;
        }

        throw error;
    }
};

const getUpcomingEvents = async ({ page = 1, limit = 10 }) => {
    const now = new Date();

    const skip = (page - 1) * limit;

    const filter = {
        dateTime: { $gt: now }
    };

    const [events, total] = await Promise.all([
        Event.find(filter)
            .sort({ dateTime: 1 })
            .skip(skip)
            .limit(limit),

        Event.countDocuments(filter)
    ]);

    return {
        events,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    };
};

const searchEvents = async (filters) => {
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

    const query = {
        dateTime: { $gt: new Date() }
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
        query.dateTime = {
            ...query.dateTime,
            ...(startDate && { $gte: startDate }),
            ...(endDate && {
                $lte: new Date(
                    new Date(endDate).setUTCHours(23, 59, 59, 999)
                )
            })
        };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
        query.ticketPrice = {
            ...(minPrice !== undefined && { $gte: minPrice }),
            ...(maxPrice !== undefined && { $lte: maxPrice })
        };
    }

    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
        Event.find(query)
            .sort({ dateTime: 1 })
            .skip(skip)
            .limit(limit),

        Event.countDocuments(query)
    ]);

    return {
        events,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    };
};

const updateEvent = async (eventId, updateData) => {
    try {
        const event = await Event.findByIdAndUpdate(
            eventId,
            updateData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!event) {
            const error = new Error("Event not found");
            error.statusCode = 404;
            throw error;
        }

        return event;
    } catch (error) {
        if (error.code === 11000) {
            const duplicateError = new Error(
                "Event code already exists"
            );

            duplicateError.statusCode = 409;
            throw duplicateError;
        }

        throw error;
    }
};

const deleteEvent = async (eventId) => {
    const event = await Event.findById(eventId);

    if (!event) {
        const error = new Error("Event not found");
        error.statusCode = 404;
        throw error;
    }

    const activeBookings = await Booking.exists({
        event: eventId,
        status: "confirmed"
    });

    if (activeBookings) {
        const error = new Error(
            "Cannot delete an event with confirmed bookings"
        );

        error.statusCode = 409;
        throw error;
    }

    await event.deleteOne();

    return event;
};

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

export {
    createEvent,
    getUpcomingEvents,
    searchEvents,
    updateEvent,
    deleteEvent
};