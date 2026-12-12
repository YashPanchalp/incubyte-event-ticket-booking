import "dotenv/config";
import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
import mongoose from "mongoose";

import connectDB from "../src/config/database.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";
import Booking from "../src/models/Booking.js";

describe("MongoDB Integration", () => {
    const createdIds = {
        users: [],
        events: [],
        bookings: []
    };

    beforeAll(async () => {
        if (!process.env.MONGODB_TEST_URI) {
            throw new Error("MONGODB_TEST_URI is missing");
        }

        await connectDB(process.env.MONGODB_TEST_URI);

        await Promise.all([
            User.init(),
            Event.init(),
            Booking.init()
        ]);
    });

    afterEach(async () => {
        if (createdIds.bookings.length > 0) {
            await Booking.deleteMany({ _id: { $in: createdIds.bookings } });
            createdIds.bookings.length = 0;
        }
        if (createdIds.events.length > 0) {
            await Event.deleteMany({ _id: { $in: createdIds.events } });
            createdIds.events.length = 0;
        }
        if (createdIds.users.length > 0) {
            await User.deleteMany({ _id: { $in: createdIds.users } });
            createdIds.users.length = 0;
        }
    });

    afterAll(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    it("should save and retrieve a user without exposing password by default", async () => {
        const email = `test-${Date.now()}@example.com`;

        const user = await User.create({
            name: "Integration User",
            email,
            password: "password123"
        });
        createdIds.users.push(user._id);

        const savedUser = await User.findById(user._id);

        expect(savedUser).not.toBeNull();
        expect(savedUser.email).toBe(email);
        expect(savedUser.password).toBeUndefined();
        expect(savedUser.createdAt).toBeInstanceOf(Date);
        expect(savedUser.updatedAt).toBeInstanceOf(Date);
    });

    it("should reject duplicate user emails", async () => {
        const email = `dup-${Date.now()}@example.com`;

        const firstUser = await User.create({
            name: "First User",
            email,
            password: "password123"
        });
        createdIds.users.push(firstUser._id);

        await expect(
            User.create({
                name: "Second User",
                email: email.toUpperCase(),
                password: "password123"
            })
        ).rejects.toMatchObject({
            code: 11000
        });
    });

    it("should reject duplicate event codes", async () => {
        const eventCode = `EVT${Date.now()}`;

        const eventData = {
            eventCode,
            name: "Integration Test Event",
            venue: "Ahmedabad",
            category: "conference",
            dateTime: new Date("2027-06-15T10:00:00Z"),
            ticketPrice: 500,
            seatsAvailable: 100
        };

        const createdEvent = await Event.create(eventData);
        createdIds.events.push(createdEvent._id);

        expect(createdEvent.createdAt).toBeInstanceOf(Date);
        expect(createdEvent.updatedAt).toBeInstanceOf(Date);

        await expect(
            Event.create(eventData)
        ).rejects.toMatchObject({
            code: 11000
        });
    });

    it("should save a booking and populate user and event references", async () => {
        const suffix = Date.now();

        const user = await User.create({
            name: "Booking User",
            email: `booking-${suffix}@example.com`,
            password: "password123"
        });
        createdIds.users.push(user._id);

        const event = await Event.create({
            eventCode: `BKEVT${suffix}`,
            name: "Live Concert",
            venue: "Mumbai",
            category: "concert",
            dateTime: new Date("2027-08-20T18:30:00Z"),
            ticketPrice: 1200,
            seatsAvailable: 200
        });
        createdIds.events.push(event._id);

        const booking = await Booking.create({
            user: user._id,
            event: event._id,
            tickets: 2,
            totalPrice: 2400
        });
        createdIds.bookings.push(booking._id);

        const populated = await Booking.findById(booking._id)
            .populate("user")
            .populate("event");

        expect(populated).not.toBeNull();
        expect(populated.status).toBe("confirmed");
        expect(populated.tickets).toBe(2);
        expect(populated.user.email).toBe(user.email);
        expect(populated.event.eventCode).toBe(event.eventCode);
    });
});
