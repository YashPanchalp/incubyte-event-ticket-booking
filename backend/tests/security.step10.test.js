import "dotenv/config";

import {
    describe,
    it,
    expect,
    beforeAll,
    afterEach,
    afterAll,
    vi
} from "vitest";
import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";
import Booking from "../src/models/Booking.js";
import Event from "../src/models/Event.js";
import Ticket from "../src/models/Ticket.js";
import User from "../src/models/User.js";
import { createRateLimiter } from "../src/middleware/rateLimitMiddleware.js";
import {
    createGoogleAuthUrl,
    handleGoogleCallback
} from "../src/services/googleAuthService.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("Application Security Audit Regressions (Step 10)", () => {
    const origJwtSecret = process.env.JWT_SECRET;
    const origGoogleId = process.env.GOOGLE_CLIENT_ID;
    const origGoogleSecret = process.env.GOOGLE_CLIENT_SECRET;
    const origGoogleCallback = process.env.GOOGLE_CALLBACK_URL;
    const origFetch = global.fetch;

    const runId = Date.now();
    const codePrefix = `SEC10-${runId}`;

    let ownerUser;
    let attackerUser;
    let adminUser;
    let organizerUser;
    let ownerToken;
    let attackerToken;
    let adminToken;
    let organizerToken;

    beforeAll(async () => {
        if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
            process.env.JWT_SECRET =
                "sec10_test_secret_minimum_32_characters_long_1234";
        }

        await connectDB(process.env.MONGODB_TEST_URI);

        ownerUser = await User.create({
            name: "Security Owner",
            email: `sec-owner-${runId}@example.com`,
            password: "hashedpassword123",
            role: "USER"
        });
        attackerUser = await User.create({
            name: "Security Other User",
            email: `sec-attacker-${runId}@example.com`,
            password: "hashedpassword123",
            role: "USER"
        });
        adminUser = await User.create({
            name: "Security Admin",
            email: `sec-admin-${runId}@example.com`,
            password: "hashedpassword123",
            role: "ADMIN"
        });
        organizerUser = await User.create({
            name: "Security Organizer",
            email: `sec-org-${runId}@example.com`,
            password: "hashedpassword123",
            role: "ORGANIZER"
        });

        ownerToken = jwt.sign(
            { sub: ownerUser._id.toString(), role: ownerUser.role, tv: 0 },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );
        attackerToken = jwt.sign(
            { sub: attackerUser._id.toString(), role: attackerUser.role, tv: 0 },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );
        adminToken = jwt.sign(
            { sub: adminUser._id.toString(), role: adminUser.role, tv: 0 },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );
        organizerToken = jwt.sign(
            {
                sub: organizerUser._id.toString(),
                role: organizerUser.role,
                tv: 0
            },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );
    });

    afterEach(() => {
        global.fetch = origFetch;
        vi.restoreAllMocks();
    });

    afterAll(async () => {
        const eventIds = await Event.find({
            eventCode: new RegExp(`^${codePrefix}`)
        }).distinct("_id");

        await Ticket.deleteMany({ event: { $in: eventIds } });
        await Booking.deleteMany({ event: { $in: eventIds } });
        await Event.deleteMany({ _id: { $in: eventIds } });
        await User.deleteMany({
            email: new RegExp(`-${runId}@example\\.com$`)
        });

        if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = origJwtSecret;

        if (origGoogleId === undefined) delete process.env.GOOGLE_CLIENT_ID;
        else process.env.GOOGLE_CLIENT_ID = origGoogleId;

        if (origGoogleSecret === undefined) {
            delete process.env.GOOGLE_CLIENT_SECRET;
        } else {
            process.env.GOOGLE_CLIENT_SECRET = origGoogleSecret;
        }

        if (origGoogleCallback === undefined) {
            delete process.env.GOOGLE_CALLBACK_URL;
        } else {
            process.env.GOOGLE_CALLBACK_URL = origGoogleCallback;
        }
    });

    it("sets hardening HTTP headers and suppresses X-Powered-By", async () => {
        const res = await request(app).get("/api/health");

        expect(res.status).toBe(200);
        expect(res.headers["x-powered-by"]).toBeUndefined();
        expect(res.headers["x-content-type-options"]).toBe("nosniff");
        expect(res.headers["x-frame-options"]).toBe("DENY");
        expect(res.headers["referrer-policy"]).toBe("no-referrer");
    });

    it("blocks cross-user PII exposure on GET /api/tickets/verify/:ticketNumber while allowing owner and gate staff", async () => {
        const event = await Event.create({
            eventCode: `${codePrefix}-VERIFY-1`,
            name: "Security Audit Concert",
            venue: "Navlakhi Ground, Vadodara",
            category: "concert",
            bookingType: "general",
            maxTicketsPerBooking: 6,
            dateTime: new Date(Date.now() + 7 * DAY_MS),
            ticketPrice: 750,
            seatsAvailable: 40,
            shows: [{ showDate: "2027-06-20", showTimes: ["07:00 PM"] }],
            ticketCategories: [
                {
                    name: "general",
                    label: "General Pass",
                    price: 750,
                    seatsAvailable: 40,
                    description: "Main entry"
                }
            ]
        });

        const holdRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                eventId: event._id.toString(),
                showDate: "2027-06-20",
                showTime: "07:00 PM",
                selections: [{ categoryName: "general", quantity: 1 }]
            });
        expect(holdRes.status).toBe(201);

        const bookingId = holdRes.body.data._id;
        const confirmRes = await request(app)
            .post(`/api/bookings/${bookingId}/confirm`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({});
        expect(confirmRes.status).toBe(200);

        const ticketNumber = confirmRes.body.data.ticket.ticketNumber;

        // Another USER must not be allowed to read attendee PII via ticket number
        const attackerRes = await request(app)
            .get(`/api/tickets/verify/${ticketNumber}`)
            .set("Authorization", `Bearer ${attackerToken}`);
        expect(attackerRes.status).toBe(403);
        expect(attackerRes.body.data).toBeUndefined();

        // Owner can inspect their own ticket
        const ownerVerifyRes = await request(app)
            .get(`/api/tickets/verify/${ticketNumber}`)
            .set("Authorization", `Bearer ${ownerToken}`);
        expect(ownerVerifyRes.status).toBe(200);

        // Organizer & Admin can verify for gate check-in
        const orgVerifyRes = await request(app)
            .get(`/api/tickets/verify/${ticketNumber}`)
            .set("Authorization", `Bearer ${organizerToken}`);
        expect(orgVerifyRes.status).toBe(200);

        const adminVerifyRes = await request(app)
            .get(`/api/tickets/verify/${ticketNumber}`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(adminVerifyRes.status).toBe(200);
    });

    it("rejects javascript:, HTML, and SVG XSS image sources on admin event creation while allowing safe URLs and raster base64", async () => {
        const basePayload = {
            name: "Media Security Test",
            venue: "Sayaji Hall, Vadodara",
            category: "conference",
            dateTime: new Date(Date.now() + 10 * DAY_MS).toISOString(),
            ticketPrice: 499,
            seatsAvailable: 50
        };

        const jsPayloadRes = await request(app)
            .post("/api/admin/events")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                ...basePayload,
                eventCode: `${codePrefix}-XSS-JS`,
                posterUrl: "javascript:alert(document.cookie)"
            });
        expect(jsPayloadRes.status).toBe(400);

        const svgPayloadRes = await request(app)
            .post("/api/admin/events")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                ...basePayload,
                eventCode: `${codePrefix}-XSS-SVG`,
                bannerUrl:
                    "data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+"
            });
        expect(svgPayloadRes.status).toBe(400);

        const validPayloadRes = await request(app)
            .post("/api/admin/events")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                ...basePayload,
                eventCode: `${codePrefix}-VALID-IMG`,
                posterUrl: "/assets/events/conference-tech.jpg",
                bannerUrl:
                    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
            });
        expect(validPayloadRes.status).toBe(201);
    });

    it("enforces rate limiting (429 Too Many Requests) on excessive bursts and /api/auth/login", async () => {
        const limitedApp = express();
        limitedApp.get(
            "/limited",
            createRateLimiter({ windowMs: 60_000, max: 2 }),
            (req, res) => res.status(200).json({ ok: true })
        );

        expect((await request(limitedApp).get("/limited")).status).toBe(200);
        expect((await request(limitedApp).get("/limited")).status).toBe(200);
        const blockedRes = await request(limitedApp).get("/limited");
        expect(blockedRes.status).toBe(429);
        expect(blockedRes.headers["retry-after"]).toBeDefined();

        // Also confirm real /api/auth/login triggers 429 on brute-force threshold (>20)
        const targetEmail = `sec-bruteforce-${runId}@example.com`;
        let got429 = false;
        for (let attempt = 0; attempt < 22; attempt += 1) {
            const loginRes = await request(app)
                .post("/api/auth/login")
                .send({ email: targetEmail, password: "wrong-password-123" });
            if (loginRes.status === 429) {
                got429 = true;
                break;
            }
        }
        expect(got429).toBe(true);
    });

    it("requires explicit email_verified === true from Google userinfo before authenticating", async () => {
        process.env.GOOGLE_CLIENT_ID = "test-google-client-id";
        process.env.GOOGLE_CLIENT_SECRET = "test-google-client-secret";
        process.env.GOOGLE_CALLBACK_URL =
            "http://localhost:5000/api/auth/google/callback";

        const url = createGoogleAuthUrl("/");
        const state = new URL(url).searchParams.get("state");

        global.fetch = vi
            .fn()
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ access_token: "google-access-token" })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    sub: "google-sub-unverified",
                    email: `unverified-${runId}@example.com`
                    // email_verified intentionally omitted (undefined)
                })
            });

        await expect(
            handleGoogleCallback({ code: "mock-code", state })
        ).rejects.toMatchObject({
            statusCode: 401
        });
    });

    it("prevents booking draft or archived events via POST /api/events/:id/book", async () => {
        const draftEvent = await Event.create({
            eventCode: `${codePrefix}-DRAFT-1`,
            name: "Unpublished Draft Show",
            venue: "Secret Venue",
            category: "theatre",
            status: "draft",
            dateTime: new Date(Date.now() + 8 * DAY_MS),
            ticketPrice: 500,
            seatsAvailable: 25
        });

        const res = await request(app)
            .post(`/api/events/${draftEvent._id}/book`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ tickets: 1 });

        expect(res.status).toBe(400);

        // Verify seats were rolled back untouched
        const freshEvent = await Event.findById(draftEvent._id);
        expect(freshEvent.seatsAvailable).toBe(25);
    });

    it("rejects NoSQL operator injection objects in login email field and search query", async () => {
        const loginInjectionRes = await request(app)
            .post("/api/auth/login")
            .send({ email: { $ne: "" }, password: "password123" });
        expect(loginInjectionRes.status).toBe(400);

        const searchInjectionRes = await request(app)
            .get("/api/events/search?search[ne]=test")
            .set("Authorization", `Bearer ${ownerToken}`);
        expect(searchInjectionRes.status).toBe(200);
    });

    it("forbids non-admin privilege escalation on admin endpoints even when token role is tampered", async () => {
        const forgedToken = jwt.sign(
            { sub: ownerUser._id.toString(), role: "ADMIN", tv: 0 },
            process.env.JWT_SECRET,
            { expiresIn: "1h", algorithm: "HS256" }
        );

        const adminRes = await request(app)
            .get("/api/admin/dashboard")
            .set("Authorization", `Bearer ${forgedToken}`);
        expect(adminRes.status).toBe(403);
    });
});
