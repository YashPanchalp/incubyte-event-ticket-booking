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
import Event from "../src/models/Event.js";
import User from "../src/models/User.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("Event Details & Interest API (Step 6)", () => {
    const originalJwtSecret = process.env.JWT_SECRET;
    const runId = Date.now();
    const codePrefix = `EVTDET-${runId}`;

    let userOne;
    let userTwo;
    let tokenOne;
    let tokenTwo;

    const createSampleEvent = async (suffix, overrides = {}) =>
        Event.create({
            eventCode: `${codePrefix}-${suffix}`,
            name: `Live Detail Showcase ${suffix}`,
            venue: "Navlakhi Ground, Vadodara",
            address: "Navlakhi Compound, Rajmahal Road, Vadodara, Gujarat",
            category: "concert",
            dateTime: new Date(Date.now() + 10 * DAY_MS),
            ticketPrice: 799,
            seatsAvailable: 100,
            description: "An unforgettable live musical evening with state-of-the-art sound and lighting.",
            duration: "3 Hours",
            language: "Hindi, Gujarati",
            ageLimit: "5yrs +",
            highlights: ["Live 12-piece orchestra", "Dedicated fan zones", "E-ticket entry"],
            ...overrides
        });

    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_event_details_step6_1234";
        await connectDB(process.env.MONGODB_TEST_URI);
        await Promise.all([User.init(), Event.init()]);

        userOne = await User.create({
            name: "Details User One",
            email: `details-u1-${runId}@example.com`,
            password: "hashed-password"
        });
        userTwo = await User.create({
            name: "Details User Two",
            email: `details-u2-${runId}@example.com`,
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

    it("should reject unauthenticated requests to event detail and interest endpoints with 401", async () => {
        const fakeId = "507f1f77bcf86cd799439011";
        const detailRes = await request(app).get(`/api/events/${fakeId}`);
        const interestRes = await request(app).post(`/api/events/${fakeId}/interest`);

        expect(detailRes.status).toBe(401);
        expect(interestRes.status).toBe(401);
    });

    it("should return event details by MongoDB ID without exposing raw user IDs", async () => {
        const created = await createSampleEvent("FETCH");

        const res = await request(app)
            .get(`/api/events/${created._id}`)
            .set("Authorization", `Bearer ${tokenOne}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data._id).toBe(created._id.toString());
        expect(res.body.data.duration).toBe("3 Hours");
        expect(res.body.data.language).toBe("Hindi, Gujarati");
        expect(res.body.data.interestedCount).toBe(0);
        expect(res.body.data.isInterested).toBe(false);
        expect(res.body.data.isPast).toBe(false);
        expect(res.body.data.interestedUsers).toBeUndefined();
    });

    it("should flag past events with isPast: true", async () => {
        const pastEvent = await createSampleEvent("PAST", {
            dateTime: new Date(Date.now() - 2 * DAY_MS)
        });

        const res = await request(app)
            .get(`/api/events/${pastEvent._id}`)
            .set("Authorization", `Bearer ${tokenOne}`);

        expect(res.status).toBe(200);
        expect(res.body.data.isPast).toBe(true);
    });

    it("should return 404 for nonexistent event ID and 400 for malformed ID", async () => {
        const notFoundRes = await request(app)
            .get("/api/events/507f1f77bcf86cd799439011")
            .set("Authorization", `Bearer ${tokenOne}`);
        const badIdRes = await request(app)
            .get("/api/events/invalid-id")
            .set("Authorization", `Bearer ${tokenOne}`);

        expect(notFoundRes.status).toBe(404);
        expect(badIdRes.status).toBe(400);
    });

    it("should toggle user interest without duplicates and reflect per-user status", async () => {
        const created = await createSampleEvent("INTEREST");

        const firstToggle = await request(app)
            .post(`/api/events/${created._id}/interest`)
            .set("Authorization", `Bearer ${tokenOne}`);
        expect(firstToggle.status).toBe(200);
        expect(firstToggle.body.data).toEqual({
            interestedCount: 1,
            isInterested: true
        });

        const secondUserToggle = await request(app)
            .post(`/api/events/${created._id}/interest`)
            .set("Authorization", `Bearer ${tokenTwo}`);
        expect(secondUserToggle.status).toBe(200);
        expect(secondUserToggle.body.data).toEqual({
            interestedCount: 2,
            isInterested: true
        });

        const detailForUserOne = await request(app)
            .get(`/api/events/${created._id}`)
            .set("Authorization", `Bearer ${tokenOne}`);
        expect(detailForUserOne.body.data.interestedCount).toBe(2);
        expect(detailForUserOne.body.data.isInterested).toBe(true);

        const unToggle = await request(app)
            .post(`/api/events/${created._id}/interest`)
            .set("Authorization", `Bearer ${tokenOne}`);
        expect(unToggle.status).toBe(200);
        expect(unToggle.body.data).toEqual({
            interestedCount: 1,
            isInterested: false
        });
    });
});
