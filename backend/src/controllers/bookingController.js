import {
    bookTickets,
    createStep7Booking,
    confirmBookingWithMockPayment,
    getEventAvailability,
    validateBookingSelection,
    getUserBookings,
    getMyBookingsForUser,
    getBookingById,
    cancelBooking
} from "../services/bookingService.js";

const book = async (req, res, next) => {
    try {
        const booking = await bookTickets(
            req.params.id,
            req.user._id,
            req.body.tickets
        );

        return res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: booking
        });
    } catch (error) {
        next(error);
    }
};

const getAvailability = async (req, res, next) => {
    try {
        const availability = await getEventAvailability(req.params.eventId);

        return res.status(200).json({
            success: true,
            data: availability
        });
    } catch (error) {
        next(error);
    }
};

const validateSelection = async (req, res, next) => {
    try {
        const result = await validateBookingSelection(req.body);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const createReservation = async (req, res, next) => {
    try {
        const booking = await createStep7Booking(req.user._id, req.body);

        return res.status(201).json({
            success: true,
            message: "Booking reservation created successfully",
            data: booking
        });
    } catch (error) {
        next(error);
    }
};

const getMyBookings = async (req, res, next) => {
    try {
        const result = await getUserBookings(
            req.user._id,
            req.validatedQuery || req.query
        );

        return res.status(200).json({
            success: true,
            data: result.bookings,
            pagination: result.pagination
        });
    } catch (error) {
        next(error);
    }
};

const getMyBookingsStep7 = async (req, res, next) => {
    try {
        const result = await getMyBookingsForUser(
            req.user._id,
            req.validatedQuery || req.query
        );

        return res.status(200).json({
            success: true,
            data: result.bookings,
            pagination: result.pagination
        });
    } catch (error) {
        next(error);
    }
};

const getById = async (req, res, next) => {
    try {
        const booking = await getBookingById(req.params.id, req.user);

        return res.status(200).json({
            success: true,
            data: booking
        });
    } catch (error) {
        next(error);
    }
};

const cancel = async (req, res, next) => {
    try {
        const booking = await cancelBooking(req.params.id, req.user);

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: booking
        });
    } catch (error) {
        next(error);
    }
};

const confirm = async (req, res, next) => {
    try {
        const result = await confirmBookingWithMockPayment(
            req.params.id,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Booking confirmed and ticket generated successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export {
    book,
    getAvailability,
    validateSelection,
    createReservation,
    confirm,
    getMyBookings,
    getMyBookingsStep7,
    getById,
    cancel
};
