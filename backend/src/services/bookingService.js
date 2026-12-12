import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import calculateBookingPrice from "../utils/calculateBookingPrice.js";
import createHttpError from "../utils/createHttpError.js";
import runInTransaction from "../utils/transaction.js";
import { generateTicketForBooking } from "./ticketService.js";

const PENDING_HOLD_MINUTES = Number(process.env.BOOKING_HOLD_MINUTES || 10);
const DEFAULT_SEAT_LAYOUT = {
    rows: ["A", "B", "C", "D"],
    seatsPerRow: 8
};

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

const formatShowDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const deriveShowConfig = (event) => {
    if (Array.isArray(event?.shows) && event.shows.length > 0) {
        return event.shows;
    }

    const eventDate = new Date(event.dateTime);
    const showTime = eventDate.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });

    return [
        {
            showDate: formatShowDateKey(eventDate),
            showTimes: [showTime]
        }
    ];
};

const deriveTicketCategories = (event) => {
    if (Array.isArray(event?.ticketCategories) && event.ticketCategories.length > 0) {
        return event.ticketCategories;
    }

    return [
        {
            name: "standard",
            label: "Standard Pass",
            price: event.ticketPrice,
            seatsAvailable: event.seatsAvailable,
            description: "General event admission ticket"
        }
    ];
};

const deriveSeatLayout = (event) => {
    if (event?.bookingType !== "seated") {
        return null;
    }

    const rows =
        Array.isArray(event?.seatLayout?.rows) && event.seatLayout.rows.length > 0
            ? event.seatLayout.rows
            : DEFAULT_SEAT_LAYOUT.rows;
    const seatsPerRow =
        event?.seatLayout?.seatsPerRow || DEFAULT_SEAT_LAYOUT.seatsPerRow;

    return { rows, seatsPerRow };
};

const buildValidSeatSet = (layout) => {
    const valid = new Set();
    if (!layout) return valid;

    for (const row of layout.rows) {
        for (let col = 1; col <= layout.seatsPerRow; col += 1) {
            valid.add(`${row}${col}`);
        }
    }
    return valid;
};

const buildRestoreInventoryOperation = (booking, event) => {
    const hasCategoryInventory =
        Array.isArray(event?.ticketCategories) &&
        event.ticketCategories.length > 0 &&
        Array.isArray(booking.ticketSelections) &&
        booking.ticketSelections.length > 0;

    if (!hasCategoryInventory) {
        return {
            update: { $inc: { seatsAvailable: booking.tickets } },
            options: {}
        };
    }

    const inc = { seatsAvailable: booking.tickets };
    const arrayFilters = [];

    booking.ticketSelections.forEach((sel, index) => {
        const alias = `cat${index}`;
        inc[`ticketCategories.$[${alias}].seatsAvailable`] = sel.quantity;
        arrayFilters.push({ [`${alias}.name`]: sel.categoryName });
    });

    return {
        update: { $inc: inc },
        options: { arrayFilters }
    };
};

const releaseExpiredReservations = async (scopeFilter = {}) => {
    const now = new Date();
    const expiredCandidates = await Booking.find({
        ...scopeFilter,
        status: "confirmed",
        reservationState: "pending",
        expiresAt: { $ne: null, $lte: now }
    })
        .select("_id")
        .lean();

    if (expiredCandidates.length === 0) {
        return 0;
    }

    let releasedCount = 0;

    for (const candidate of expiredCandidates) {
        const released = await runInTransaction(async (session) => {
            const expiredBooking = await Booking.findOneAndUpdate(
                {
                    _id: candidate._id,
                    status: "confirmed",
                    reservationState: "pending",
                    expiresAt: { $lte: now }
                },
                {
                    status: "cancelled",
                    reservationState: "expired",
                    cancelledAt: now
                },
                { returnDocument: "after", session }
            );

            if (!expiredBooking) {
                return false;
            }

            const event = await Event.findById(expiredBooking.event)
                .session(session)
                .lean();

            if (event) {
                const { update, options } = buildRestoreInventoryOperation(
                    expiredBooking,
                    event
                );
                await Event.findByIdAndUpdate(
                    expiredBooking.event,
                    update,
                    { ...options, session }
                );
            }

            return true;
        });

        if (released) {
            releasedCount += 1;
        }
    }

    return releasedCount;
};

