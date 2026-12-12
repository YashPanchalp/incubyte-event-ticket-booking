import "dotenv/config";

import crypto from "node:crypto";
import {
    describe,
    it,
    expect,
    beforeAll,
    beforeEach,
    afterEach,
    afterAll,
    vi
} from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";
import Booking from "../src/models/Booking.js";
import Event from "../src/models/Event.js";
import Payment from "../src/models/Payment.js";
import User from "../src/models/User.js";
import razorpayService from "../src/services/razorpayService.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("Razorpay Payment & Ticketing API (Step 8)", () => {
    const origJwtSecret = process.env.JWT_SECRET;
    const origKeyId = process.env.RAZORPAY_KEY_ID;
    const origKeySecret = process.env.RAZORPAY_KEY_SECRET;
    const origWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    const runId = Date.now();
    const codePrefix = `STEP8-PAY-${runId}`;

    let ownerUser;
    let otherUser;
    let ownerToken;
    let otherToken;

    const signCheckout = (orderId, paymentId) =>
        crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${orderId}|${paymentId}`)
            .digest("hex");

    const signWebhook = (bodyObject) => {
        const raw = JSON.stringify(bodyObject);
        const signature = crypto
            .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
            .update(raw)
            .digest("hex");
        return { raw, signature };
    };

    const createPaidEventAndPendingBooking = async (suffix, user = ownerUser, token = ownerToken) => {
        const event = await Event.create({
            eventCode: `${codePrefix}-EVT-${suffix}`,
            name: `Concert Night ${suffix}`,
            venue: "Sardar Patel Stadium, Ahmedabad",
            category: "concert",
            bookingType: "general",
            maxTicketsPerBooking: 6,
            dateTime: new Date(Date.now() + 7 * DAY_MS),
            ticketPrice: 500,
            seatsAvailable: 40,
            shows: [{ showDate: "2027-05-20", showTimes: ["07:00 PM"] }],
            ticketCategories: [
                {
                    name: "silver",
                    label: "Silver Standing",
                    price: 500,
                    seatsAvailable: 40,
                    description: "General pass"
                }
            ]
        });

        const bookingRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${token}`)
            .send({
                eventId: event._id.toString(),
                showDate: "2027-05-20",
                showTime: "07:00 PM",
                selections: [{ categoryName: "silver", quantity: 2 }]
            });

        expect(bookingRes.status).toBe(201);
        return { event, booking: bookingRes.body.data };
    };

    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_step8_jwt";
        process.env.RAZORPAY_KEY_ID = "rzp_test_stagepass_001";
        process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret_stagepass_001";
        process.env.RAZORPAY_WEBHOOK_SECRET = "rzp_webhook_secret_stagepass_001";

        if (!process.env.MONGODB_TEST_URI) {
            throw new Error("MONGODB_TEST_URI must be set in backend/.env");
        }

        await connectDB(process.env.MONGODB_TEST_URI);
        await Payment.syncIndexes();

        ownerUser = await User.create({
            name: "Step8 Payer",
            email: `step8-owner-${runId}@example.com`,
            password: "hashedpassword123",
            role: "USER"
        });
        otherUser = await User.create({
            name: "Step8 Other",
            email: `step8-other-${runId}@example.com`,
            password: "hashedpassword123",
            role: "USER"
        });

        ownerToken = jwt.sign(
            { sub: ownerUser._id.toString(), role: ownerUser.role },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
        otherToken = jwt.sign(
            { sub: otherUser._id.toString(), role: otherUser.role },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
    });

    beforeEach(() => {
        process.env.RAZORPAY_KEY_ID = "rzp_test_stagepass_001";
        process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret_stagepass_001";
        process.env.RAZORPAY_WEBHOOK_SECRET = "rzp_webhook_secret_stagepass_001";
        vi.restoreAllMocks();
    });

    afterEach(async () => {
        vi.restoreAllMocks();
        await Payment.deleteMany({ user: { $in: [ownerUser._id, otherUser._id] } });
        await Booking.deleteMany({ user: { $in: [ownerUser._id, otherUser._id] } });
        await Event.deleteMany({ eventCode: { $regex: `^${codePrefix}` } });
    });

    afterAll(async () => {
        await Payment.deleteMany({ user: { $in: [ownerUser._id, otherUser._id] } });
        await Booking.deleteMany({ user: { $in: [ownerUser._id, otherUser._id] } });
        await Event.deleteMany({ eventCode: { $regex: `^${codePrefix}` } });
        await User.deleteMany({ _id: { $in: [ownerUser._id, otherUser._id] } });

        if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = origJwtSecret;
        if (origKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
        else process.env.RAZORPAY_KEY_ID = origKeyId;
        if (origKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
        else process.env.RAZORPAY_KEY_SECRET = origKeySecret;
        if (origWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
        else process.env.RAZORPAY_WEBHOOK_SECRET = origWebhookSecret;
    });

    it("should reject unauthenticated requests on protected payment endpoints", async () => {
        const res1 = await request(app).post("/api/payments/create-order").send({});
        const res2 = await request(app).post("/api/payments/verify").send({});
        expect(res1.status).toBe(401);
        expect(res2.status).toBe(401);
    });

    it("should create a Razorpay order using DB price in paise and enforce booking ownership", async () => {
        const { booking } = await createPaidEventAndPendingBooking("ORDER");
        const expectedPaise = Math.round(booking.priceBreakdown.total * 100);

        const orderSpy = vi.spyOn(razorpayService, "createOrder").mockResolvedValue({
            id: `order_mock_${runId}_1`,
            amount: expectedPaise,
            currency: "INR",
            status: "created"
        });

        const forbiddenRes = await request(app)
            .post("/api/payments/create-order")
            .set("Authorization", `Bearer ${otherToken}`)
            .send({ bookingId: booking._id });
        expect(forbiddenRes.status).toBe(403);
        expect(orderSpy).not.toHaveBeenCalled();

        const res = await request(app)
            .post("/api/payments/create-order")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id });

        expect(res.status).toBe(201);
        expect(res.body.data.keyId).toBe("rzp_test_stagepass_001");
        expect(res.body.data.orderId).toBe(`order_mock_${runId}_1`);
        expect(res.body.data.amount).toBe(expectedPaise);
        expect(res.body.data.currency).toBe("INR");
        expect(res.body.data.keySecret).toBeUndefined();
        expect(orderSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                amount: expectedPaise,
                currency: "INR"
            })
        );

        const persisted = await Payment.findOne({ razorpayOrderId: `order_mock_${runId}_1` });
        expect(persisted).not.toBeNull();
        expect(persisted.amount).toBe(expectedPaise);
        expect(persisted.status).toBe("created");
    });

    it("should verify payment signature, confirm capture, confirm booking, generate QR ticket & PDF, and remain idempotent on duplicate verify", async () => {
        const { booking } = await createPaidEventAndPendingBooking("VERIFY");
        const expectedPaise = Math.round(booking.priceBreakdown.total * 100);
        const orderId = `order_mock_${runId}_2`;
        const paymentId = `pay_mock_${runId}_2`;

        vi.spyOn(razorpayService, "createOrder").mockResolvedValue({
            id: orderId,
            amount: expectedPaise,
            currency: "INR",
            status: "created"
        });
        await request(app)
            .post("/api/payments/create-order")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id });

        vi.spyOn(razorpayService, "fetchPayment").mockResolvedValue({
            id: paymentId,
            order_id: orderId,
            amount: expectedPaise,
            currency: "INR",
            status: "captured",
            method: "upi"
        });

        const signature = signCheckout(orderId, paymentId);

        const verifyRes = await request(app)
            .post("/api/payments/verify")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                bookingId: booking._id,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signature
            });

        expect(verifyRes.status).toBe(200);
        expect(verifyRes.body.data.payment.status).toBe("captured");
        expect(verifyRes.body.data.booking.reservationState).toBe("confirmed");
        expect(verifyRes.body.data.booking.paymentStatus).toBe("paid");
        expect(verifyRes.body.data.ticket.ticketNumber).toMatch(/^STG-/);
        expect(verifyRes.body.data.ticket.qrCodeData).toMatch(/^data:image\/png;base64,/);

        // Duplicate callback must be idempotent without failing or overwriting ticket number
        const dupRes = await request(app)
            .post("/api/payments/verify")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                bookingId: booking._id,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signature
            });

        expect(dupRes.status).toBe(200);
        expect(dupRes.body.data.ticket.ticketNumber).toBe(verifyRes.body.data.ticket.ticketNumber);

        // Fetch ticket & download PDF
        const ticketRes = await request(app)
            .get(`/api/payments/ticket/${booking._id}`)
            .set("Authorization", `Bearer ${ownerToken}`);
        expect(ticketRes.status).toBe(200);
        expect(ticketRes.body.data.ticketNumber).toBe(verifyRes.body.data.ticket.ticketNumber);

        const pdfRes = await request(app)
            .get(`/api/payments/ticket/${booking._id}/pdf`)
            .set("Authorization", `Bearer ${ownerToken}`);
        expect(pdfRes.status).toBe(200);
        expect(pdfRes.headers["content-type"]).toContain("application/pdf");
    });

    it("should reject invalid signature and payment amount mismatch without confirming booking", async () => {
        const { booking } = await createPaidEventAndPendingBooking("TAMPER");
        const expectedPaise = Math.round(booking.priceBreakdown.total * 100);
        const orderId = `order_mock_${runId}_3`;
        const paymentId = `pay_mock_${runId}_3`;

        vi.spyOn(razorpayService, "createOrder").mockResolvedValue({
            id: orderId,
            amount: expectedPaise,
            currency: "INR",
            status: "created"
        });
        await request(app)
            .post("/api/payments/create-order")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id });

        // 1) Invalid signature
        const badSigRes = await request(app)
            .post("/api/payments/verify")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                bookingId: booking._id,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: "invalid_signature_value"
            });
        expect(badSigRes.status).toBe(400);

        // 2) Valid signature but amount mismatch on Razorpay server
        vi.spyOn(razorpayService, "fetchPayment").mockResolvedValue({
            id: paymentId,
            order_id: orderId,
            amount: 100, // mismatched paise
            currency: "INR",
            status: "captured"
        });
        const mismatchRes = await request(app)
            .post("/api/payments/verify")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                bookingId: booking._id,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signCheckout(orderId, paymentId)
            });
        expect(mismatchRes.status).toBe(400);

        const refreshedBooking = await Booking.findById(booking._id);
        expect(refreshedBooking.reservationState).toBe("pending");
        expect(refreshedBooking.ticketNumber).toBeNull();
    });

    it("should require captured status before confirming booking and record failed payments safely", async () => {
        const { booking } = await createPaidEventAndPendingBooking("FAIL");
        const expectedPaise = Math.round(booking.priceBreakdown.total * 100);
        const orderId = `order_mock_${runId}_4`;
        const paymentId = `pay_mock_${runId}_4`;

        vi.spyOn(razorpayService, "createOrder").mockResolvedValue({
            id: orderId,
            amount: expectedPaise,
            currency: "INR",
            status: "created"
        });
        await request(app)
            .post("/api/payments/create-order")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id });

        // Authorized only (not yet captured) must NOT confirm booking
        vi.spyOn(razorpayService, "fetchPayment").mockResolvedValue({
            id: paymentId,
            order_id: orderId,
            amount: expectedPaise,
            currency: "INR",
            status: "authorized"
        });

        const authRes = await request(app)
            .post("/api/payments/verify")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                bookingId: booking._id,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signCheckout(orderId, paymentId)
            });
        expect(authRes.status).toBe(409);

        const failRes = await request(app)
            .post("/api/payments/failure")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                bookingId: booking._id,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                reason: "Insufficient funds"
            });
        expect(failRes.status).toBe(200);
        expect(failRes.body.data.payment.status).toBe("failed");

        const dbBooking = await Booking.findById(booking._id);
        expect(dbBooking.reservationState).toBe("pending");
        expect(dbBooking.ticketNumber).toBeNull();
    });

    it("should verify webhook signatures, confirm captured orders idempotently across retries, and reject invalid signatures", async () => {
        const { booking } = await createPaidEventAndPendingBooking("WEBHOOK");
        const expectedPaise = Math.round(booking.priceBreakdown.total * 100);
        const orderId = `order_mock_${runId}_5`;
        const paymentId = `pay_mock_${runId}_5`;

        vi.spyOn(razorpayService, "createOrder").mockResolvedValue({
            id: orderId,
            amount: expectedPaise,
            currency: "INR",
            status: "created"
        });
        await request(app)
            .post("/api/payments/create-order")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id });

        const webhookPayload = {
            event: "payment.captured",
            payload: {
                payment: {
                    entity: {
                        id: paymentId,
                        order_id: orderId,
                        amount: expectedPaise,
                        currency: "INR",
                        status: "captured",
                        method: "card"
                    }
                }
            }
        };
        const { raw, signature } = signWebhook(webhookPayload);

        // Invalid signature rejected
        const badWebhook = await request(app)
            .post("/api/payments/webhook")
            .set("Content-Type", "application/json")
            .set("x-razorpay-signature", "bad_webhook_sig")
            .set("x-razorpay-event-id", `evt_${runId}_1`)
            .send(raw);
        expect(badWebhook.status).toBe(400);

        // Valid captured webhook confirms booking and generates ticket
        const goodWebhook = await request(app)
            .post("/api/payments/webhook")
            .set("Content-Type", "application/json")
            .set("x-razorpay-signature", signature)
            .set("x-razorpay-event-id", `evt_${runId}_1`)
            .send(raw);
        expect(goodWebhook.status).toBe(200);

        const afterFirst = await Booking.findById(booking._id);
        expect(afterFirst.reservationState).toBe("confirmed");
        expect(afterFirst.paymentStatus).toBe("paid");
        expect(afterFirst.ticketNumber).toMatch(/^STG-/);

        // Retry same webhook event id -> idempotent
        const retryWebhook = await request(app)
            .post("/api/payments/webhook")
            .set("Content-Type", "application/json")
            .set("x-razorpay-signature", signature)
            .set("x-razorpay-event-id", `evt_${runId}_1`)
            .send(raw);
        expect(retryWebhook.status).toBe(200);
        expect(retryWebhook.body.idempotent).toBe(true);

        // Out-of-order delayed payment.authorized must not downgrade captured payment
        const delayedAuthorized = {
            event: "payment.authorized",
            payload: {
                payment: {
                    entity: {
                        id: paymentId,
                        order_id: orderId,
                        amount: expectedPaise,
                        currency: "INR",
                        status: "authorized"
                    }
                }
            }
        };
        const delayedSigned = signWebhook(delayedAuthorized);
        const delayedRes = await request(app)
            .post("/api/payments/webhook")
            .set("Content-Type", "application/json")
            .set("x-razorpay-signature", delayedSigned.signature)
            .set("x-razorpay-event-id", `evt_${runId}_2`)
            .send(delayedSigned.raw);
        expect(delayedRes.status).toBe(200);

        const persistedPayment = await Payment.findOne({ razorpayOrderId: orderId });
        expect(persistedPayment.status).toBe("captured");
    });

    it("should reject create-order on expired bookings and mark late payments for refund reconciliation without overselling", async () => {
        const { event, booking } = await createPaidEventAndPendingBooking("EXPIRE");
        const expectedPaise = Math.round(booking.priceBreakdown.total * 100);
        const orderId = `order_mock_${runId}_6`;
        const paymentId = `pay_mock_${runId}_6`;

        vi.spyOn(razorpayService, "createOrder").mockResolvedValue({
            id: orderId,
            amount: expectedPaise,
            currency: "INR",
            status: "created"
        });
        await request(app)
            .post("/api/payments/create-order")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id });

        // Simulate reservation hold expiry before payment completes
        await Booking.findByIdAndUpdate(booking._id, {
            expiresAt: new Date(Date.now() - 60 * 1000)
        });

        // Creating a new order releases the expired hold & restores seats
        const expiredOrderRes = await request(app)
            .post("/api/payments/create-order")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id });
        expect(expiredOrderRes.status).toBe(410);

        const refreshedEvent = await Event.findById(event._id);
        expect(refreshedEvent.seatsAvailable).toBe(40);

        // Late captured payment arriving via verify for expired booking must trigger refund reconciliation instead of issuing a ticket
        vi.spyOn(razorpayService, "fetchPayment").mockResolvedValue({
            id: paymentId,
            order_id: orderId,
            amount: expectedPaise,
            currency: "INR",
            status: "captured"
        });

        const lateVerifyRes = await request(app)
            .post("/api/payments/verify")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                bookingId: booking._id,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signCheckout(orderId, paymentId)
            });

        expect(lateVerifyRes.status).toBe(409);
        const reconciledPayment = await Payment.findOne({ razorpayOrderId: orderId });
        expect(reconciledPayment.status).toBe("captured");
        expect(reconciledPayment.reconciliationStatus).toBe("late_payment_refund_required");

        const refreshedBooking = await Booking.findById(booking._id);
        expect(refreshedBooking.reservationState).toBe("expired");
        expect(refreshedBooking.ticketNumber).toBeNull();
    });

    it("should complete direct payment checkout by selected method, confirm booking transactionally, generate QR ticket, and enforce ownership/expiry", async () => {
        const { booking } = await createPaidEventAndPendingBooking("DIRECT");

        const forbiddenRes = await request(app)
            .post("/api/payments/checkout")
            .set("Authorization", `Bearer ${otherToken}`)
            .send({ bookingId: booking._id, method: "upi" });
        expect(forbiddenRes.status).toBe(403);

        const invalidMethodRes = await request(app)
            .post("/api/payments/checkout")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id, method: "crypto" });
        expect(invalidMethodRes.status).toBe(400);

        const payRes = await request(app)
            .post("/api/payments/checkout")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id, method: "upi" });

        expect(payRes.status).toBe(200);
        expect(payRes.body.data.payment.method).toBe("MOCK");
        expect(payRes.body.data.payment.status).toBe("SIMULATED");
        expect(payRes.body.data.booking.paymentMethod).toBe("MOCK");
        expect(payRes.body.data.booking.paymentStatus).toBe("SIMULATED");
        expect(payRes.body.data.booking.bookingStatus).toBe("CONFIRMED");
        expect(payRes.body.data.booking.reservationState).toBe("confirmed");
        expect(payRes.body.data.ticket.ticketNumber).toMatch(/^STG-/);
        expect(payRes.body.data.ticket.qrCodeData).toMatch(/^data:image\/png;base64,/);

        // Idempotent repeat call returns the same confirmed ticket
        const dupRes = await request(app)
            .post("/api/payments/checkout")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ bookingId: booking._id, method: "upi" });
        expect(dupRes.status).toBe(200);
        expect(dupRes.body.data.idempotent).toBe(true);
        expect(dupRes.body.data.ticket.ticketNumber).toBe(payRes.body.data.ticket.ticketNumber);
    });
});
