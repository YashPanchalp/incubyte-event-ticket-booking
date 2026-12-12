import { z } from "zod";

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export const createPaymentOrderSchema = z
    .object({
        bookingId: z.string().regex(OBJECT_ID_REGEX, "Invalid booking ID")
    })
    .strict();

export const verifyPaymentSchema = z
    .object({
        bookingId: z.string().regex(OBJECT_ID_REGEX, "Invalid booking ID"),
        razorpay_order_id: z
            .string()
            .trim()
            .min(5, "Razorpay order ID is required")
            .max(120),
        razorpay_payment_id: z
            .string()
            .trim()
            .min(5, "Razorpay payment ID is required")
            .max(120),
        razorpay_signature: z
            .string()
            .trim()
            .min(10, "Razorpay signature is required")
            .max(256)
    })
    .strict();

export const paymentFailureSchema = z
    .object({
        bookingId: z.string().regex(OBJECT_ID_REGEX, "Invalid booking ID"),
        razorpay_order_id: z.string().trim().max(120).optional(),
        razorpay_payment_id: z.string().trim().max(120).optional(),
        reason: z.string().trim().max(500).optional()
    })
    .strict();

export const paymentBookingParamSchema = z.object({
    bookingId: z.string().regex(OBJECT_ID_REGEX, "Invalid booking ID")
});

export const directCheckoutSchema = z
    .object({
        bookingId: z.string().regex(OBJECT_ID_REGEX, "Invalid booking ID"),
        method: z.enum(["upi", "card", "netbanking", "wallet"])
    })
    .strict();
