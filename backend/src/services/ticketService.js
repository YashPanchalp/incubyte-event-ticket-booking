import crypto from "node:crypto";
import mongoose from "mongoose";
import QRCode from "qrcode";
import Booking from "../models/Booking.js";
import Ticket from "../models/Ticket.js";
import createHttpError from "../utils/createHttpError.js";

const generateTicketNumber = (date = new Date()) => {
    const year = date.getFullYear();
    const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    return `STG-${year}-${suffix}`;
};

const formatBookingReference = (bookingId) =>
    `BK-${bookingId.toString().slice(-8).toUpperCase()}`;

const formatTicketResponse = (booking, event = null, ticketDoc = null) => ({
    bookingId: booking._id,
    bookingReference:
        ticketDoc?.bookingReference || formatBookingReference(booking._id),
    ticketNumber: ticketDoc?.ticketNumber || booking.ticketNumber,
    qrCode: ticketDoc?.qrCode || booking.qrCodeData,
    qrCodeData: ticketDoc?.qrCode || booking.qrCodeData,
    status: ticketDoc?.status || (booking.status === "cancelled" ? "CANCELLED" : "ACTIVE"),
    issuedAt: ticketDoc?.issuedAt || booking.ticketIssuedAt,
    ticketIssuedAt: ticketDoc?.issuedAt || booking.ticketIssuedAt,
    checkedInAt: ticketDoc?.checkedInAt || null,
    showDate: booking.showDate,
    showTime: booking.showTime,
    tickets: booking.tickets,
    selectedSeats: booking.selectedSeats || [],
    ticketSelections: booking.ticketSelections || [],
    totalPrice: booking.totalPrice,
    paymentMethod: booking.paymentMethod || "MOCK",
    paymentStatus: booking.paymentStatus,
    bookingStatus: booking.bookingStatus || "CONFIRMED",
    event: event
        ? {
              _id: event._id,
              name: event.name,
              venue: event.venue,
              category: event.category,
              eventCode: event.eventCode,
              dateTime: event.dateTime
          }
        : booking.event
});

const generateTicketForBooking = async ({ booking, event, session }) => {
    const existingTicket = await Ticket.findOne({ booking: booking._id })
        .session(session || null);

    if (existingTicket) {
        if (!booking.ticketNumber) {
            booking.ticketNumber = existingTicket.ticketNumber;
            booking.qrCodeData = existingTicket.qrCode;
            booking.ticketPayload = existingTicket.qrPayload;
            booking.ticketIssuedAt = existingTicket.issuedAt;
            await booking.save(session ? { session } : undefined);
        }
        return formatTicketResponse(booking, event, existingTicket);
    }

    const issuedAt = new Date();
    const ticketNumber = generateTicketNumber(issuedAt);
    const bookingReference = formatBookingReference(booking._id);

    const payloadObj = {
        ticketNumber,
        bookingReference,
        bookingId: booking._id.toString(),
        eventId: booking.event.toString(),
        eventName: event?.name || "StagePass Event",
        venue: event?.venue || "",
        showDate: booking.showDate || "",
        showTime: booking.showTime || "",
        tickets: booking.tickets,
        seats: booking.selectedSeats || [],
        issuedAt: issuedAt.toISOString()
    };

    const ticketPayload = JSON.stringify(payloadObj);
    const qrCodeData = await QRCode.toDataURL(ticketPayload, {
        width: 260,
        margin: 1
    });

    booking.ticketNumber = ticketNumber;
    booking.ticketPayload = ticketPayload;
    booking.qrCodeData = qrCodeData;
    booking.ticketIssuedAt = issuedAt;

    if (session) {
        await booking.save({ session });
    } else {
        await booking.save();
    }

    const [createdTicket] = await Ticket.create(
        [
            {
                ticketNumber,
                booking: booking._id,
                bookingReference,
                user: booking.user,
                event: booking.event,
                qrCode: qrCodeData,
                qrPayload: ticketPayload,
                status: "ACTIVE",
                issuedAt
            }
        ],
        session ? { session } : undefined
    );

    return formatTicketResponse(booking, event, createdTicket);
};