const assertShowDateAndTime = (shows, showDate, showTime) => {
    const matchedDate = shows.find((item) => item.showDate === showDate);
    if (!matchedDate) {
        throw createHttpError(400, "Selected show date is not available for this event");
    }

    const normalizedTimes = (matchedDate.showTimes || []).map((t) =>
        t.trim().toLowerCase()
    );
    if (!normalizedTimes.includes(showTime.trim().toLowerCase())) {
        throw createHttpError(400, "Selected show time is not available for this date");
    }
};

const assertSeatRules = ({
    bookingType,
    seatLayout,
    selectedSeats,
    totalTickets
}) => {
    if (bookingType !== "seated") {
        if (selectedSeats.length > 0) {
            throw createHttpError(
                400,
                "Seat selection is not supported for general admission events"
            );
        }
        return [];
    }

    const normalizedSeats = selectedSeats.map((s) => s.trim().toUpperCase());
    if (new Set(normalizedSeats).size !== normalizedSeats.length) {
        throw createHttpError(400, "Duplicate seats cannot be selected");
    }

    if (normalizedSeats.length !== totalTickets) {
        throw createHttpError(
            400,
            `Please select exactly ${totalTickets} ${
                totalTickets === 1 ? "seat" : "seats"
            }`
        );
    }

    const validSeats = buildValidSeatSet(seatLayout);
    for (const seat of normalizedSeats) {
        if (!validSeats.has(seat)) {
            throw createHttpError(400, `Seat ${seat} does not exist in this venue layout`);
        }
    }

    return normalizedSeats;
};

const getEventAvailability = async (eventId) => {
    assertValidObjectId(eventId, "event");

    await releaseExpiredReservations({ event: eventId });

    const event = await Event.findById(eventId).lean();
    if (!event) {
        throw createHttpError(404, "Event not found");
    }

    const shows = deriveShowConfig(event);
    const ticketCategories = deriveTicketCategories(event);
    const bookingType = event.bookingType || "general";
    const maxTicketsPerBooking = event.maxTicketsPerBooking || 10;
    const seatLayout = deriveSeatLayout(event);

    const reservedSeatsByShow = {};
    if (bookingType === "seated") {
        const activeSeatBookings = await Booking.find({
            event: eventId,
            status: "confirmed",
            "selectedSeats.0": { $exists: true }
        })
            .select("showDate showTime selectedSeats")
            .lean();

        for (const item of activeSeatBookings) {
            const key = `${item.showDate || ""}|${item.showTime || ""}`;
            if (!reservedSeatsByShow[key]) {
                reservedSeatsByShow[key] = [];
            }
            reservedSeatsByShow[key].push(...(item.selectedSeats || []));
        }

        for (const key of Object.keys(reservedSeatsByShow)) {
            reservedSeatsByShow[key] = Array.from(new Set(reservedSeatsByShow[key]));
        }
    }

    return {
        eventId: event._id,
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime,
        isPast: new Date(event.dateTime) <= new Date(),
        bookingType,
        maxTicketsPerBooking,
        seatsAvailable: event.seatsAvailable,
        shows,
        ticketCategories,
        seatLayout,
        reservedSeatsByShow
    };
};

