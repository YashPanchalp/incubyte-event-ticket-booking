import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import createHttpError from "../utils/createHttpError.js";

const assertValidObjectId = (id, label) => {
    if (!mongoose.isValidObjectId(id)) {
        throw createHttpError(400, `Invalid ${label} ID`);
    }
};

const extractUserId = (requester) => {
    const id = requester && typeof requester === "object" && requester._id
        ? requester._id
        : requester;

    return id ? id.toString() : "";
};

const assertBookingAccess = (booking, requester) => {
    const ownerId = booking.user.toString();
    const requesterId = extractUserId(requester);

    if (ownerId !== requesterId && requester?.role !== "ADMIN") {
        throw createHttpError(403, "You do not have permission to access this booking");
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

const runInTransaction = async (work) => {
    const session = await mongoose.startSession();

    try {
        let result;
        await session.withTransaction(async () => {
            result = await work(session);
        });
        return result;
    } finally {
        await session.endSession();
    }
};

const bookTickets = async (eventId, userId, tickets) => {
    assertValidObjectId(eventId, "event");

    if (!Number.isInteger(tickets) || tickets < 1) {
        throw createHttpError(400, "Tickets must be a positive whole number");
    }

    return runInTransaction(async (session) => {
        const now = new Date();

        // Atomically verify upcoming event + seat capacity and reserve seats under MongoDB write lock.
        const updatedEvent = await Event.findOneAndUpdate(
            {
                _id: eventId,
                dateTime: { $gt: now },
                seatsAvailable: { $gte: tickets }
            },
            { $inc: { seatsAvailable: -tickets } },
            { returnDocument: "after", session }
        );

        if (!updatedEvent) {
            const existingEvent = await Event.findById(eventId).session(session).lean();

            if (!existingEvent) {
                throw createHttpError(404, "Event not found");
            }

            if (existingEvent.dateTime <= now) {
                throw createHttpError(400, "Cannot book tickets for a past event");
            }

            throw createHttpError(409, "Insufficient seats available");
        }

        const totalPrice = Number((updatedEvent.ticketPrice * tickets).toFixed(2));

        const [booking] = await Booking.create(
            [
                {
                    user: userId,
                    event: updatedEvent._id || eventId,
                    tickets,
                    totalPrice,
                    status: "confirmed"
                }
            ],
            { session }
        );

        return booking;
    });
};

const createBooking = (userId, { eventId, tickets }) =>
    bookTickets(eventId, userId, tickets);

const getUserBookings = async (userId, { page = 1, limit = 10, status } = {}) => {
    const pagination = normalizePagination(page, limit);
    const filter = {
        user: userId,
        ...(status && { status })
    };

    const [bookings, total] = await Promise.all([
        Booking.find(filter)
            .populate("event", "eventCode name venue category dateTime ticketPrice")
            .sort({ bookedAt: -1, createdAt: -1 })
            .skip(pagination.skip)
            .limit(pagination.limit)
            .lean(),
        Booking.countDocuments(filter)
    ]);

    return {
        bookings,
        pagination: {
            total,
            page: pagination.page,
            limit: pagination.limit,
            totalPages: Math.ceil(total / pagination.limit)
        }
    };
};

const getMyBookings = (userId, options) => getUserBookings(userId, options);

const getBookingById = async (bookingId, requester) => {
    assertValidObjectId(bookingId, "booking");

    const booking = await Booking.findById(bookingId)
        .populate("event", "eventCode name venue category dateTime ticketPrice")
        .lean();

    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    assertBookingAccess(booking, requester);

    return booking;
};

const cancelBooking = async (bookingId, requester) => {
    assertValidObjectId(bookingId, "booking");
    const requesterId = extractUserId(requester);

    return runInTransaction(async (session) => {
        const booking = await Booking.findById(bookingId).session(session);

        if (!booking) {
            throw createHttpError(404, "Booking not found");
        }

        if (booking.user.toString() !== requesterId) {
            throw createHttpError(403, "You cannot cancel another user's booking");
        }

        if (booking.status === "cancelled") {
            throw createHttpError(409, "Booking is already cancelled");
        }

        const event = await Event.findById(booking.event).session(session);

        if (!event) {
            throw createHttpError(404, "Event not found");
        }

        if (event.dateTime <= new Date()) {
            throw createHttpError(400, "Cannot cancel booking for a past event");
        }

        // Conditional atomic update ensures a booking can transition confirmed -> cancelled once.
        const cancelledBooking = await Booking.findOneAndUpdate(
            { _id: bookingId, user: requesterId, status: "confirmed" },
            { status: "cancelled", cancelledAt: new Date() },
            { returnDocument: "after", session }
        );

        if (!cancelledBooking) {
            throw createHttpError(409, "Booking is already cancelled");
        }

        await Event.findByIdAndUpdate(
            booking.event,
            { $inc: { seatsAvailable: booking.tickets } },
            { session }
        );

        return cancelledBooking;
    });
};

export {
    bookTickets,
    createBooking,
    getUserBookings,
    getMyBookings,
    getBookingById,
    cancelBooking
};
