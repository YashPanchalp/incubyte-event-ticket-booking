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
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";
import Booking from "../src/models/Booking.js";
import Event from "../src/models/Event.js";
import User from "../src/models/User.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("Booking Workflow API (Step 7)", () => {
    const originalJwtSecret = process.env.JWT_SECRET;
    const runId = Date.now();
    const codePrefix = `STEP7-BK-${runId}`;

    let userOne;
    let userTwo;
    let tokenOne;
    let tokenTwo;

    const createGeneralEvent = async (suffix, overrides = {}) =>
        Event.create({
            eventCode: `${codePrefix}-GEN-${suffix}`,
            name: `Concert Showcase ${suffix}`,
            venue: "Navlakhi Ground, Vadodara",
            category: "concert",
            bookingType: "general",
            maxTicketsPerBooking: 6,
            dateTime: new Date(Date.now() + 7 * DAY_MS),
            ticketPrice: 500,
            seatsAvailable: 40,
            shows: [
                {
                    showDate: "2027-04-10",
                    showTimes: ["05:00 PM", "08:00 PM"]
                },
                {
                    showDate: "2027-04-11",
                    showTimes: ["07:00 PM"]
                }
            ],
            ticketCategories: [
                {
                    name: "silver",
                    label: "Silver Standing",
                    price: 500,
                    seatsAvailable: 30,
                    description: "General standing arena pass"
                },
                {
                    name: "vip",
                    label: "VIP Lounge",
                    price: 1500,
                    seatsAvailable: 10,
                    description: "Front-row VIP viewing enclosure"
                }
            ],
            ...overrides
        });

    const createSeatedEvent = async (suffix, overrides = {}) =>
        Event.create({
            eventCode: `${codePrefix}-SEAT-${suffix}`,
            name: `Theatre Play ${suffix}`,
            venue: "NCPA Theatre, Mumbai",
            category: "theatre",
            bookingType: "seated",
            maxTicketsPerBooking: 5,
            dateTime: new Date(Date.now() + 10 * DAY_MS),
            ticketPrice: 800,
            seatsAvailable: 24,
            shows: [
                {
                    showDate: "2027-04-15",
                    showTimes: ["07:30 PM"]
                }
            ],
            ticketCategories: [
                {
                    name: "balcony",
                    label: "Balcony",
                    price: 800,
                    seatsAvailable: 12
                },
                {
                    name: "orchestra",
                    label: "Orchestra Front",
                    price: 1600,
                    seatsAvailable: 12
                }
            ],
            seatLayout: {
                rows: ["A", "B", "C", "D"],
                seatsPerRow: 6
            },
            ...overrides
        });

    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_step7_booking_12345678";
        await connectDB(process.env.MONGODB_TEST_URI);
        await Promise.all([User.init(), Event.init(), Booking.syncIndexes()]);

        userOne = await User.create({
            name: "Step7 User One",
            email: `step7-u1-${runId}@example.com`,
            password: "hashed-password"
        });
        userTwo = await User.create({
            name: "Step7 User Two",
            email: `step7-u2-${runId}@example.com`,
            password: "hashed-password"
        });

        tokenOne = jwt.sign(
            { sub: userOne._id.toString() },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1h" }
        );
        tokenTwo = jwt.sign(
            { sub: userTwo._id.toString() },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1h" }
        );
    });

    afterEach(async () => {
        if (mongoose.connection.readyState === 1) {
            const events = await Event.find(
                { eventCode: { $regex: new RegExp(`^${codePrefix}-`) } },
                { _id: 1 }
            );
            const eventIds = events.map((e) => e._id);
            if (eventIds.length > 0) {
                await Booking.deleteMany({ event: { $in: eventIds } });
            }
            await Event.deleteMany({
                eventCode: { $regex: new RegExp(`^${codePrefix}-`) }
            });
        }
    });

    afterAll(async () => {
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }

        if (mongoose.connection.readyState === 1) {
            await User.deleteMany({
                _id: { $in: [userOne?._id, userTwo?._id].filter(Boolean) }
            });
            await mongoose.disconnect();
        }
    });

    it("should reject unauthenticated requests across Step 7 booking endpoints", async () => {
        const fakeEventId = "507f1f77bcf86cd799439011";
        const responses = await Promise.all([
            request(app).get(`/api/bookings/availability/${fakeEventId}`),
            request(app).post("/api/bookings/validate").send({}),
            request(app).post("/api/bookings").send({}),
            request(app).get("/api/bookings/my-bookings"),
            request(app).delete(`/api/bookings/${fakeEventId}`)
        ]);

        for (const res of responses) {
            expect(res.status).toBe(401);
        }
    });

    it("should return shows, categories, and availability for an event", async () => {
        const event = await createGeneralEvent("AVAIL");

        const res = await request(app)
            .get(`/api/bookings/availability/${event._id}`)
            .set("Authorization", `Bearer ${tokenOne}`);

        expect(res.status).toBe(200);
        expect(res.body.data.bookingType).toBe("general");
        expect(res.body.data.maxTicketsPerBooking).toBe(6);
        expect(res.body.data.shows).toHaveLength(2);
        expect(res.body.data.ticketCategories).toHaveLength(2);
    });

    it("should validate show date, show time, category selection, and compute backend prices", async () => {
        const event = await createGeneralEvent("VAL");

        const validRes = await request(app)
            .post("/api/bookings/validate")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: event._id.toString(),
                showDate: "2027-04-10",
                showTime: "05:00 PM",
                selections: [
                    { categoryName: "silver", quantity: 2 },
                    { categoryName: "vip", quantity: 1 }
                ]
            });

        expect(validRes.status).toBe(200);
        expect(validRes.body.data.totalTickets).toBe(3);
        expect(validRes.body.data.priceBreakdown.subtotal).toBe(2500);
        expect(validRes.body.data.priceBreakdown.total).toBeGreaterThan(2500);

        const badTimeRes = await request(app)
            .post("/api/bookings/validate")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: event._id.toString(),
                showDate: "2027-04-10",
                showTime: "11:59 PM",
                selections: [{ categoryName: "silver", quantity: 1 }]
            });

        expect(badTimeRes.status).toBe(400);

        const overLimitRes = await request(app)
            .post("/api/bookings/validate")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: event._id.toString(),
                showDate: "2027-04-10",
                showTime: "05:00 PM",
                selections: [{ categoryName: "silver", quantity: 7 }]
            });

        expect(overLimitRes.status).toBe(400);
    });

    it("should reserve general admission tickets transactionally and ignore client price/user manipulation", async () => {
        const event = await createGeneralEvent("BOOK-GEN");

        const createRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: event._id.toString(),
                showDate: "2027-04-10",
                showTime: "08:00 PM",
                selections: [{ categoryName: "vip", quantity: 2 }]
            });

        expect(createRes.status).toBe(201);
        const booking = createRes.body.data;
        expect(booking.user.toString()).toBe(userOne._id.toString());
        expect(booking.tickets).toBe(2);
        expect(booking.showDate).toBe("2027-04-10");
        expect(booking.showTime).toBe("08:00 PM");
        expect(booking.priceBreakdown.subtotal).toBe(3000);
        expect(booking.reservationState).toBe("pending");
        expect(booking.expiresAt).toBeTruthy();

        const refreshedEvent = await Event.findById(event._id).lean();
        expect(refreshedEvent.seatsAvailable).toBe(38);
        const vipTier = refreshedEvent.ticketCategories.find((c) => c.name === "vip");
        expect(vipTier.seatsAvailable).toBe(8);

        // Fetching by ID enforces ownership
        const forbiddenRes = await request(app)
            .get(`/api/bookings/${booking._id}`)
            .set("Authorization", `Bearer ${tokenTwo}`);
        expect(forbiddenRes.status).toBe(403);

        const ownerGetRes = await request(app)
            .get(`/api/bookings/${booking._id}`)
            .set("Authorization", `Bearer ${tokenOne}`);
        expect(ownerGetRes.status).toBe(200);

        const myBookingsRes = await request(app)
            .get("/api/bookings/my-bookings")
            .set("Authorization", `Bearer ${tokenOne}`);
        expect(myBookingsRes.status).toBe(200);
        expect(myBookingsRes.body.data).toHaveLength(1);
    });

    it("should reject seat selection for general admission events and require matching seats for seated events", async () => {
        const genEvent = await createGeneralEvent("NO-SEAT");
        const seatEvent = await createSeatedEvent("REQ-SEAT");

        const genWithSeatsRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: genEvent._id.toString(),
                showDate: "2027-04-10",
                showTime: "05:00 PM",
                selections: [{ categoryName: "silver", quantity: 1 }],
                selectedSeats: ["A1"]
            });
        expect(genWithSeatsRes.status).toBe(400);

        const seatMismatchRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: seatEvent._id.toString(),
                showDate: "2027-04-15",
                showTime: "07:30 PM",
                selections: [{ categoryName: "orchestra", quantity: 2 }],
                selectedSeats: ["A1"]
            });
        expect(seatMismatchRes.status).toBe(400);
    });

    it("should prevent duplicate active seat reservations and concurrent seat overselling", async () => {
        const seatEvent = await createSeatedEvent("CONC-SEAT");

        const payloadOne = {
            eventId: seatEvent._id.toString(),
            showDate: "2027-04-15",
            showTime: "07:30 PM",
            selections: [{ categoryName: "orchestra", quantity: 2 }],
            selectedSeats: ["A1", "A2"]
        };
        const payloadTwo = {
            eventId: seatEvent._id.toString(),
            showDate: "2027-04-15",
            showTime: "07:30 PM",
            selections: [{ categoryName: "orchestra", quantity: 2 }],
            selectedSeats: ["A2", "A3"]
        };

        const [resA, resB] = await Promise.all([
            request(app)
                .post("/api/bookings")
                .set("Authorization", `Bearer ${tokenOne}`)
                .send(payloadOne),
            request(app)
                .post("/api/bookings")
                .set("Authorization", `Bearer ${tokenTwo}`)
                .send(payloadTwo)
        ]);

        const statuses = [resA.status, resB.status].sort();
        expect(statuses).toEqual([201, 409]);

        const afterEvent = await Event.findById(seatEvent._id).lean();
        expect(afterEvent.seatsAvailable).toBe(22);

        const activeBookings = await Booking.find({
            event: seatEvent._id,
            status: "confirmed"
        }).lean();
        expect(activeBookings).toHaveLength(1);
    });

    it("should release inventory on DELETE /api/bookings/:bookingId and allow re-booking the freed seats", async () => {
        const seatEvent = await createSeatedEvent("DEL-SEAT");

        const createRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: seatEvent._id.toString(),
                showDate: "2027-04-15",
                showTime: "07:30 PM",
                selections: [{ categoryName: "balcony", quantity: 2 }],
                selectedSeats: ["D1", "D2"]
            });

        expect(createRes.status).toBe(201);
        const bookingId = createRes.body.data._id;

        const otherDeleteRes = await request(app)
            .delete(`/api/bookings/${bookingId}`)
            .set("Authorization", `Bearer ${tokenTwo}`);
        expect(otherDeleteRes.status).toBe(403);

        const deleteRes = await request(app)
            .delete(`/api/bookings/${bookingId}`)
            .set("Authorization", `Bearer ${tokenOne}`);
        expect(deleteRes.status).toBe(200);
        expect(deleteRes.body.data.status).toBe("cancelled");

        const afterCancelEvent = await Event.findById(seatEvent._id).lean();
        expect(afterCancelEvent.seatsAvailable).toBe(24);

        const rebookRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenTwo}`)
            .send({
                eventId: seatEvent._id.toString(),
                showDate: "2027-04-15",
                showTime: "07:30 PM",
                selections: [{ categoryName: "balcony", quantity: 2 }],
                selectedSeats: ["D1", "D2"]
            });
        expect(rebookRes.status).toBe(201);
    });

    it("should release expired pending reservations automatically and restore inventory", async () => {
        const seatEvent = await createSeatedEvent("EXPIRY");

        const expiredBooking = await Booking.create({
            user: userOne._id,
            event: seatEvent._id,
            tickets: 2,
            totalPrice: 1600,
            showDate: "2027-04-15",
            showTime: "07:30 PM",
            ticketSelections: [
                { categoryName: "balcony", quantity: 2, unitPrice: 800, subtotal: 1600 }
            ],
            selectedSeats: ["C1", "C2"],
            status: "confirmed",
            reservationState: "pending",
            expiresAt: new Date(Date.now() - 60000)
        });

        await Event.findByIdAndUpdate(seatEvent._id, {
            $inc: { seatsAvailable: -2, "ticketCategories.0.seatsAvailable": -2 }
        });

        // Checking availability should trigger expired pending hold release
        const availRes = await request(app)
            .get(`/api/bookings/availability/${seatEvent._id}`)
            .set("Authorization", `Bearer ${tokenTwo}`);

        expect(availRes.status).toBe(200);
        expect(availRes.body.data.seatsAvailable).toBe(24);
        expect(
            availRes.body.data.reservedSeatsByShow["2027-04-15|07:30 PM"] || []
        ).toEqual([]);

        const updatedHold = await Booking.findById(expiredBooking._id).lean();
        expect(updatedHold.status).toBe("cancelled");
        expect(updatedHold.reservationState).toBe("expired");
    });

    it("should reject booking when requested category or event is sold out", async () => {
        const soldOutEvent = await createGeneralEvent("SOLDOUT", {
            seatsAvailable: 0,
            ticketCategories: [
                { name: "silver", label: "Silver", price: 500, seatsAvailable: 0 }
            ]
        });

        const res = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                eventId: soldOutEvent._id.toString(),
                showDate: "2027-04-10",
                showTime: "05:00 PM",
                selections: [{ categoryName: "silver", quantity: 1 }]
            });

        expect(res.status).toBe(409);
    });
});