const validateBookingSelection = async (payload) => {
    const {
        eventId,
        showDate,
        showTime,
        selections,
        selectedSeats = []
    } = payload;

    assertValidObjectId(eventId, "event");
    await releaseExpiredReservations({ event: eventId });

    const event = await Event.findById(eventId).lean();
    if (!event) {
        throw createHttpError(404, "Event not found");
    }

    if (new Date(event.dateTime) <= new Date()) {
        throw createHttpError(400, "Cannot book tickets for a past event");
    }

    if (event.status === "draft" || event.status === "archived") {
        throw createHttpError(400, "Event is not open for bookings");
    }

    const nowMs = Date.now();
    if (event.salesStartDate && new Date(event.salesStartDate).getTime() > nowMs) {
        throw createHttpError(400, "Ticket sales have not started yet");
    }
    if (event.salesEndDate && new Date(event.salesEndDate).getTime() < nowMs) {
        throw createHttpError(400, "Ticket sales window has ended for this event");
    }

    const shows = deriveShowConfig(event);
    assertShowDateAndTime(shows, showDate, showTime);

    const categories = deriveTicketCategories(event);
    const maxTicketsPerBooking = event.maxTicketsPerBooking || 10;

    const priceResult = calculateBookingPrice({
        selections,
        categories,
        maxTicketsPerBooking
    });

    if (event.seatsAvailable < priceResult.totalTickets) {
        throw createHttpError(409, "Insufficient seats available");
    }

    for (const sel of priceResult.normalizedSelections) {
        const cat = categories.find((c) => c.name === sel.categoryName);
        if (!cat || cat.seatsAvailable < sel.quantity) {
            throw createHttpError(
                409,
                `Insufficient seats left in ${cat?.label || sel.categoryName}`
            );
        }
    }

    const bookingType = event.bookingType || "general";
    const seatLayout = deriveSeatLayout(event);
    const normalizedSeats = assertSeatRules({
        bookingType,
        seatLayout,
        selectedSeats,
        totalTickets: priceResult.totalTickets
    });

    if (bookingType === "seated" && normalizedSeats.length > 0) {
        const conflicting = await Booking.exists({
            event: eventId,
            showDate,
            showTime,
            status: "confirmed",
            selectedSeats: { $in: normalizedSeats }
        });

        if (conflicting) {
            throw createHttpError(
                409,
                "One or more selected seats are already reserved"
            );
        }
    }

    return {
        eventId: event._id,
        showDate,
        showTime,
        bookingType,
        totalTickets: priceResult.totalTickets,
        selections: priceResult.normalizedSelections,
        selectedSeats: normalizedSeats,
        priceBreakdown: {
            subtotal: priceResult.subtotal,
            convenienceFee: priceResult.convenienceFee,
            taxAmount: priceResult.taxAmount,
            total: priceResult.total
        }
    };
};

