import "dotenv/config";

import {
    describe,
    it,
    expect,
    beforeAll,
    afterEach,
    afterAll
} from "vitest";
import jwt from "jsonwebtoken";
import request from "supertest";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";
import Booking from "../src/models/Booking.js";
import Event from "../src/models/Event.js";
import Ticket from "../src/models/Ticket.js";
import User from "../src/models/User.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("Booking Confirmation, QR Tickets & Venue Check-In API (Step 8)", () => {
    const origJwtSecret = process.env.JWT_SECRET;
    const runId = Date.now();
    const codePrefix = `STEP8-TKT-${runId}`;

    let userOne;
    let userTwo;
    let adminUser;
    let organizerUser;
    let tokenOne;
    let tokenTwo;
    let adminToken;
    let organizerToken;

    const createEventAndPendingBooking = async (suffix, overrides = {}) => {
        const event = await Event.create({
            eventCode: `${codePrefix}-EVT-${suffix}`,
            name: `Live Acoustic Night ${suffix}`,
            venue: "Sir Sayajirao Nagargruh, Vadodara",
            category: "concert",
            bookingType: "general",
            maxTicketsPerBooking: 6,
            dateTime: new Date(Date.now() + 7 * DAY_MS),
            ticketPrice: 600,
            seatsAvailable: 30,
            shows: [{ showDate: "2027-06-15", showTimes: ["07:00 PM"] }],
            ticketCategories: [
                {
                    name: "gold",
                    label: "Gold Pass",
                    price: 600,
                    seatsAvailable: 30,
                    description: "Main hall seating"
                }
            ],
            ...overrides
        });

        const holdRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: event._id.toString(),
                showDate: "2027-06-15",
                showTime: "07:00 PM",
                selections: [{ categoryName: "gold", quantity: 2 }]
            });

        expect(holdRes.status).toBe(201);
        return { event, booking: holdRes.body.data };
    };

    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_ticket_step8";

        if (!process.env.MONGODB_TEST_URI) {
            throw new Error("MONGODB_TEST_URI must be set in backend/.env");
        }

        await connectDB(process.env.MONGODB_TEST_URI);
        await Ticket.syncIndexes();

        userOne = await User.create({
            name: "Ticket Owner",
            email: `tkt-owner-${runId}@example.com`,
            password: "hashedpassword123",
            role: "USER"
        });
        userTwo = await User.create({
            name: "Other User",
            email: `tkt-other-${runId}@example.com`,
            password: "hashedpassword123",
            role: "USER"
        });
        adminUser = await User.create({
            name: "Admin User",
            email: `tkt-admin-${runId}@example.com`,
            password: "hashedpassword123",
            role: "ADMIN"
        });
        organizerUser = await User.create({
            name: "Organizer User",
            email: `tkt-org-${runId}@example.com`,
            password: "hashedpassword123",
            role: "ORGANIZER"
        });

        tokenOne = jwt.sign(
            { sub: userOne._id.toString(), role: userOne.role },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
        tokenTwo = jwt.sign(
            { sub: userTwo._id.toString(), role: userTwo.role },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
        adminToken = jwt.sign(
            { sub: adminUser._id.toString(), role: adminUser.role },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
        organizerToken = jwt.sign(
            { sub: organizerUser._id.toString(), role: organizerUser.role },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
    });

    afterEach(async () => {
        await Ticket.deleteMany({ user: { $in: [userOne._id, userTwo._id] } });
        await Booking.deleteMany({ user: { $in: [userOne._id, userTwo._id] } });
        await Event.deleteMany({ eventCode: { $regex: `^${codePrefix}` } });
    });

    afterAll(async () => {
        await Ticket.deleteMany({ user: { $in: [userOne._id, userTwo._id] } });
        await Booking.deleteMany({ user: { $in: [userOne._id, userTwo._id] } });
        await Event.deleteMany({ eventCode: { $regex: `^${codePrefix}` } });
        await User.deleteMany({
            _id: {
                $in: [userOne._id, userTwo._id, adminUser._id, organizerUser._id]
            }
        });

        if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = origJwtSecret;
    });

    it("should confirm booking with MOCK/SIMULATED/CONFIRMED status, recalculate total from DB, and generate Ticket with QR code", async () => {
        const { event, booking } = await createEventAndPendingBooking("CONFIRM");

        // Tamper stored booking totalPrice to confirm recalculation from Event DB pricing
        await Booking.findByIdAndUpdate(booking._id, { totalPrice: 1 });

        const res = await request(app)
            .post(`/api/bookings/${booking._id}/confirm`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});

        expect(res.status).toBe(200);
        expect(res.body.data.booking.paymentMethod).toBe("MOCK");
        expect(res.body.data.booking.paymentStatus).toBe("SIMULATED");
        expect(res.body.data.booking.bookingStatus).toBe("CONFIRMED");
        expect(res.body.data.booking.reservationState).toBe("confirmed");
        expect(res.body.data.booking.totalPrice).toBeGreaterThan(1000);
        expect(res.body.data.booking.razorpayPaymentId).toBeUndefined();

        const ticket = res.body.data.ticket;
        expect(ticket.ticketNumber).toMatch(/^STG-/);
        expect(ticket.bookingReference).toBeTruthy();
        expect(ticket.qrCode).toMatch(/^data:image\/png;base64,/);
        expect(ticket.status).toBe("ACTIVE");
        expect(ticket.issuedAt).toBeTruthy();

        const persistedTicket = await Ticket.findOne({ booking: booking._id });
        expect(persistedTicket).not.toBeNull();
        expect(persistedTicket.ticketNumber).toBe(ticket.ticketNumber);
        expect(persistedTicket.event.toString()).toBe(event._id.toString());
    });

    it("should reject duplicate booking confirmation with 409 and enforce booking ownership", async () => {
        const { booking } = await createEventAndPendingBooking("DUP");

        const forbiddenRes = await request(app)
            .post(`/api/bookings/${booking._id}/confirm`)
            .set("Authorization", `Bearer ${tokenTwo}`)
            .send({});
        expect(forbiddenRes.status).toBe(403);

        const firstRes = await request(app)
            .post(`/api/bookings/${booking._id}/confirm`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});
        expect(firstRes.status).toBe(200);

        const secondRes = await request(app)
            .post(`/api/bookings/${booking._id}/confirm`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});
        expect(secondRes.status).toBe(409);
        expect(secondRes.body.message).toMatch(/already confirmed/i);
    });

    it("should reject confirmation on expired holds or past events", async () => {
        const { event, booking } = await createEventAndPendingBooking("EXP");

        await Booking.findByIdAndUpdate(booking._id, {
            expiresAt: new Date(Date.now() - 60 * 1000)
        });

        const expiredRes = await request(app)
            .post(`/api/bookings/${booking._id}/confirm`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});
        expect(expiredRes.status).toBe(410);

        const restoredEvent = await Event.findById(event._id);
        expect(restoredEvent.seatsAvailable).toBe(30);
    });

    it("should verify active ticket, allow ADMIN or ORGANIZER check-in once, reject duplicate check-in, and reject unauthorized USER check-in", async () => {
        const { booking } = await createEventAndPendingBooking("VERIFY");

        const confirmRes = await request(app)
            .post(`/api/bookings/${booking._id}/confirm`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});
        expect(confirmRes.status).toBe(200);
        const { ticketNumber } = confirmRes.body.data.ticket;

        const verifyRes = await request(app)
            .get(`/api/tickets/verify/${ticketNumber}`)
            .set("Authorization", `Bearer ${organizerToken}`);
        expect(verifyRes.status).toBe(200);
        expect(verifyRes.body.data.valid).toBe(true);
        expect(verifyRes.body.data.status).toBe("ACTIVE");

        // Unauthenticated rejected
        const unauthCheckIn = await request(app)
            .post(`/api/tickets/check-in/${ticketNumber}`)
            .send({});
        expect(unauthCheckIn.status).toBe(401);

        // Regular USER rejected
        const userCheckIn = await request(app)
            .post(`/api/tickets/check-in/${ticketNumber}`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});
        expect(userCheckIn.status).toBe(403);

        // ORGANIZER allowed once
        const orgCheckIn = await request(app)
            .post(`/api/tickets/check-in/${ticketNumber}`)
            .set("Authorization", `Bearer ${organizerToken}`)
            .send({});
        expect(orgCheckIn.status).toBe(200);
        expect(orgCheckIn.body.data.status).toBe("CHECKED_IN");

        // Duplicate check-in by ADMIN rejected with 409
        const dupCheckIn = await request(app)
            .post(`/api/tickets/check-in/${ticketNumber}`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({});
        expect(dupCheckIn.status).toBe(409);
    });

    it("should invalidate and mark ticket as CANCELLED when its booking is cancelled", async () => {
        const { booking } = await createEventAndPendingBooking("CANCEL");

        const confirmRes = await request(app)
            .post(`/api/bookings/${booking._id}/confirm`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});
        const { ticketNumber } = confirmRes.body.data.ticket;

        const cancelRes = await request(app)
            .post(`/api/bookings/${booking._id}/cancel`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});
        expect(cancelRes.status).toBe(200);

        const cancelledTicket = await Ticket.findOne({ ticketNumber });
        expect(cancelledTicket.status).toBe("CANCELLED");

        const verifyCancelled = await request(app)
            .get(`/api/tickets/verify/${ticketNumber}`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(verifyCancelled.status).toBe(400);

        const checkInCancelled = await request(app)
            .post(`/api/tickets/check-in/${ticketNumber}`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({});
        expect(checkInCancelled.status).toBe(400);
    });

    it("should fetch booking and generated ticket together via GET /api/tickets/booking/:bookingId and enforce ownership", async () => {
        const { booking } = await createEventAndPendingBooking("FETCH");

        const confirmRes = await request(app)
            .post(`/api/bookings/${booking._id}/confirm`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({});
        expect(confirmRes.status).toBe(200);

        const forbidden = await request(app)
            .get(`/api/tickets/booking/${booking._id}`)
            .set("Authorization", `Bearer ${tokenTwo}`);
        expect(forbidden.status).toBe(403);

        const ownerRes = await request(app)
            .get(`/api/tickets/booking/${booking._id}`)
            .set("Authorization", `Bearer ${tokenOne}`);
        expect(ownerRes.status).toBe(200);
        expect(ownerRes.body.data.booking._id).toBe(booking._id);
        expect(ownerRes.body.data.ticket.ticketNumber).toBe(
            confirmRes.body.data.ticket.ticketNumber
        );
    });
});
