import {
    bookTickets,
    getUserBookings,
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

export {
    book,
    getMyBookings,
    getById,
    cancel
};
