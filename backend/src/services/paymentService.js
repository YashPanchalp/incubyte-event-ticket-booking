import crypto from "node:crypto";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
import razorpayService from "./razorpayService.js";
import { releaseExpiredReservations } from "./bookingService.js";
import {
    generateTicketForBooking,
    formatTicketResponse,
    buildTicketPdfBuffer
} from "./ticketService.js";
import {
    computePayableFromBooking,
    isAmountMatchingPaise
} from "../utils/paymentCalculator.js";
import {
    verifyRazorpayPaymentSignature,
    verifyRazorpayWebhookSignature
} from "../utils/verifyPaymentSignature.js";
import createHttpError from "../utils/createHttpError.js";
import runInTransaction from "../utils/transaction.js";

const PAYMENT_STATUS_RANK = {
    created: 0,
    authorized: 1,
    captured: 2,
    refunded: 3
};

const assertValidObjectId = (id, label) => {
    if (!mongoose.isValidObjectId(id)) {
        throw createHttpError(400, `Invalid ${label} ID`);
    }
};

const extractUserId = (user) => {
    const raw = user && typeof user === "object" && user._id ? user._id : user;
    return raw ? raw.toString() : "";
};

const assertBookingOwner = (booking, user) => {
    const ownerId = booking.user.toString();
    const requesterId = extractUserId(user);
    if (!requesterId || ownerId !== requesterId) {
        throw createHttpError(
            403,
            "You do not have permission to pay for or access this booking"
        );
    }
};

const sanitizePayment = (paymentDoc) => {
    if (!paymentDoc) return null;
    const obj =
        typeof paymentDoc.toObject === "function"
            ? paymentDoc.toObject()
            : { ...paymentDoc };
    delete obj.razorpaySignature;
    return obj;
};

const confirmPaidBookingInTransaction = async ({
    session,
    paymentDoc,
    razorpayPaymentId,
    razorpaySignature = null,
    method = null,
    capturedAt = new Date()
}) => {
    const booking = await Booking.findById(paymentDoc.booking).session(session);
    if (!booking) {
        throw createHttpError(404, "Booking not found for this payment");
    }

    const isBookingExpiredOrCancelled =
        booking.status === "cancelled" || booking.reservationState === "expired";

    paymentDoc.razorpayPaymentId = razorpayPaymentId;
    if (razorpaySignature) {
        paymentDoc.razorpaySignature = razorpaySignature;
    }
    if (method) {
        paymentDoc.method = method;
    }
    paymentDoc.status = "captured";
    paymentDoc.failureReason = null;
    paymentDoc.verifiedAt = paymentDoc.verifiedAt || new Date();
    paymentDoc.capturedAt = capturedAt;

    if (isBookingExpiredOrCancelled) {
        paymentDoc.reconciliationStatus = "late_payment_refund_required";
        await paymentDoc.save({ session });

        booking.paymentStatus = "refund_pending";
        booking.payment = paymentDoc._id;
        await booking.save({ session });

        return {
            outcome: "late_expired",
            payment: paymentDoc,
            booking,
            ticket: null
        };
    }

    paymentDoc.reconciliationStatus = "none";
    await paymentDoc.save({ session });

    const event = await Event.findById(booking.event).session(session).lean();
    booking.reservationState = "confirmed";
    booking.expiresAt = null;
    booking.paymentStatus = "paid";
    booking.payment = paymentDoc._id;

    const ticket = await generateTicketForBooking({
        booking,
        event,
        session
    });

    return {
        outcome: "confirmed",
        payment: paymentDoc,
        booking,
        ticket
    };
};

