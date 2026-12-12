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
const futureDate = (daysAhead) => new Date(Date.now() + daysAhead * DAY_MS);
const pastDate = (daysAgo) => new Date(Date.now() - daysAgo * DAY_MS);

describe("Booking & Cancellation API (Phase 5)", () => {
    const originalJwtSecret = process.env.JWT_SECRET;
    const runId = Date.now();
    const codePrefix = `BK-TEST-${runId}`;

    let userOne;
    let userTwo;
    let userOneToken;
    let userTwoToken;

    const createTestEvent = (suffix, overrides = {}) =>
        Event.create({
            eventCode: `${codePrefix}-${suffix}`,
            name: `Booking Event ${suffix}`,
            venue: "Mumbai Auditorium",
            category: "concert",
            dateTime: futureDate(10),
            ticketPrice: 500,
            seatsAvailable: 10,
            ...overrides
        });

    beforeAll(async () => {
        if (!process.env.MONGODB_TEST_URI) {
            throw new Error("MONGODB_TEST_URI is missing");
        }

        process.env.JWT_SECRET = "test_secret_for_bookings_api_1234567890";

        await connectDB(process.env.MONGODB_TEST_URI);
        await Promise.all([User.init(), Event.init(), Booking.init()]);

        [userOne, userTwo] = await User.create([
            {
                name: "Booking User One",
                email: `bookings-test-u1-${runId}@example.com`,
                password: "hashed-password-placeholder",
                role: "USER"
            },
            {
                name: "Booking User Two",
                email: `bookings-test-u2-${runId}@example.com`,
                password: "hashed-password-placeholder",
                role: "USER"
            }
        ]);

        const signFor = (user) =>
            jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
                algorithm: "HS256",
                expiresIn: "1h"
            });

        userOneToken = signFor(userOne);
        userTwoToken = signFor(userTwo);
    });

    afterEach(async () => {
        if (mongoose.connection.readyState === 1) {
            await Booking.deleteMany({
                user: { $in: [userOne._id, userTwo._id] }
            });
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
            await Booking.deleteMany({
                user: { $in: [userOne._id, userTwo._id] }
            });
            await Event.deleteMany({
                eventCode: { $regex: new RegExp(`^${codePrefix}-`) }
            });
            await User.deleteMany({
                email: { $regex: new RegExp(`^bookings-test-.*-${runId}@example\\.com$`) }
            });
        }

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    describe("Authentication", () => {
        it("should reject unauthenticated requests across all booking endpoints with 401", async () => {
            const fakeId = "507f1f77bcf86cd799439011";

            const responses = await Promise.all([
                request(app).post(`/api/events/${fakeId}/book`).send({ tickets: 1 }),
                request(app).get("/api/bookings/me"),
                request(app).post(`/api/bookings/${fakeId}/cancel`)
            ]);

            for (const response of responses) {
                expect(response.status).toBe(401);
                expect(response.body.success).toBe(false);
            }
        });
    });

    describe("Booking", () => {
        it("should book tickets, decrease seatsAvailable, calculate totalPrice, and persist booking", async () => {
            const event = await createTestEvent("BOOK-OK", {
                ticketPrice: 750,
                seatsAvailable: 10
            });

            const response = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 3 });

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.data.tickets).toBe(3);
            expect(response.body.data.totalPrice).toBe(2250);
            expect(response.body.data.status).toBe("confirmed");

            const updatedEvent = await Event.findById(event._id);
            expect(updatedEvent.seatsAvailable).toBe(7);

            const savedBooking = await Booking.findById(response.body.data._id);
            expect(savedBooking).not.toBeNull();
            expect(savedBooking.user.toString()).toBe(userOne._id.toString());
            expect(savedBooking.event.toString()).toBe(event._id.toString());
            expect(savedBooking.tickets).toBe(3);
            expect(savedBooking.totalPrice).toBe(2250);
            expect(savedBooking.status).toBe("confirmed");
        });

        it("should reject client-manipulated totalPrice, userId, and status fields with 400", async () => {
            const event = await createTestEvent("TAMPER", {
                ticketPrice: 600,
                seatsAvailable: 10
            });

            const response = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({
                    tickets: 2,
                    totalPrice: 1,
                    userId: userTwo._id.toString(),
                    user: userTwo._id.toString(),
                    status: "cancelled"
                });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);

            const bookingCount = await Booking.countDocuments({ event: event._id });
            expect(bookingCount).toBe(0);

            const unchangedEvent = await Event.findById(event._id);
            expect(unchangedEvent.seatsAvailable).toBe(10);
        });

        it.each([0, -2, 1.5, "2", null])(
            "should reject invalid ticket quantity %s with 400 and create no booking",
            async (invalidTickets) => {
                const event = await createTestEvent("BAD-QTY", { seatsAvailable: 10 });

                const response = await request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set("Authorization", `Bearer ${userOneToken}`)
                    .send({ tickets: invalidTickets });

                expect(response.status).toBe(400);
                expect(response.body.success).toBe(false);

                const bookingCount = await Booking.countDocuments({ event: event._id });
                expect(bookingCount).toBe(0);

                const unchangedEvent = await Event.findById(event._id);
                expect(unchangedEvent.seatsAvailable).toBe(10);
            }
        );

        it("should reject booking past events with 400", async () => {
            const pastEvent = await createTestEvent("PAST", {
                dateTime: pastDate(2),
                seatsAvailable: 10
            });

            const response = await request(app)
                .post(`/api/events/${pastEvent._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 2 });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);

            const bookingCount = await Booking.countDocuments({ event: pastEvent._id });
            expect(bookingCount).toBe(0);
        });

        it("should reject booking more seats than available with 409", async () => {
            const event = await createTestEvent("LOW-SEATS", { seatsAvailable: 2 });

            const response = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 5 });

            expect(response.status).toBe(409);
            expect(response.body.success).toBe(false);

            const unchangedEvent = await Event.findById(event._id);
            expect(unchangedEvent.seatsAvailable).toBe(2);

            const bookingCount = await Booking.countDocuments({ event: event._id });
            expect(bookingCount).toBe(0);
        });

        it("should return 404 for nonexistent event and 400 for malformed event ID", async () => {
            const notFoundRes = await request(app)
                .post("/api/events/507f1f77bcf86cd799439099/book")
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 1 });

            const badIdRes = await request(app)
                .post("/api/events/not-a-valid-object-id/book")
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 1 });

            expect(notFoundRes.status).toBe(404);
            expect(badIdRes.status).toBe(400);
        });
    });

    describe("Booking History", () => {
        it("should return only the authenticated user's bookings with event info and cancelled bookings visible", async () => {
            const eventOne = await createTestEvent("HIST-1", {
                name: "Rock Festival",
                venue: "Mumbai Dome",
                ticketPrice: 1000,
                seatsAvailable: 20
            });
            const eventTwo = await createTestEvent("HIST-2", {
                name: "Cloud Summit",
                venue: "Bengaluru Hall",
                category: "conference",
                ticketPrice: 1500,
                seatsAvailable: 20
            });

            const firstRes = await request(app)
                .post(`/api/events/${eventOne._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 2 });
            expect(firstRes.status).toBe(201);

            const secondRes = await request(app)
                .post(`/api/events/${eventTwo._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 1 });
            expect(secondRes.status).toBe(201);

            // Cancel first booking so history must include both cancelled & confirmed.
            const cancelRes = await request(app)
                .post(`/api/bookings/${firstRes.body.data._id}/cancel`)
                .set("Authorization", `Bearer ${userOneToken}`);
            expect(cancelRes.status).toBe(200);

            // Create another user's booking that must NOT appear in userOne's history.
            const otherRes = await request(app)
                .post(`/api/events/${eventOne._id}/book`)
                .set("Authorization", `Bearer ${userTwoToken}`)
                .send({ tickets: 3 });
            expect(otherRes.status).toBe(201);

            const historyRes = await request(app)
                .get(`/api/bookings/me?userId=${userTwo._id}`)
                .set("Authorization", `Bearer ${userOneToken}`);

            expect(historyRes.status).toBe(200);
            expect(historyRes.body.success).toBe(true);
            expect(historyRes.body.data.length).toBe(2);
            expect(historyRes.body.data[0]._id).toBe(secondRes.body.data._id);
            expect(historyRes.body.data[1]._id).toBe(firstRes.body.data._id);

            const returnedIds = historyRes.body.data.map((b) => b._id);
            expect(returnedIds).not.toContain(otherRes.body.data._id);

            const cancelledEntry = historyRes.body.data.find(
                (b) => b._id === firstRes.body.data._id
            );
            const confirmedEntry = historyRes.body.data.find(
                (b) => b._id === secondRes.body.data._id
            );

            expect(cancelledEntry.status).toBe("cancelled");
            expect(cancelledEntry.event).toMatchObject({
                eventCode: eventOne.eventCode,
                name: "Rock Festival",
                venue: "Mumbai Dome"
            });

            expect(confirmedEntry.status).toBe("confirmed");
            expect(confirmedEntry.event).toMatchObject({
                eventCode: eventTwo.eventCode,
                name: "Cloud Summit",
                venue: "Bengaluru Hall"
            });
        });
    });

    describe("Cancellation", () => {
        it("should allow owner to cancel, change status to cancelled, restore seats, and reject double cancel", async () => {
            const event = await createTestEvent("CANCEL-OK", { seatsAvailable: 10 });

            const bookRes = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 4 });
            expect(bookRes.status).toBe(201);

            const bookingId = bookRes.body.data._id;

            const cancelRes = await request(app)
                .post(`/api/bookings/${bookingId}/cancel`)
                .set("Authorization", `Bearer ${userOneToken}`);

            expect(cancelRes.status).toBe(200);
            expect(cancelRes.body.success).toBe(true);
            expect(cancelRes.body.data.status).toBe("cancelled");

            const dbBooking = await Booking.findById(bookingId);
            expect(dbBooking.status).toBe("cancelled");
            expect(dbBooking.cancelledAt).toBeInstanceOf(Date);

            const restoredEvent = await Event.findById(event._id);
            expect(restoredEvent.seatsAvailable).toBe(10);

            const doubleCancelRes = await request(app)
                .post(`/api/bookings/${bookingId}/cancel`)
                .set("Authorization", `Bearer ${userOneToken}`);

            expect(doubleCancelRes.status).toBe(409);

            const eventAfterDoubleCancel = await Event.findById(event._id);
            expect(eventAfterDoubleCancel.seatsAvailable).toBe(10);
        });

        it("should forbid other users from cancelling a booking with 403", async () => {
            const event = await createTestEvent("CANCEL-OWN", { seatsAvailable: 10 });

            const bookRes = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 2 });
            expect(bookRes.status).toBe(201);

            const otherCancelRes = await request(app)
                .post(`/api/bookings/${bookRes.body.data._id}/cancel`)
                .set("Authorization", `Bearer ${userTwoToken}`);

            expect(otherCancelRes.status).toBe(403);

            const stillConfirmed = await Booking.findById(bookRes.body.data._id);
            expect(stillConfirmed.status).toBe("confirmed");

            const unchangedEvent = await Event.findById(event._id);
            expect(unchangedEvent.seatsAvailable).toBe(8);
        });

        it("should reject cancellation after the event has started with 400", async () => {
            const startedEvent = await createTestEvent("CANCEL-PAST", {
                dateTime: pastDate(1),
                seatsAvailable: 5
            });

            const existingBooking = await Booking.create({
                user: userOne._id,
                event: startedEvent._id,
                tickets: 2,
                totalPrice: 1000,
                status: "confirmed"
            });

            const response = await request(app)
                .post(`/api/bookings/${existingBooking._id}/cancel`)
                .set("Authorization", `Bearer ${userOneToken}`);

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);

            const unchangedBooking = await Booking.findById(existingBooking._id);
            expect(unchangedBooking.status).toBe("confirmed");

            const unchangedEvent = await Event.findById(startedEvent._id);
            expect(unchangedEvent.seatsAvailable).toBe(5);
        });

        it("should return 404 for nonexistent booking and 400 for malformed booking ID", async () => {
            const notFoundRes = await request(app)
                .post("/api/bookings/507f1f77bcf86cd799439099/cancel")
                .set("Authorization", `Bearer ${userOneToken}`);

            const badIdRes = await request(app)
                .post("/api/bookings/not-a-valid-object-id/cancel")
                .set("Authorization", `Bearer ${userOneToken}`);

            expect(notFoundRes.status).toBe(404);
            expect(badIdRes.status).toBe(400);
        });
    });

    describe("Concurrency", () => {
        it("should prevent overselling when two users simultaneously book the remaining seats", async () => {
            const event = await createTestEvent("RACE-2", {
                ticketPrice: 500,
                seatsAvailable: 5
            });

            const responses = await Promise.all([
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set("Authorization", `Bearer ${userOneToken}`)
                    .send({ tickets: 3 }),
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set("Authorization", `Bearer ${userTwoToken}`)
                    .send({ tickets: 3 })
            ]);

            const statuses = responses.map((r) => r.status).sort();
            expect(statuses).toEqual([201, 409]);

            const finalEvent = await Event.findById(event._id);
            expect(finalEvent.seatsAvailable).toBe(2);

            const bookings = await Booking.find({ event: event._id });
            expect(bookings.length).toBe(1);
            expect(bookings[0].tickets).toBe(3);
            expect(bookings[0].status).toBe("confirmed");
        });

        it("should keep seat counts consistent and avoid orphan bookings across a burst of concurrent requests", async () => {
            const event = await createTestEvent("RACE-BURST", {
                ticketPrice: 400,
                seatsAvailable: 4
            });

            const responses = await Promise.all([
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set("Authorization", `Bearer ${userOneToken}`)
                    .send({ tickets: 2 }),
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set("Authorization", `Bearer ${userTwoToken}`)
                    .send({ tickets: 2 }),
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set("Authorization", `Bearer ${userOneToken}`)
                    .send({ tickets: 2 }),
                request(app)
                    .post(`/api/events/${event._id}/book`)
                    .set("Authorization", `Bearer ${userTwoToken}`)
                    .send({ tickets: 2 })
            ]);

            const succeeded = responses.filter((r) => r.status === 201);
            const rejected = responses.filter((r) => r.status === 409);

            expect(succeeded.length).toBe(2);
            expect(rejected.length).toBe(2);

            const finalEvent = await Event.findById(event._id);
            expect(finalEvent.seatsAvailable).toBe(0);

            const dbBookings = await Booking.find({ event: event._id });
            expect(dbBookings.length).toBe(2);
            const totalBookedSeats = dbBookings.reduce((sum, b) => sum + b.tickets, 0);
            expect(totalBookedSeats).toBe(4);
        });

        it("should prevent duplicate seat restoration under concurrent cancellation requests", async () => {
            const event = await createTestEvent("RACE-CANCEL", {
                ticketPrice: 500,
                seatsAvailable: 10
            });

            const bookRes = await request(app)
                .post(`/api/events/${event._id}/book`)
                .set("Authorization", `Bearer ${userOneToken}`)
                .send({ tickets: 4 });
            expect(bookRes.status).toBe(201);

            const cancelResponses = await Promise.all([
                request(app)
                    .post(`/api/bookings/${bookRes.body.data._id}/cancel`)
                    .set("Authorization", `Bearer ${userOneToken}`),
                request(app)
                    .post(`/api/bookings/${bookRes.body.data._id}/cancel`)
                    .set("Authorization", `Bearer ${userOneToken}`)
            ]);

            const statuses = cancelResponses.map((r) => r.status).sort();
            expect(statuses).toEqual([200, 409]);

            const finalEvent = await Event.findById(event._id);
            expect(finalEvent.seatsAvailable).toBe(10);
        });
    });
});