const verifyTicketByNumber = async (rawTicketNumber, requester) => {
    const ticketNumber = (rawTicketNumber || "").trim().toUpperCase();
    if (!ticketNumber) {
        throw createHttpError(400, "Ticket number is required");
    }

    const ticket = await Ticket.findOne({ ticketNumber })
        .populate("event", "eventCode name venue category dateTime")
        .populate("user", "name email")
        .lean();

    if (!ticket) {
        throw createHttpError(404, "Ticket not found");
    }

    const ownerId = (ticket.user?._id || ticket.user)?.toString();
    const requesterId = requester?._id?.toString();
    const isStaff = ["ADMIN", "ORGANIZER"].includes(requester?.role);

    if (!isStaff && (!requesterId || ownerId !== requesterId)) {
        throw createHttpError(403, "Access denied");
    }

    const booking = await Booking.findById(ticket.booking).lean();
    if (!booking || booking.status === "cancelled" || ticket.status === "CANCELLED") {
        throw createHttpError(400, "Ticket has been cancelled and is not valid");
    }

    return {
        valid: ticket.status === "ACTIVE",
        ticketNumber: ticket.ticketNumber,
        bookingReference: ticket.bookingReference,
        status: ticket.status,
        issuedAt: ticket.issuedAt,
        checkedInAt: ticket.checkedInAt,
        bookingId: booking._id,
        bookingStatus: booking.bookingStatus || "CONFIRMED",
        showDate: booking.showDate,
        showTime: booking.showTime,
        tickets: booking.tickets,
        selectedSeats: booking.selectedSeats || [],
        event: ticket.event,
        attendee: ticket.user
    };
};

const checkInTicketByNumber = async (rawTicketNumber, staffUser) => {
    const ticketNumber = (rawTicketNumber || "").trim().toUpperCase();
    if (!ticketNumber) {
        throw createHttpError(400, "Ticket number is required");
    }

    const existing = await Ticket.findOne({ ticketNumber }).lean();
    if (!existing) {
        throw createHttpError(404, "Ticket not found");
    }

    const booking = await Booking.findById(existing.booking).lean();
    if (!booking || booking.status === "cancelled" || existing.status === "CANCELLED") {
        throw createHttpError(400, "Cancelled tickets cannot be checked in");
    }

    if (existing.status === "CHECKED_IN") {
        throw createHttpError(409, "Ticket has already been checked in");
    }

    const updatedTicket = await Ticket.findOneAndUpdate(
        { ticketNumber, status: "ACTIVE" },
        {
            status: "CHECKED_IN",
            checkedInAt: new Date(),
            checkedInBy: staffUser?._id || null
        },
        { returnDocument: "after" }
    )
        .populate("event", "eventCode name venue category dateTime")
        .populate("user", "name email")
        .lean();

    if (!updatedTicket) {
        throw createHttpError(409, "Ticket has already been checked in");
    }

    return {
        ticketNumber: updatedTicket.ticketNumber,
        bookingReference: updatedTicket.bookingReference,
        status: updatedTicket.status,
        checkedInAt: updatedTicket.checkedInAt,
        event: updatedTicket.event,
        attendee: updatedTicket.user
    };
};

const getBookingAndTicketByBookingId = async (bookingId, requester) => {
    if (!mongoose.isValidObjectId(bookingId)) {
        throw createHttpError(400, "Invalid booking ID");
    }

    const booking = await Booking.findById(bookingId)
        .populate("event", "eventCode name venue category dateTime ticketPrice")
        .lean();

    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    const requesterId =
        requester && typeof requester === "object" && requester._id
            ? requester._id.toString()
            : requester
              ? requester.toString()
              : "";

    if (
        booking.user.toString() !== requesterId &&
        requester?.role !== "ADMIN"
    ) {
        throw createHttpError(
            403,
            "You do not have permission to access this booking"
        );
    }

    const ticketDoc = await Ticket.findOne({ booking: booking._id }).lean();
    const ticket =
        ticketDoc || booking.ticketNumber
            ? formatTicketResponse(booking, booking.event, ticketDoc)
            : null;

    return {
        booking,
        ticket
    };
};

export {
    formatBookingReference,
    formatTicketResponse,
    generateTicketForBooking,
    getBookingAndTicketByBookingId,
    verifyTicketByNumber,
    checkInTicketByNumber
};