const createPaymentOrder = async ({ bookingId, user }) => {
    assertValidObjectId(bookingId, "booking");

    const booking = await Booking.findById(bookingId);
    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    assertBookingOwner(booking, user);

    // Release any expired reservation hold before generating an order
    await releaseExpiredReservations({ _id: booking._id });

    const freshBooking = await Booking.findById(bookingId);
    if (
        !freshBooking ||
        freshBooking.status === "cancelled" ||
        freshBooking.reservationState === "expired"
    ) {
        throw createHttpError(
            410,
            "This booking reservation has expired or been cancelled"
        );
    }

    if (
        freshBooking.paymentStatus === "paid" ||
        freshBooking.reservationState === "confirmed"
    ) {
        throw createHttpError(409, "Booking is already paid and confirmed");
    }

    const { keyId } = razorpayService.getRazorpayConfig();
    const { amountInr, amountPaise, currency } =
        computePayableFromBooking(freshBooking);

    // Reuse active open order for this booking if exact amount matches
    const existingOpenOrder = await Payment.findOne({
        booking: freshBooking._id,
        user: freshBooking.user,
        status: "created",
        amount: amountPaise
    }).sort({ createdAt: -1 });

    if (existingOpenOrder) {
        return {
            keyId,
            orderId: existingOpenOrder.razorpayOrderId,
            amount: existingOpenOrder.amount,
            amountInr: existingOpenOrder.amountInr,
            currency: existingOpenOrder.currency,
            bookingId: freshBooking._id.toString(),
            receipt: existingOpenOrder.receipt
        };
    }

    const receipt = `rcpt_${freshBooking._id.toString().slice(-12)}_${Date.now().toString(36)}`;
    const razorpayOrder = await razorpayService.createOrder({
        amount: amountPaise,
        currency,
        receipt,
        notes: {
            bookingId: freshBooking._id.toString(),
            userId: freshBooking.user.toString(),
            mode: "test"
        }
    });

    const payment = await Payment.create({
        booking: freshBooking._id,
        user: freshBooking.user,
        razorpayOrderId: razorpayOrder.id,
        amount: amountPaise,
        amountInr,
        currency: razorpayOrder.currency || currency,
        status: "created",
        receipt
    });

    freshBooking.payment = payment._id;
    await freshBooking.save();

    return {
        keyId,
        orderId: payment.razorpayOrderId,
        amount: payment.amount,
        amountInr: payment.amountInr,
        currency: payment.currency,
        bookingId: freshBooking._id.toString(),
        receipt: payment.receipt
    };
};

