import crypto from "node:crypto";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
    convertInrToPaise,
    computePayableFromBooking,
    isAmountMatchingPaise
} from "../src/utils/paymentCalculator.js";
import {
    verifyRazorpayPaymentSignature,
    verifyRazorpayWebhookSignature
} from "../src/utils/verifyPaymentSignature.js";
import razorpayService from "../src/services/razorpayService.js";

describe("Payment Utilities & Razorpay Test Mode Config (Step 8)", () => {
    const origKeyId = process.env.RAZORPAY_KEY_ID;
    const origKeySecret = process.env.RAZORPAY_KEY_SECRET;

    beforeEach(() => {
        process.env.RAZORPAY_KEY_ID = "rzp_test_unit_12345";
        process.env.RAZORPAY_KEY_SECRET = "test_secret_abcdef";
    });

    afterEach(() => {
        if (origKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
        else process.env.RAZORPAY_KEY_ID = origKeyId;

        if (origKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
        else process.env.RAZORPAY_KEY_SECRET = origKeySecret;
    });

    it("should convert INR amount cleanly to integer paise without floating-point drift", () => {
        expect(convertInrToPaise(845.08)).toBe(84508);
        expect(convertInrToPaise(1692.28)).toBe(169228);
        expect(convertInrToPaise(19.99)).toBe(1999);
    });

    it("should reject invalid or zero amounts when computing payable paise from booking", () => {
        expect(() => convertInrToPaise(-10)).toThrow();
        expect(() => computePayableFromBooking({ totalPrice: 0 })).toThrow();
        expect(
            computePayableFromBooking({
                totalPrice: 800,
                priceBreakdown: { total: 845.08 }
            })
        ).toEqual({
            amountInr: 845.08,
            amountPaise: 84508,
            currency: "INR"
        });
    });

    it("should validate exact amount in paise", () => {
        expect(isAmountMatchingPaise(84508, 84508)).toBe(true);
        expect(isAmountMatchingPaise(84508, 84500)).toBe(false);
        expect(isAmountMatchingPaise(84508, 845.08)).toBe(false);
    });

    it("should verify valid Razorpay checkout HMAC SHA256 signature and reject tampered signatures", () => {
        const orderId = "order_test_001";
        const paymentId = "pay_test_001";
        const validSig = crypto
            .createHmac("sha256", "test_secret_abcdef")
            .update(`${orderId}|${paymentId}`)
            .digest("hex");

        expect(
            verifyRazorpayPaymentSignature({
                orderId,
                paymentId,
                signature: validSig,
                secret: "test_secret_abcdef"
            })
        ).toBe(true);

        expect(
            verifyRazorpayPaymentSignature({
                orderId,
                paymentId,
                signature: "0".repeat(validSig.length),
                secret: "test_secret_abcdef"
            })
        ).toBe(false);

        expect(
            verifyRazorpayPaymentSignature({
                orderId,
                paymentId,
                signature: "short",
                secret: "test_secret_abcdef"
            })
        ).toBe(false);
    });

    it("should verify Razorpay webhook HMAC SHA256 signature against raw body bytes", () => {
        const rawPayload = Buffer.from(
            JSON.stringify({ event: "payment.captured", payload: { id: "pay_1" } })
        );
        const webhookSecret = "whsec_test_999";
        const signature = crypto
            .createHmac("sha256", webhookSecret)
            .update(rawPayload)
            .digest("hex");

        expect(
            verifyRazorpayWebhookSignature({
                rawBody: rawPayload,
                signature,
                webhookSecret
            })
        ).toBe(true);

        expect(
            verifyRazorpayWebhookSignature({
                rawBody: Buffer.from(
                    JSON.stringify({ event: "payment.captured", payload: { id: "pay_2" } })
                ),
                signature,
                webhookSecret
            })
        ).toBe(false);
    });

    it("should reject Live Mode Razorpay credentials and missing credentials", () => {
        process.env.RAZORPAY_KEY_ID = "rzp_live_forbidden_999";
        expect(() => razorpayService.getRazorpayConfig()).toThrow(/test mode/i);

        delete process.env.RAZORPAY_KEY_ID;
        expect(() => razorpayService.getRazorpayConfig()).toThrow(/configured/i);
    });
});