const createStep7Booking = async (userId, payload) => {
    const {
        eventId,
        showDate,
        showTime,
        selections,
        selectedSeats = []
    } = payload;

    assertValidObjectId(eventId, "event");
    await releaseExpiredReservations({ event: eventId });

    return runInTransaction(async (session) => {
        const now = new Date();
        const event = await Event.findById(eventId).session(session).lean();

        if (!event) {
            throw createHttpError(404, "Event not found");
        }

        if (new Date(event.dateTime) <= now) {
            throw createHttpError(400, "Cannot book tickets for a past event");
        }

        if (event.status === "draft" || event.status === "archived") {
            throw createHttpError(400, "Event is not open for bookings");
        }

        if (event.salesStartDate && new Date(event.salesStartDate) > now) {
            throw createHttpError(400, "Ticket sales have not started yet");
        }

        if (event.salesEndDate && new Date(event.salesEndDate) < now) {
            throw createHttpError(400, "Ticket sales window has ended for this event");
        }

        const shows = deriveShowConfig(event);
        assertShowDateAndTime(shows, showDate, showTime);

        const categories = deriveTicketCategories(event);
        const maxTicketsPerBooking = event.maxTicketsPerBooking || 10;

        const priceResult = calculateBookingPrice({
            selections,
            categories,
            maxTicketsPerBooking
        });

        const bookingType = event.bookingType || "general";
        const seatLayout = deriveSeatLayout(event);
        const normalizedSeats = assertSeatRules({
            bookingType,
            seatLayout,
            selectedSeats,
            totalTickets: priceResult.totalTickets
        });

        if (bookingType === "seated" && normalizedSeats.length > 0) {
            const conflicting = await Booking.exists({
                event: eventId,
                showDate,
                showTime,
                status: "confirmed",
                selectedSeats: { $in: normalizedSeats }
            }).session(session);

            if (conflicting) {
                throw createHttpError(
                    409,
                    "One or more selected seats are already reserved"
                );
            }
        }

        const hasExplicitCategories =
            Array.isArray(event.ticketCategories) &&
            event.ticketCategories.length > 0;

        const filter = {
            _id: eventId,
            dateTime: { $gt: now },
            seatsAvailable: { $gte: priceResult.totalTickets }
        };
        const incUpdate = {
            seatsAvailable: -priceResult.totalTickets
        };
        const arrayFilters = [];

        if (hasExplicitCategories) {
            filter.$and = priceResult.normalizedSelections.map((sel) => ({
                ticketCategories: {
                    $elemMatch: {
                        name: sel.categoryName,
                        seatsAvailable: { $gte: sel.quantity }
                    }
                }
            }));

            priceResult.normalizedSelections.forEach((sel, index) => {
                const alias = `cat${index}`;
                incUpdate[`ticketCategories.$[${alias}].seatsAvailable`] = -sel.quantity;
                arrayFilters.push({ [`${alias}.name`]: sel.categoryName });
            });
        }

        const updatedEvent = await Event.findOneAndUpdate(
            filter,
            { $inc: incUpdate },
            {
                returnDocument: "after",
                session,
                ...(arrayFilters.length > 0 ? { arrayFilters } : {})
            }
        );

        if (!updatedEvent) {
            throw createHttpError(
                409,
                "Insufficient seats available for the selected category"
            );
        }

        const expiresAt = new Date(
            now.getTime() + PENDING_HOLD_MINUTES * 60 * 1000
        );

        try {
            const [booking] = await Booking.create(
                [
                    {
                        user: userId,
                        event: updatedEvent._id,
                        tickets: priceResult.totalTickets,
                        totalPrice: priceResult.total,
                        showDate,
                        showTime,
                        ticketSelections: priceResult.normalizedSelections,
                        selectedSeats: normalizedSeats,
                        priceBreakdown: {
                            subtotal: priceResult.subtotal,
                            convenienceFee: priceResult.convenienceFee,
                            taxAmount: priceResult.taxAmount,
                            total: priceResult.total
                        },
                        reservationState: "pending",
                        expiresAt,
                        status: "confirmed"
                    }
                ],
                { session }
            );

            return booking;
        } catch (error) {
            if (error?.code === 11000) {
                throw createHttpError(
                    409,
                    "One or more selected seats are already reserved"
                );
            }
            throw error;
        }
    });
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

        if (updatedEvent.status === "draft" || updatedEvent.status === "archived") {
            throw createHttpError(400, "Event is not open for bookings");
        }

        if (
            updatedEvent.salesStartDate &&
            new Date(updatedEvent.salesStartDate) > now
        ) {
            throw createHttpError(400, "Ticket sales have not started yet");
        }

        if (
            updatedEvent.salesEndDate &&
            new Date(updatedEvent.salesEndDate) < now
        ) {
            throw createHttpError(
                400,
                "Ticket sales window has ended for this event"
            );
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

const getMyBookingsForUser = async (userId, options = {}) => {
    await releaseExpiredReservations({ user: userId });
    return getUserBookings(userId, options);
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
            {
                status: "cancelled",
                ...(booking.bookingStatus ? { bookingStatus: "CANCELLED" } : {}),
                ...(booking.reservationState ? { reservationState: "cancelled" } : {}),
                cancelledAt: new Date()
            },
            { returnDocument: "after", session }
        );

        if (!cancelledBooking) {
            throw createHttpError(409, "Booking is already cancelled");
        }

        if (booking.ticketNumber) {
            await Ticket.findOneAndUpdate(
                { booking: booking._id },
                { status: "CANCELLED" },
                { session }
            );
        }

        const hasCategoryRestore =
            Array.isArray(event.ticketCategories) &&
            event.ticketCategories.length > 0 &&
            Array.isArray(booking.ticketSelections) &&
            booking.ticketSelections.length > 0;

        if (hasCategoryRestore) {
            const { update, options } = buildRestoreInventoryOperation(
                booking,
                event
            );
            await Event.findByIdAndUpdate(booking.event, update, {
                ...options,
                session
            });
        } else {
            await Event.findByIdAndUpdate(
                booking.event,
                { $inc: { seatsAvailable: booking.tickets } },
                { session }
            );
        }

        return cancelledBooking;
    });
};

