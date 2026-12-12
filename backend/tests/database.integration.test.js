import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";

import connectDB from "../src/config/database.js";
import User from "../src/models/User.js";
import Event from "../src/models/Event.js";

describe("MongoDB Integration", () => {
    beforeAll(async () => {
        if (!process.env.MONGODB_TEST_URI) {
            throw new Error("MONGODB_TEST_URI is missing");
        }

        await connectDB(process.env.MONGODB_TEST_URI);

        await User.init();
        await Event.init();
    });

    afterAll(async () => {
        await mongoose.disconnect();
    });

    it("should save and retrieve a user", async () => {
        const email = `test-${Date.now()}@example.com`;

        const user = await User.create({
            name: "Integration User",
            email,
            password: "password123"
        });

        const savedUser = await User.findById(user._id);

        expect(savedUser).not.toBeNull();
        expect(savedUser.email).toBe(email);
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

        await Event.create(eventData);

        await expect(
            Event.create(eventData)
        ).rejects.toMatchObject({
            code: 11000
        });
    });
});