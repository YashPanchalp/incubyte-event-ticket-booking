import crypto from "node:crypto";
import QRCode from "qrcode";
import PDFDocument from "pdfkit";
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

const verifyTicketByNumber = async (rawTicketNumber) => {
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

const buildTicketPdfBuffer = async ({ booking, event, user, payment }) => {
    const qrSource =
        booking.ticketPayload ||
        JSON.stringify({
            ticketNumber: booking.ticketNumber,
            bookingId: booking._id.toString()
        });
    const qrBuffer = await QRCode.toBuffer(qrSource, { width: 170, margin: 1 });

    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: "A5", margin: 28 });
        const chunks = [];

        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        doc.rect(0, 0, doc.page.width, 64).fill("#E84D68");
        doc
            .fillColor("#FFFFFF")
            .fontSize(20)
            .font("Helvetica-Bold")
            .text("StagePass E-Ticket", 28, 18);
        doc
            .fontSize(10)
            .font("Helvetica")
            .text(`Ticket #${booking.ticketNumber}`, 28, 42);

        doc.fillColor("#333333");
        doc.y = 84;

        doc
            .fontSize(15)
            .font("Helvetica-Bold")
            .text(event?.name || "Event Pass");
        doc.moveDown(0.35);

        doc
            .fontSize(10)
            .font("Helvetica")
            .fillColor("#666666")
            .text(`Venue: ${event?.venue || "TBD"}`);
        doc.text(
            `Schedule: ${booking.showDate || "Scheduled"} • ${booking.showTime || ""}`
        );

        if (user?.name || user?.email) {
            doc.text(`Attendee: ${user.name || ""} (${user.email || ""})`);
        }

        doc.moveDown(0.6);
        doc.moveTo(28, doc.y).lineTo(doc.page.width - 28, doc.y).stroke("#DDDDDD");
        doc.moveDown(0.6);

        doc.fillColor("#333333").font("Helvetica-Bold").fontSize(11).text("Pass Details");
        doc.moveDown(0.25);
        doc.font("Helvetica").fontSize(10);

        if (Array.isArray(booking.ticketSelections) && booking.ticketSelections.length > 0) {
            for (const item of booking.ticketSelections) {
                doc.text(
                    `${item.label || item.categoryName} x ${item.quantity} — INR ${item.subtotal}`
                );
            }
        } else {
            doc.text(`Tickets: ${booking.tickets}`);
        }

        if (Array.isArray(booking.selectedSeats) && booking.selectedSeats.length > 0) {
            doc
                .font("Helvetica-Bold")
                .fillColor("#E84D68")
                .text(`Seats: ${booking.selectedSeats.join(", ")}`);
            doc.fillColor("#333333").font("Helvetica");
        }

        doc.moveDown(0.3);
        doc
            .font("Helvetica-Bold")
            .text(`Total Amount: INR ${Number(booking.totalPrice || 0).toFixed(2)}`);

        if (payment?.razorpayPaymentId) {
            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#666666")
                .text(`Ref: ${payment.razorpayPaymentId}`);
        }

        doc.moveDown(0.8);
        doc.image(qrBuffer, (doc.page.width - 135) / 2, doc.y, {
            width: 135,
            height: 135
        });

        doc.y += 142;
        doc
            .fontSize(8.5)
            .fillColor("#666666")
            .text("Present this QR code at the venue entry gate.", {
                align: "center"
            });

        doc.end();
    });
};

export {
    formatBookingReference,
    formatTicketResponse,
    generateTicketForBooking,
    verifyTicketByNumber,
    checkInTicketByNumber,
    buildTicketPdfBuffer
};