const verifyPayment = async ({
    bookingId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    user
}) => {
    assertValidObjectId(bookingId, "booking");

    const booking = await Booking.findById(bookingId);
    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    assertBookingOwner(booking, user);

    const paymentDoc = await Payment.findOne({
        booking: booking._id,
        razorpayOrderId
    });
    if (!paymentDoc) {
        throw createHttpError(404, "Payment order not found for this booking");
    }

    const { keySecret } = razorpayService.getRazorpayConfig();

    const isSignatureValid = verifyRazorpayPaymentSignature({
        orderId: paymentDoc.razorpayOrderId,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
        secret: keySecret
    });

    if (!isSignatureValid) {
        throw createHttpError(400, "Invalid payment signature");
    }

    // Idempotent duplicate callback handling once captured & confirmed
    if (
        paymentDoc.status === "captured" &&
        paymentDoc.razorpayPaymentId === razorpayPaymentId &&
        booking.reservationState === "confirmed" &&
        booking.paymentStatus === "paid"
    ) {
        const event = await Event.findById(booking.event).lean();
        return {
            idempotent: true,
            payment: sanitizePayment(paymentDoc),
            booking,
            ticket: formatTicketResponse(booking, event)
        };
    }

    if (
        paymentDoc.status === "captured" &&
        paymentDoc.reconciliationStatus === "late_payment_refund_required"
    ) {
        throw createHttpError(
            409,
            "Reservation expired before payment completion; payment recorded for refund reconciliation"
        );
    }

    const fetchedPayment = await razorpayService.fetchPayment(razorpayPaymentId);

    if (!fetchedPayment || fetchedPayment.order_id !== paymentDoc.razorpayOrderId) {
        throw createHttpError(400, "Payment does not match the original Razorpay order");
    }

    if (!isAmountMatchingPaise(paymentDoc.amount, Number(fetchedPayment.amount))) {
        throw createHttpError(400, "Payment amount mismatch detected");
    }

    if ((fetchedPayment.currency || "").toUpperCase() !== paymentDoc.currency) {
        throw createHttpError(400, "Payment currency mismatch detected");
    }

    if (fetchedPayment.status !== "captured") {
        if (
            fetchedPayment.status === "authorized" &&
            paymentDoc.status === "created"
        ) {
            paymentDoc.status = "authorized";
            paymentDoc.razorpayPaymentId = razorpayPaymentId;
            paymentDoc.method = fetchedPayment.method || null;
            await paymentDoc.save();
        } else if (fetchedPayment.status === "failed" && paymentDoc.status !== "captured") {
            paymentDoc.status = "failed";
            paymentDoc.razorpayPaymentId = razorpayPaymentId;
            paymentDoc.failureReason =
                fetchedPayment.error_description || "Payment was not captured";
            await paymentDoc.save();
        }

        throw createHttpError(
            409,
            `Payment status is '${fetchedPayment.status}'. Booking confirmation requires captured payment`
        );
    }

    const txResult = await runInTransaction(async (session) => {
        const txPayment = await Payment.findById(paymentDoc._id).session(session);
        return confirmPaidBookingInTransaction({
            session,
            paymentDoc: txPayment,
            razorpayPaymentId,
            razorpaySignature,
            method: fetchedPayment.method || null,
            capturedAt: fetchedPayment.created_at
                ? new Date(fetchedPayment.created_at * 1000)
                : new Date()
        });
    });

    if (txResult.outcome === "late_expired") {
        throw createHttpError(
            409,
            "Reservation expired before payment completion; payment recorded for refund reconciliation"
        );
    }

    return {
        idempotent: false,
        payment: sanitizePayment(txResult.payment),
        booking: txResult.booking,
        ticket: txResult.ticket
    };
};

const recordPaymentFailure = async ({
    bookingId,
    razorpayOrderId,
    razorpayPaymentId,
    reason,
    user
}) => {
    assertValidObjectId(bookingId, "booking");

    const booking = await Booking.findById(bookingId);
    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    assertBookingOwner(booking, user);

    const query = razorpayOrderId
        ? { booking: booking._id, razorpayOrderId }
        : { booking: booking._id };

    const paymentDoc = await Payment.findOne(query).sort({ createdAt: -1 });
    if (!paymentDoc) {
        throw createHttpError(404, "Payment record not found for this booking");
    }

    if (paymentDoc.status === "captured") {
        const event = await Event.findById(booking.event).lean();
        return {
            payment: sanitizePayment(paymentDoc),
            booking,
            ticket: booking.ticketNumber ? formatTicketResponse(booking, event) : null
        };
    }

    paymentDoc.status = "failed";
    if (razorpayPaymentId) {
        paymentDoc.razorpayPaymentId = razorpayPaymentId;
    }
    paymentDoc.failureReason = reason || "Payment failed or cancelled by user";
    await paymentDoc.save();

    if (booking.reservationState === "pending") {
        booking.paymentStatus = "failed";
        await booking.save();
    }

    return {
        payment: sanitizePayment(paymentDoc),
        booking
    };
};

