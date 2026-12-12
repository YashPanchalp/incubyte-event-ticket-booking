import {
    verifyTicketByNumber,
    checkInTicketByNumber
} from "../services/ticketService.js";

const verifyTicket = async (req, res, next) => {
    try {
        const result = await verifyTicketByNumber(req.params.ticketNumber);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const checkInTicket = async (req, res, next) => {
    try {
        const result = await checkInTicketByNumber(
            req.params.ticketNumber,
            req.user
        );

        return res.status(200).json({
            success: true,
            message: "Ticket checked in successfully",
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

export { verifyTicket, checkInTicket };
