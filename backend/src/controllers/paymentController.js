import {
    createPaymentOrder,
    verifyPayment,
    recordPaymentFailure,
    handleWebhook,
    getPaymentStatusByBooking,
    getTicketByBooking,
    getTicketPdfByBooking,
    completeDirectCheckout
} from "../services/paymentService.js";

const createOrder = async (req, res, next) => {
    try {
        const result = await createPaymentOrder({
            bookingId: req.body.bookingId,
            user: req.user
        });

        return res.status(201).json({
            success: true,
            message: "Payment order created successfully",
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const verify = async (req, res, next) => {
    try {
        const result = await verifyPayment({
            bookingId: req.body.bookingId,
            razorpayOrderId: req.body.razorpay_order_id,
            razorpay_payment_id: req.body.razorpay_payment_id,
            razorpayPaymentId: req.body.razorpay_payment_id,
            razorpaySignature: req.body.razorpay_signature,
            user: req.user
        });

        return res.status(200).json({
            success: true,
            message: result.idempotent
                ? "Payment already verified"
                : "Payment verified and ticket generated successfully",
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const failure = async (req, res, next) => {
    try {
        const result = await recordPaymentFailure({
            bookingId: req.body.bookingId,
            razorpayOrderId: req.body.razorpay_order_id,
            razorpayPaymentId: req.body.razorpay_payment_id,
            reason: req.body.reason,
            user: req.user
        });

        return res.status(200).json({
            success: true,
            message: "Payment failure recorded",
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const webhook = async (req, res, next) => {
    try {
        const signature = req.headers["x-razorpay-signature"];
        const eventId = req.headers["x-razorpay-event-id"];
        const rawBody = req.rawBody || (Buffer.isBuffer(req.body) ? req.body : null);
        const payload = Buffer.isBuffer(req.body)
            ? JSON.parse(req.body.toString("utf8"))
            : req.body;

        const result = await handleWebhook({
            rawBody,
            signature,
            eventId,
            payload
        });

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        return next(error);
    }
};

const getByBooking = async (req, res, next) => {
    try {
        const result = await getPaymentStatusByBooking({
            bookingId: req.params.bookingId,
            user: req.user
        });

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const getTicket = async (req, res, next) => {
    try {
        const result = await getTicketByBooking({
            bookingId: req.params.bookingId,
            user: req.user
        });

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

const downloadTicketPdf = async (req, res, next) => {
    try {
        const { buffer, filename } = await getTicketPdfByBooking({
            bookingId: req.params.bookingId,
            user: req.user
        });

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        return res.status(200).send(buffer);
    } catch (error) {
        return next(error);
    }
};

const directCheckout = async (req, res, next) => {
    try {
        const result = await completeDirectCheckout({
            bookingId: req.body.bookingId,
            method: req.body.method,
            user: req.user
        });

        return res.status(200).json({
            success: true,
            message: result.idempotent
                ? "Payment already completed"
                : "Payment completed and ticket generated successfully",
            data: result
        });
    } catch (error) {
        return next(error);
    }
};

export {
    createOrder,
    verify,
    failure,
    webhook,
    getByBooking,
    getTicket,
    downloadTicketPdf,
    directCheckout
};