const handleWebhook = async ({ rawBody, signature, eventId, payload }) => {
    const webhookSecret = razorpayService.getWebhookSecret();

    const isValid = verifyRazorpayWebhookSignature({
        rawBody,
        signature,
        webhookSecret
    });
    if (!isValid) {
        throw createHttpError(400, "Invalid Razorpay webhook signature");
    }

    const eventType = payload?.event;
    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;
    const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;
    const razorpayPaymentId = paymentEntity?.id || null;

    if (!razorpayOrderId) {
        return { received: true, ignored: true, reason: "No order identifier in payload" };
    }

    const eventKey =
        eventId ||
        `${eventType}:${razorpayOrderId}:${razorpayPaymentId || "none"}`;

    const existingPayment = await Payment.findOne({ razorpayOrderId });
    if (!existingPayment) {
        return { received: true, ignored: true, reason: "Order not tracked locally" };
    }

    if (existingPayment.processedWebhookEvents.includes(eventKey)) {
        return { received: true, idempotent: true };
    }

    return runInTransaction(async (session) => {
        const txPayment = await Payment.findById(existingPayment._id).session(session);
        if (txPayment.processedWebhookEvents.includes(eventKey)) {
            return { received: true, idempotent: true };
        }

        txPayment.processedWebhookEvents.push(eventKey);

        if (eventType === "payment.authorized") {
            if (
                (PAYMENT_STATUS_RANK[txPayment.status] ?? -1) <
                PAYMENT_STATUS_RANK.authorized
            ) {
                txPayment.status = "authorized";
                if (razorpayPaymentId) txPayment.razorpayPaymentId = razorpayPaymentId;
                if (paymentEntity?.method) txPayment.method = paymentEntity.method;
            }
            await txPayment.save({ session });
            return { received: true, processed: eventType };
        }

        if (eventType === "payment.failed") {
            if (txPayment.status !== "captured" && txPayment.status !== "refunded") {
                txPayment.status = "failed";
                if (razorpayPaymentId) txPayment.razorpayPaymentId = razorpayPaymentId;
                txPayment.failureReason =
                    paymentEntity?.error_description || "Payment failed webhook received";

                const booking = await Booking.findById(txPayment.booking).session(session);
                if (booking && booking.reservationState === "pending") {
                    booking.paymentStatus = "failed";
                    await booking.save({ session });
                }
            }
            await txPayment.save({ session });
            return { received: true, processed: eventType };
        }

        if (eventType === "payment.captured" || eventType === "order.paid") {
            const entityAmount = Number(
                paymentEntity?.amount ?? orderEntity?.amount_paid ?? orderEntity?.amount
            );
            const entityCurrency = (
                paymentEntity?.currency ||
                orderEntity?.currency ||
                ""
            ).toUpperCase();

            if (!isAmountMatchingPaise(txPayment.amount, entityAmount)) {
                throw createHttpError(400, "Webhook payment amount mismatch");
            }

            if (entityCurrency && entityCurrency !== txPayment.currency) {
                throw createHttpError(400, "Webhook payment currency mismatch");
            }

            const effectivePaymentId =
                razorpayPaymentId || txPayment.razorpayPaymentId || `order_paid_${razorpayOrderId}`;

            const result = await confirmPaidBookingInTransaction({
                session,
                paymentDoc: txPayment,
                razorpayPaymentId: effectivePaymentId,
                method: paymentEntity?.method || txPayment.method || null,
                capturedAt: new Date()
            });

            return {
                received: true,
                processed: eventType,
                outcome: result.outcome
            };
        }

        await txPayment.save({ session });
        return { received: true, ignored: true };
    });
};

const getPaymentStatusByBooking = async ({ bookingId, user }) => {
    assertValidObjectId(bookingId, "booking");

    const booking = await Booking.findById(bookingId).populate(
        "event",
        "eventCode name venue category dateTime ticketPrice"
    );
    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    assertBookingOwner(booking, user);

    const payment = await Payment.findOne({ booking: booking._id }).sort({
        createdAt: -1
    });

    return {
        booking,
        payment: sanitizePayment(payment),
        ticket: booking.ticketNumber ? formatTicketResponse(booking, booking.event) : null
    };
};

const getTicketByBooking = async ({ bookingId, user }) => {
    assertValidObjectId(bookingId, "booking");

    const booking = await Booking.findById(bookingId).populate(
        "event",
        "eventCode name venue category dateTime ticketPrice"
    );
    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    assertBookingOwner(booking, user);

    if (booking.paymentStatus !== "paid" || !booking.ticketNumber) {
        throw createHttpError(
            404,
            "Digital ticket is only available after confirmed payment"
        );
    }

    return formatTicketResponse(booking, booking.event);
};

