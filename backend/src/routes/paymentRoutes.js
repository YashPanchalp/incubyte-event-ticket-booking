import express from "express";
import authenticate from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import {
    createPaymentOrderSchema,
    verifyPaymentSchema,
    paymentFailureSchema,
    paymentBookingParamSchema,
    directCheckoutSchema
} from "../validators/paymentValidator.js";
import {
    createOrder,
    verify,
    failure,
    webhook,
    getByBooking,
    getTicket,
    downloadTicketPdf,
    directCheckout
} from "../controllers/paymentController.js";

const router = express.Router();

// Webhook is authenticated via Razorpay HMAC signature against raw request body.
router.post("/webhook", webhook);

// All remaining payment and ticket routes require an authenticated user.
router.use(authenticate);

router.post(
    "/checkout",
    validate(directCheckoutSchema),
    directCheckout
);

router.post(
    "/create-order",
    validate(createPaymentOrderSchema),
    createOrder
);

router.post(
    "/verify",
    validate(verifyPaymentSchema),
    verify
);

router.post(
    "/failure",
    validate(paymentFailureSchema),
    failure
);

router.get(
    "/booking/:bookingId",
    validate(paymentBookingParamSchema, "params"),
    getByBooking
);

router.get(
    "/ticket/:bookingId/pdf",
    validate(paymentBookingParamSchema, "params"),
    downloadTicketPdf
);

router.get(
    "/ticket/:bookingId",
    validate(paymentBookingParamSchema, "params"),
    getTicket
);

export default router;