const confirmBookingWithMockPayment = async (bookingId, requester) => {
    assertValidObjectId(bookingId, "booking");
    const requesterId = extractUserId(requester);

    const initialBooking = await Booking.findById(bookingId);
    if (!initialBooking) {
        throw createHttpError(404, "Booking not found");
    }

    if (initialBooking.user.toString() !== requesterId) {
        throw createHttpError(
            403,
            "You do not have permission to confirm this booking"
        );
    }

    await releaseExpiredReservations({ _id: initialBooking._id });

    const txResult = await runInTransaction(async (session) => {
        const now = new Date();
        const booking = await Booking.findById(bookingId).session(session);
        if (!booking) {
            throw createHttpError(404, "Booking not found");
        }

        if (booking.user.toString() !== requesterId) {
            throw createHttpError(
                403,
                "You do not have permission to confirm this booking"
            );
        }

        if (
            booking.status === "cancelled" ||
            booking.reservationState === "expired"
        ) {
            return { expired: true };
        }

        if (
            booking.bookingStatus === "CONFIRMED" ||
            booking.paymentStatus === "SIMULATED" ||
            booking.paymentStatus === "paid"
        ) {
            throw createHttpError(409, "Booking is already confirmed");
        }

        const event = await Event.findById(booking.event).session(session).lean();
        if (!event) {
            throw createHttpError(404, "Event not found");
        }

        if (new Date(event.dateTime) <= now) {
            throw createHttpError(400, "Cannot confirm booking for a past event");
        }

        // Recalculate total strictly from database Event values
        let recalculatedTotal = booking.totalPrice;
        let recalculatedBreakdown = booking.priceBreakdown;

        if (
            Array.isArray(booking.ticketSelections) &&
            booking.ticketSelections.length > 0
        ) {
            const categories = deriveTicketCategories(event);
            const priceResult = calculateBookingPrice({
                selections: booking.ticketSelections,
                categories,
                maxTicketsPerBooking: event.maxTicketsPerBooking || 10
            });

            recalculatedTotal = priceResult.total;
            recalculatedBreakdown = {
                subtotal: priceResult.subtotal,
                convenienceFee: priceResult.convenienceFee,
                taxAmount: priceResult.taxAmount,
                total: priceResult.total
            };
        } else {
            const unitPrice = Number(event.ticketPrice || 0);
            const subtotal = Math.round(unitPrice * booking.tickets * 100) / 100;
            const convenienceFee =
                subtotal === 0 ? 0 : Math.round(subtotal * 5) / 100;
            const taxAmount =
                convenienceFee === 0
                    ? 0
                    : Math.round(convenienceFee * 18) / 100;
            const total =
                Math.round((subtotal + convenienceFee + taxAmount) * 100) / 100;

            recalculatedTotal = subtotal;
            recalculatedBreakdown = {
                subtotal,
                convenienceFee,
                taxAmount,
                total
            };
        }

        booking.totalPrice = recalculatedTotal;
        booking.priceBreakdown = recalculatedBreakdown;
        booking.paymentMethod = "MOCK";
        booking.paymentStatus = "SIMULATED";
        booking.bookingStatus = "CONFIRMED";
        booking.reservationState = "confirmed";
        booking.expiresAt = null;
        booking.confirmedAt = now;

        const ticket = await generateTicketForBooking({
            booking,
            event,
            session
        });

        const bookingObj = booking.toObject();
        delete bookingObj.razorpayPaymentId;
        delete bookingObj.razorpayOrderId;

        return {
            expired: false,
            booking: bookingObj,
            ticket
        };
    });

    if (txResult.expired) {
        throw createHttpError(
            410,
            "This booking reservation has expired or been cancelled"
        );
    }

    return {
        booking: txResult.booking,
        ticket: txResult.ticket
    };
};

export {
    bookTickets,
    createBooking,
    createStep7Booking,
    confirmBookingWithMockPayment,
    getEventAvailability,
    validateBookingSelection,
    releaseExpiredReservations,
    getUserBookings,
    getMyBookings,
    getMyBookingsForUser,
    getBookingById,
    cancelBooking
};