const getTicketPdfByBooking = async ({ bookingId, user }) => {
    assertValidObjectId(bookingId, "booking");

    const booking = await Booking.findById(bookingId).populate(
        "event",
        "eventCode name venue category dateTime ticketPrice"
    );
    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    assertBookingOwner(booking, user);

    if (booking.paymentStatus !== "paid" || !booking.ticketNumber) {
        throw createHttpError(
            404,
            "PDF ticket is only available after confirmed payment"
        );
    }

    const [ownerDoc, paymentDoc] = await Promise.all([
        User.findById(booking.user).select("name email").lean(),
        Payment.findOne({ booking: booking._id, status: "captured" }).lean()
    ]);

    const buffer = await buildTicketPdfBuffer({
        booking,
        event: booking.event,
        user: ownerDoc,
        payment: paymentDoc
    });

    return {
        buffer,
        filename: `${booking.ticketNumber}.pdf`
    };
};

const completeDirectCheckout = async ({ bookingId, method, user }) => {
    assertValidObjectId(bookingId, "booking");

    const booking = await Booking.findById(bookingId);
    if (!booking) {
        throw createHttpError(404, "Booking not found");
    }

    assertBookingOwner(booking, user);

    // Idempotent duplicate submit guard once already paid and ticketed
    if (
        booking.paymentStatus === "paid" &&
        booking.reservationState === "confirmed" &&
        booking.ticketNumber
    ) {
        const [event, payment] = await Promise.all([
            Event.findById(booking.event).lean(),
            Payment.findOne({ booking: booking._id, status: "captured" }).lean()
        ]);
        return {
            idempotent: true,
            payment: sanitizePayment(payment),
            booking,
            ticket: formatTicketResponse(booking, event)
        };
    }

    // Release expired hold if time ran out before user clicked Pay
    await releaseExpiredReservations({ _id: booking._id });

    const freshBooking = await Booking.findById(bookingId);
    if (
        !freshBooking ||
        freshBooking.status === "cancelled" ||
        freshBooking.reservationState === "expired"
    ) {
        throw createHttpError(
            410,
            "This booking reservation has expired or been cancelled"
        );
    }

    const { amountInr, amountPaise, currency } =
        computePayableFromBooking(freshBooking);

    const txResult = await runInTransaction(async (session) => {
        const orderSuffix = crypto.randomBytes(6).toString("hex");
        const directOrderId = `order_direct_${orderSuffix}`;
        const directPaymentId = `pay_direct_${orderSuffix}`;
        const receipt = `rcpt_${freshBooking._id.toString().slice(-12)}_${Date.now().toString(36)}`;

        const [paymentDoc] = await Payment.create(
            [
                {
                    booking: freshBooking._id,
                    user: freshBooking.user,
                    razorpayOrderId: directOrderId,
                    razorpayPaymentId: directPaymentId,
                    amount: amountPaise,
                    amountInr,
                    currency,
                    status: "created",
                    method,
                    receipt
                }
            ],
            { session }
        );

        return confirmPaidBookingInTransaction({
            session,
            paymentDoc,
            razorpayPaymentId: directPaymentId,
            method,
            capturedAt: new Date()
        });
    });

    if (txResult.outcome === "late_expired") {
        throw createHttpError(
            409,
            "Reservation expired before payment completion"
        );
    }

    return {
        idempotent: false,
        payment: sanitizePayment(txResult.payment),
        booking: txResult.booking,
        ticket: txResult.ticket
    };
};

export {
    createPaymentOrder,
    verifyPayment,
    recordPaymentFailure,
    handleWebhook,
    getPaymentStatusByBooking,
    getTicketByBooking,
    getTicketPdfByBooking,
    completeDirectCheckout
};
