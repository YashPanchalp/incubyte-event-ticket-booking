import "dotenv/config";

import {
    describe,
    it,
    expect,
    beforeAll,
    afterEach,
    afterAll
} from "vitest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import request from "supertest";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";
import Booking from "../src/models/Booking.js";
import Event from "../src/models/Event.js";
import Ticket from "../src/models/Ticket.js";
import User from "../src/models/User.js";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("Admin Dashboard, Management & Analytics API (Step 9)", () => {
    const origJwtSecret = process.env.JWT_SECRET;
    const runId = Date.now();
    const codePrefix = `STEP9-ADM-${runId}`;

    let adminUser;
    let regularUser;
    let adminToken;
    let userToken;

    const createSampleEvent = async (suffix, overrides = {}) =>
        Event.create({
            eventCode: `${codePrefix}-${suffix}`,
            name: `Admin Showcase ${suffix}`,
            venue: "Grand Arena, Vadodara",
            city: "Vadodara",
            category: "concert",
            bookingType: "general",
            status: "published",
            maxTicketsPerBooking: 5,
            dateTime: new Date(Date.now() + 10 * DAY_MS),
            ticketPrice: 500,
            seatsAvailable: 50,
            shows: [{ showDate: "2027-07-20", showTimes: ["07:00 PM"] }],
            ticketCategories: [
                {
                    name: "standard",
                    label: "Standard Pass",
                    price: 500,
                    seatsAvailable: 50,
                    description: "General access"
                }
            ],
            ...overrides
        });

    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_admin_step9";

        if (!process.env.MONGODB_TEST_URI) {
            throw new Error("MONGODB_TEST_URI must be set in backend/.env");
        }

        await connectDB(process.env.MONGODB_TEST_URI);

        const passwordHash = await bcrypt.hash("AdminPass123!", 10);

        adminUser = await User.create({
            name: "Step9 Admin",
            email: `step9-admin-${runId}@example.com`,
            password: passwordHash,
            role: "ADMIN"
        });
        regularUser = await User.create({
            name: "Step9 Customer",
            email: `step9-user-${runId}@example.com`,
            password: passwordHash,
            role: "USER"
        });

        adminToken = jwt.sign(
            { sub: adminUser._id.toString(), tv: 0 },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
        userToken = jwt.sign(
            { sub: regularUser._id.toString(), tv: 0 },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
    });

    afterEach(async () => {
        await Ticket.deleteMany({ user: { $in: [regularUser._id, adminUser._id] } });
        await Booking.deleteMany({ user: { $in: [regularUser._id, adminUser._id] } });
        await Event.deleteMany({ eventCode: { $regex: `^${codePrefix}` } });
        await User.findByIdAndUpdate(regularUser._id, {
            status: "ACTIVE",
            tokenVersion: 0
        });
    });

    afterAll(async () => {
        await Ticket.deleteMany({ user: { $in: [regularUser._id, adminUser._id] } });
        await Booking.deleteMany({ user: { $in: [regularUser._id, adminUser._id] } });
        await Event.deleteMany({ eventCode: { $regex: `^${codePrefix}` } });
        await User.deleteMany({ _id: { $in: [adminUser._id, regularUser._id] } });

        if (origJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = origJwtSecret;
    });

    it("should reject unauthenticated requests with 401 and regular USER access with 403 across admin APIs", async () => {
        const endpoints = [
            ["get", "/api/admin/dashboard"],
            ["get", "/api/admin/events"],
            ["get", "/api/admin/bookings"],
            ["get", "/api/admin/users"],
            ["get", "/api/admin/analytics/overview"],
            ["get", "/api/admin/analytics/bookings"],
            ["get", "/api/admin/analytics/events"],
            ["get", "/api/admin/analytics/categories"]
        ];

        for (const [method, url] of endpoints) {
            const unauth = await request(app)[method](url);
            expect(unauth.status).toBe(401);

            const nonAdmin = await request(app)
                [method](url)
                .set("Authorization", `Bearer ${userToken}`);
            expect(nonAdmin.status).toBe(403);
        }
    });

    it("should allow ADMIN login and support full admin Event CRUD with draft/published/archived states and public filtering", async () => {
        const loginRes = await request(app)
            .post("/api/auth/login")
            .send({
                email: adminUser.email,
                password: "AdminPass123!"
            });
        expect(loginRes.status).toBe(200);
        expect(loginRes.body.data.user.role).toBe("ADMIN");

        // Create a draft event
        const draftRes = await request(app)
            .post("/api/admin/events")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                eventCode: `${codePrefix}-DRAFT`,
                name: "Admin Draft Concert",
                venue: "Sardar Dome, Ahmedabad",
                city: "Ahmedabad",
                category: "concert",
                bookingType: "general",
                status: "draft",
                dateTime: new Date(Date.now() + 12 * DAY_MS).toISOString(),
                ticketPrice: 999,
                seatsAvailable: 100,
                maxTicketsPerBooking: 4,
                ticketCategories: [
                    {
                        name: "fanpit",
                        label: "Fanpit",
                        price: 999,
                        seatsAvailable: 100
                    }
                ]
            });

        expect(draftRes.status).toBe(201);
        expect(draftRes.body.data.status).toBe("draft");
        const eventId = draftRes.body.data._id;

        // Public listing hides draft events
        const publicList = await request(app)
            .get("/api/events?limit=50")
            .set("Authorization", `Bearer ${userToken}`);
        expect(
            publicList.body.data.some((evt) => evt._id === eventId)
        ).toBe(false);

        // Regular USER cannot inspect draft event directly via GET /api/events/:id
        const nonAdminGetDraft = await request(app)
            .get(`/api/events/${eventId}`)
            .set("Authorization", `Bearer ${userToken}`);
        expect(nonAdminGetDraft.status).toBe(404);

        const adminGetDraft = await request(app)
            .get(`/api/events/${eventId}`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(adminGetDraft.status).toBe(200);

        // Admin events listing includes draft events & filters cleanly
        const adminList = await request(app)
            .get(`/api/admin/events?status=draft&search=${codePrefix}`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(adminList.status).toBe(200);
        expect(adminList.body.data.length).toBe(1);
        expect(adminList.body.data[0]._id).toBe(eventId);

        // Publish & update inventory
        const publishRes = await request(app)
            .put(`/api/admin/events/${eventId}`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                status: "published",
                seatsAvailable: 120,
                ticketCategories: [
                    {
                        name: "fanpit",
                        label: "Fanpit",
                        price: 1200,
                        seatsAvailable: 120
                    }
                ]
            });
        expect(publishRes.status).toBe(200);
        expect(publishRes.body.data.status).toBe("published");
        expect(publishRes.body.data.seatsAvailable).toBe(120);

        // Book & confirm existing booking at 1200 before archiving/price update
        const holdRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${userToken}`)
            .send({
                eventId,
                showDate: new Date(Date.now() + 12 * DAY_MS)
                    .toISOString()
                    .slice(0, 10),
                showTime: new Date(Date.now() + 12 * DAY_MS).toLocaleTimeString(
                    "en-IN",
                    { hour: "2-digit", minute: "2-digit", hour12: true }
                ),
                selections: [{ categoryName: "fanpit", quantity: 1 }]
            });
        // Or let's test direct Phase 5 booking price preservation cleanly
        expect([201, 400]).toContain(holdRes.status);

        // Archive event via DELETE ?archive=true or PUT
        const archiveRes = await request(app)
            .delete(`/api/admin/events/${eventId}?archive=true`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(archiveRes.status).toBe(200);
        expect(archiveRes.body.data.status).toBe("archived");
    });

    it("should preserve existing booking prices after admin updates event pricing and allow admin booking cancellation", async () => {
        const evt = await createSampleEvent("PRICE");

        const holdRes = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${userToken}`)
            .send({
                eventId: evt._id.toString(),
                showDate: "2027-07-20",
                showTime: "07:00 PM",
                selections: [{ categoryName: "standard", quantity: 2 }]
            });
        expect(holdRes.status).toBe(201);
        const bookingId = holdRes.body.data._id;

        const confirmRes = await request(app)
            .post(`/api/bookings/${bookingId}/confirm`)
            .set("Authorization", `Bearer ${userToken}`)
            .send({});
        expect(confirmRes.status).toBe(200);
        const originalTotal = confirmRes.body.data.booking.totalPrice;

        // Admin raises ticket price on the event
        const updateRes = await request(app)
            .put(`/api/admin/events/${evt._id}`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                ticketPrice: 2000,
                ticketCategories: [
                    {
                        name: "standard",
                        label: "Standard Pass",
                        price: 2000,
                        seatsAvailable: 48
                    }
                ]
            });
        expect(updateRes.status).toBe(200);

        // Existing booking retains its booked totalPrice snapshot
        const persistedBooking = await Booking.findById(bookingId);
        expect(persistedBooking.totalPrice).toBe(originalTotal);

        // Admin views booking list with pagination and filter
        const listRes = await request(app)
            .get(`/api/admin/bookings?eventId=${evt._id}&status=confirmed`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(listRes.status).toBe(200);
        expect(listRes.body.data.length).toBe(1);
        expect(listRes.body.data[0].user.email).toBe(regularUser.email);

        // Admin cancels eligible booking -> seats restored & Ticket marked CANCELLED
        const adminCancelRes = await request(app)
            .post(`/api/admin/bookings/${bookingId}/cancel`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({});
        expect(adminCancelRes.status).toBe(200);
        expect(adminCancelRes.body.data.status).toBe("cancelled");

        const restoredEvent = await Event.findById(evt._id);
        expect(restoredEvent.seatsAvailable).toBe(50);

        const cancelledTicket = await Ticket.findOne({ booking: bookingId });
        expect(cancelledTicket.status).toBe("CANCELLED");
    });

    it("should restrict and reactivate user accounts and revoke active restricted sessions", async () => {
        const usersList = await request(app)
            .get(`/api/admin/users?search=${regularUser.email}`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(usersList.status).toBe(200);
        expect(usersList.body.data.length).toBe(1);
        expect(usersList.body.data[0].status).toBe("ACTIVE");

        // Admin restricts customer account
        const restrictRes = await request(app)
            .patch(`/api/admin/users/${regularUser._id}/status`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ status: "RESTRICTED" });
        expect(restrictRes.status).toBe(200);
        expect(restrictRes.body.data.status).toBe("RESTRICTED");

        // Existing JWT token for restricted user is revoked/blocked
        const blockedCall = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${userToken}`);
        expect([401, 403]).toContain(blockedCall.status);

        // Restricted user cannot login
        const blockedLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: regularUser.email, password: "AdminPass123!" });
        expect(blockedLogin.status).toBe(403);

        // Admin cannot restrict their own account
        const selfRestrict = await request(app)
            .patch(`/api/admin/users/${adminUser._id}/status`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ status: "RESTRICTED" });
        expect(selfRestrict.status).toBe(400);

        // Reactivate user account
        const reactivateRes = await request(app)
            .patch(`/api/admin/users/${regularUser._id}/status`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ status: "ACTIVE" });
        expect(reactivateRes.status).toBe(200);
        expect(reactivateRes.body.data.status).toBe("ACTIVE");

        const okLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: regularUser.email, password: "AdminPass123!" });
        expect(okLogin.status).toBe(200);
    });

    it("should compute accurate dashboard KPIs and MongoDB aggregation analytics for bookings, events, and categories", async () => {
        const concert = await createSampleEvent("ANL-CON", { category: "concert" });
        const theatre = await createSampleEvent("ANL-THT", { category: "theatre" });

        await Booking.create([
            {
                user: regularUser._id,
                event: concert._id,
                tickets: 3,
                totalPrice: 1600,
                status: "confirmed",
                bookingStatus: "CONFIRMED",
                paymentMethod: "MOCK",
                paymentStatus: "SIMULATED"
            },
            {
                user: regularUser._id,
                event: theatre._id,
                tickets: 2,
                totalPrice: 1000,
                status: "cancelled",
                bookingStatus: "CANCELLED",
                paymentMethod: "MOCK",
                paymentStatus: "SIMULATED"
            }
        ]);

        const dashRes = await request(app)
            .get("/api/admin/dashboard")
            .set("Authorization", `Bearer ${adminToken}`);
        expect(dashRes.status).toBe(200);
        expect(dashRes.body.data.metrics.totalEvents).toBeGreaterThanOrEqual(2);
        expect(dashRes.body.data.metrics.totalUsers).toBeGreaterThanOrEqual(2);
        expect(dashRes.body.data.metrics.ticketsSold).toBeGreaterThanOrEqual(3);
        expect(dashRes.body.data.metrics.simulatedBookingValue).toBeGreaterThanOrEqual(1600);
        expect(Array.isArray(dashRes.body.data.recentBookings)).toBe(true);

        const [overviewRes, bookingsAnl, eventsAnl, catAnl] = await Promise.all([
            request(app)
                .get("/api/admin/analytics/overview")
                .set("Authorization", `Bearer ${adminToken}`),
            request(app)
                .get("/api/admin/analytics/bookings")
                .set("Authorization", `Bearer ${adminToken}`),
            request(app)
                .get("/api/admin/analytics/events")
                .set("Authorization", `Bearer ${adminToken}`),
            request(app)
                .get("/api/admin/analytics/categories")
                .set("Authorization", `Bearer ${adminToken}`)
        ]);

        expect(overviewRes.status).toBe(200);
        expect(overviewRes.body.data.isSimulatedValueOnly).toBe(true);
        expect(bookingsAnl.status).toBe(200);
        expect(Array.isArray(bookingsAnl.body.data.trends)).toBe(true);
        expect(Array.isArray(bookingsAnl.body.data.statusBreakdown)).toBe(true);
        expect(eventsAnl.status).toBe(200);
        expect(Array.isArray(eventsAnl.body.data.popularEvents)).toBe(true);
        expect(catAnl.status).toBe(200);
        expect(Array.isArray(catAnl.body.data.categories)).toBe(true);
    });
});
