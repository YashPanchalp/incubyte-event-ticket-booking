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

describe("Event Management API", () => {
    const originalJwtSecret = process.env.JWT_SECRET;
    const runId = Date.now();
    const codePrefix = `EVT-TEST-${runId}`;

    let adminUser;
    let regularUser;
    let adminToken;
    let userToken;

    const buildEventPayload = (suffix, overrides = {}) => ({
        eventCode: `${codePrefix}-${suffix}`,
        name: `Sample Event ${suffix}`,
        venue: "Ahmedabad Convention Center",
        category: "conference",
        dateTime: futureDate(10).toISOString(),
        ticketPrice: 500,
        seatsAvailable: 100,
        ...overrides
    });

    beforeAll(async () => {
        if (!process.env.MONGODB_TEST_URI) {
            throw new Error("MONGODB_TEST_URI is missing");
        }

        process.env.JWT_SECRET = "test_secret_for_events_api_1234567890";

        await connectDB(process.env.MONGODB_TEST_URI);
        await Promise.all([User.init(), Event.init(), Booking.init()]);

        adminUser = await User.create({
            name: "Events Admin",
            email: `events-test-admin-${runId}@example.com`,
            password: "hashed-password-placeholder",
            role: "ADMIN"
        });

        regularUser = await User.create({
            name: "Events Regular User",
            email: `events-test-user-${runId}@example.com`,
            password: "hashed-password-placeholder",
            role: "USER"
        });

        adminToken = jwt.sign(
            { sub: adminUser._id.toString() },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1h" }
        );

        userToken = jwt.sign(
            { sub: regularUser._id.toString() },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1h" }
        );
    });

    afterEach(async () => {
        if (mongoose.connection.readyState === 1) {
            const testEvents = await Event.find(
                { eventCode: { $regex: new RegExp(`^${codePrefix}-`) } },
                { _id: 1 }
            );
            const eventIds = testEvents.map((evt) => evt._id);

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
            const testEvents = await Event.find(
                { eventCode: { $regex: new RegExp(`^${codePrefix}-`) } },
                { _id: 1 }
            );
            const eventIds = testEvents.map((evt) => evt._id);

            if (eventIds.length > 0) {
                await Booking.deleteMany({ event: { $in: eventIds } });
            }

            await Event.deleteMany({
                eventCode: { $regex: new RegExp(`^${codePrefix}-`) }
            });
            await User.deleteMany({
                email: { $regex: new RegExp(`^events-test-.*-${runId}@example\\.com$`) }
            });
        }

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    describe("Authentication & Role Access Control", () => {
        it("should reject unauthenticated requests across all event endpoints with 401", async () => {
            const fakeId = "507f1f77bcf86cd799439011";

            const responses = await Promise.all([
                request(app).post("/api/events").send(buildEventPayload("UNAUTH")),
                request(app).get("/api/events"),
                request(app).get("/api/events/search?name=Sample"),
                request(app).put(`/api/events/${fakeId}`).send({ name: "Updated" }),
                request(app).delete(`/api/events/${fakeId}`),
                request(app).post(`/api/events/${fakeId}/add-seats`).send({ seats: 10 })
            ]);

            for (const response of responses) {
                expect(response.status).toBe(401);
                expect(response.body.success).toBe(false);
            }
        });

        it("should reject invalid and expired JWT tokens on event endpoints with 401", async () => {
            const expiredToken = jwt.sign(
                { sub: regularUser._id.toString() },
                process.env.JWT_SECRET,
                { algorithm: "HS256", expiresIn: "-1s" }
            );

            const invalidRes = await request(app)
                .get("/api/events")
                .set("Authorization", "Bearer not-a-valid-jwt");

            const expiredRes = await request(app)
                .get("/api/events/search?name=Sample")
                .set("Authorization", `Bearer ${expiredToken}`);

            expect(invalidRes.status).toBe(401);
            expect(expiredRes.status).toBe(401);
        });

        it("should forbid USER from creating, updating, or deleting events with 403", async () => {
            const existing = await Event.create(buildEventPayload("RBAC-1"));

            const createRes = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${userToken}`)
                .send(buildEventPayload("RBAC-2"));

            const updateRes = await request(app)
                .put(`/api/events/${existing._id}`)
                .set("Authorization", `Bearer ${userToken}`)
                .send({ name: "Hijacked Event" });

            const deleteRes = await request(app)
                .delete(`/api/events/${existing._id}`)
                .set("Authorization", `Bearer ${userToken}`);

            const addSeatsRes = await request(app)
                .post(`/api/events/${existing._id}/add-seats`)
                .set("Authorization", `Bearer ${userToken}`)
                .send({ seats: 25 });

            expect(createRes.status).toBe(403);
            expect(updateRes.status).toBe(403);
            expect(deleteRes.status).toBe(403);
            expect(addSeatsRes.status).toBe(403);
        });
    });

    describe("POST /api/events", () => {
        it("should allow ADMIN to create an event and normalize eventCode", async () => {
            const payload = buildEventPayload("create-1", {
                eventCode: `  ${codePrefix.toLowerCase()}-create-1  `,
                category: "concert",
                ticketPrice: 1500,
                seatsAvailable: 250
            });

            const response = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(payload);

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.data.eventCode).toBe(`${codePrefix}-CREATE-1`);
            expect(response.body.data.category).toBe("concert");
            expect(response.body.data.seatsAvailable).toBe(250);

            const persisted = await Event.findById(response.body.data._id);
            expect(persisted).not.toBeNull();
            expect(persisted.eventCode).toBe(`${codePrefix}-CREATE-1`);
        });

        it("should allow ADMIN to create a free event with zero ticketPrice and zero seatsAvailable", async () => {
            const response = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(
                    buildEventPayload("FREE-ZERO", {
                        ticketPrice: 0,
                        seatsAvailable: 0
                    })
                );

            expect(response.status).toBe(201);
            expect(response.body.data.ticketPrice).toBe(0);
            expect(response.body.data.seatsAvailable).toBe(0);
        });

        it("should reject duplicate event codes including case-insensitive variants with 409", async () => {
            await Event.create(buildEventPayload("DUP-1"));

            const response = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(
                    buildEventPayload("DUP-COPY", {
                        eventCode: `${codePrefix.toLowerCase()}-dup-1`
                    })
                );

            expect(response.status).toBe(409);
            expect(response.body.success).toBe(false);
        });

        it.each([
            "eventCode",
            "name",
            "venue",
            "category",
            "dateTime",
            "ticketPrice",
            "seatsAvailable"
        ])("should reject missing required field %s with 400", async (missingField) => {
            const payload = buildEventPayload(`MISSING-${missingField}`);
            delete payload[missingField];

            const response = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(payload);

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        it("should reject negative ticketPrice with 400", async () => {
            const response = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(buildEventPayload("NEG-PRICE", { ticketPrice: -10 }));

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        it("should reject negative and fractional seatsAvailable with 400", async () => {
            const negativeRes = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(buildEventPayload("NEG-SEATS", { seatsAvailable: -5 }));

            const fractionalRes = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(buildEventPayload("FRAC-SEATS", { seatsAvailable: 12.5 }));

            expect(negativeRes.status).toBe(400);
            expect(fractionalRes.status).toBe(400);
        });

        it("should reject invalid category with 400", async () => {
            const response = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(buildEventPayload("BAD-CAT", { category: "gaming" }));

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        it("should reject past dateTime on event creation with 400", async () => {
            const response = await request(app)
                .post("/api/events")
                .set("Authorization", `Bearer ${adminToken}`)
                .send(buildEventPayload("PAST-CREATE", { dateTime: pastDate(2).toISOString() }));

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
    });

    describe("GET /api/events", () => {
        it("should return upcoming events sorted chronologically and exclude past events", async () => {
            await Event.create([
                buildEventPayload("PAST", {
                    name: "Past Event",
                    dateTime: pastDate(5)
                }),
                buildEventPayload("UPCOMING-2", {
                    name: "Later Upcoming Event",
                    dateTime: futureDate(20)
                }),
                buildEventPayload("UPCOMING-1", {
                    name: "Sooner Upcoming Event",
                    dateTime: futureDate(5)
                })
            ]);

            const response = await request(app)
                .get("/api/events")
                .set("Authorization", `Bearer ${userToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            const testEvents = response.body.data.filter((evt) =>
                evt.eventCode.startsWith(codePrefix)
            );
            const codes = testEvents.map((evt) => evt.eventCode);

            expect(codes).not.toContain(`${codePrefix}-PAST`);
            expect(codes).toEqual([
                `${codePrefix}-UPCOMING-1`,
                `${codePrefix}-UPCOMING-2`
            ]);
        });

        it("should allow ADMIN to view upcoming events as well", async () => {
            await Event.create(buildEventPayload("ADMIN-READ"));

            const response = await request(app)
                .get("/api/events")
                .set("Authorization", `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(Array.isArray(response.body.data)).toBe(true);
        });

        it("should paginate upcoming events accurately", async () => {
            await Event.create([
                buildEventPayload("PAGE-1", { dateTime: futureDate(2) }),
                buildEventPayload("PAGE-2", { dateTime: futureDate(4) }),
                buildEventPayload("PAGE-3", { dateTime: futureDate(6) })
            ]);

            const page1Res = await request(app)
                .get("/api/events?page=1&limit=2")
                .set("Authorization", `Bearer ${userToken}`);

            const page2Res = await request(app)
                .get("/api/events?page=2&limit=2")
                .set("Authorization", `Bearer ${userToken}`);

            expect(page1Res.status).toBe(200);
            expect(page1Res.body.data.length).toBe(2);
            expect(page1Res.body.pagination).toMatchObject({
                page: 1,
                limit: 2
            });
            expect(page1Res.body.pagination.total).toBeGreaterThanOrEqual(3);
            expect(page1Res.body.pagination.totalPages).toBeGreaterThanOrEqual(2);

            expect(page2Res.status).toBe(200);
            expect(page2Res.body.pagination.page).toBe(2);
            expect(page2Res.body.data.length).toBeGreaterThanOrEqual(1);

            const page1Ids = new Set(page1Res.body.data.map((evt) => evt._id));
            for (const evt of page2Res.body.data) {
                expect(page1Ids.has(evt._id)).toBe(false);
            }
        });

        it("should reject invalid pagination query parameters with 400", async () => {
            const badPageRes = await request(app)
                .get("/api/events?page=0&limit=10")
                .set("Authorization", `Bearer ${userToken}`);

            const badLimitRes = await request(app)
                .get("/api/events?page=1&limit=101")
                .set("Authorization", `Bearer ${userToken}`);

            expect(badPageRes.status).toBe(400);
            expect(badLimitRes.status).toBe(400);
        });
    });

    describe("GET /api/events/search", () => {
        const seedSearchCatalog = async () => {
            await Event.create([
                buildEventPayload("SRCH-1", {
                    name: "Indie Rock Night",
                    venue: "Mumbai Dome",
                    category: "concert",
                    dateTime: futureDate(5),
                    ticketPrice: 800
                }),
                buildEventPayload("SRCH-2", {
                    name: "Node.js Summit",
                    venue: "Bengaluru Tech Park",
                    category: "conference",
                    dateTime: futureDate(15),
                    ticketPrice: 1500
                }),
                buildEventPayload("SRCH-3", {
                    name: "Premier League Final Screening",
                    venue: "Mumbai Sports Club",
                    category: "sports",
                    dateTime: futureDate(25),
                    ticketPrice: 400
                }),
                buildEventPayload("SRCH-4", {
                    name: "Shakespeare Evening",
                    venue: "Delhi Theatre Hall",
                    category: "theatre",
                    dateTime: futureDate(35),
                    ticketPrice: 1200
                })
            ]);
        };

        it("should search by name (partial, case-insensitive)", async () => {
            await seedSearchCatalog();

            const response = await request(app)
                .get("/api/events/search?name=rock")
                .set("Authorization", `Bearer ${userToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            const matching = response.body.data.filter((e) =>
                e.eventCode.startsWith(codePrefix)
            );
            expect(matching.map((e) => e.eventCode)).toEqual([`${codePrefix}-SRCH-1`]);
        });

        it("should search by venue (partial, case-insensitive)", async () => {
            await seedSearchCatalog();

            const response = await request(app)
                .get("/api/events/search?venue=mumbai")
                .set("Authorization", `Bearer ${userToken}`);

            expect(response.status).toBe(200);
            const matching = response.body.data.filter((e) =>
                e.eventCode.startsWith(codePrefix)
            );
            expect(matching.map((e) => e.eventCode)).toEqual([
                `${codePrefix}-SRCH-1`,
                `${codePrefix}-SRCH-3`
            ]);
        });

        it("should search by category", async () => {
            await seedSearchCatalog();

            const response = await request(app)
                .get("/api/events/search?category=conference")
                .set("Authorization", `Bearer ${userToken}`);

            expect(response.status).toBe(200);
            const matching = response.body.data.filter((e) =>
                e.eventCode.startsWith(codePrefix)
            );
            expect(matching.map((e) => e.eventCode)).toEqual([`${codePrefix}-SRCH-2`]);
        });

        it("should search by date range (startDate & endDate)", async () => {
            await seedSearchCatalog();

            const startDate = futureDate(10).toISOString();
            const endDate = futureDate(30).toISOString();

            const response = await request(app)
                .get(`/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
                .set("Authorization", `Bearer ${userToken}`);

            expect(response.status).toBe(200);
            const matching = response.body.data.filter((e) =>
                e.eventCode.startsWith(codePrefix)
            );
            expect(matching.map((e) => e.eventCode)).toEqual([
                `${codePrefix}-SRCH-2`,
                `${codePrefix}-SRCH-3`
            ]);
        });

        it("should search by price range (minPrice & maxPrice) and combined filters", async () => {
            await seedSearchCatalog();

            const priceRes = await request(app)
                .get("/api/events/search?minPrice=700&maxPrice=1300")
                .set("Authorization", `Bearer ${userToken}`);

            expect(priceRes.status).toBe(200);
            const priceMatches = priceRes.body.data.filter((e) =>
                e.eventCode.startsWith(codePrefix)
            );
            expect(priceMatches.map((e) => e.eventCode)).toEqual([
                `${codePrefix}-SRCH-1`,
                `${codePrefix}-SRCH-4`
            ]);

            const combinedRes = await request(app)
                .get("/api/events/search?venue=mumbai&category=concert&minPrice=500&maxPrice=1000")
                .set("Authorization", `Bearer ${userToken}`);

            expect(combinedRes.status).toBe(200);
            const combinedMatches = combinedRes.body.data.filter((e) =>
                e.eventCode.startsWith(codePrefix)
            );
            expect(combinedMatches.map((e) => e.eventCode)).toEqual([
                `${codePrefix}-SRCH-1`
            ]);
        });

        it("should paginate search results and reject invalid search parameters", async () => {
            await seedSearchCatalog();

            const pagedRes = await request(app)
                .get("/api/events/search?venue=mumbai&page=1&limit=1")
                .set("Authorization", `Bearer ${userToken}`);

            expect(pagedRes.status).toBe(200);
            expect(pagedRes.body.data.length).toBe(1);
            expect(pagedRes.body.pagination).toMatchObject({
                page: 1,
                limit: 1
            });

            const badRangeRes = await request(app)
                .get("/api/events/search?minPrice=1000&maxPrice=200")
                .set("Authorization", `Bearer ${userToken}`);

            const badCategoryRes = await request(app)
                .get("/api/events/search?category=gaming")
                .set("Authorization", `Bearer ${userToken}`);

            const badDateRangeRes = await request(app)
                .get(
                    `/api/events/search?startDate=${encodeURIComponent(futureDate(30).toISOString())}&endDate=${encodeURIComponent(futureDate(5).toISOString())}`
                )
                .set("Authorization", `Bearer ${userToken}`);

            expect(badRangeRes.status).toBe(400);
            expect(badCategoryRes.status).toBe(400);
            expect(badDateRangeRes.status).toBe(400);
        });

        it("should exclude past events from search results and handle regex characters safely", async () => {
            await Event.create([
                buildEventPayload("SRCH-PAST", {
                    name: "Node.js (Legacy)",
                    dateTime: pastDate(3),
                    ticketPrice: 500
                }),
                buildEventPayload("SRCH-FUTURE", {
                    name: "Node.js (2027)",
                    dateTime: futureDate(12),
                    ticketPrice: 500
                })
            ]);

            const response = await request(app)
                .get(`/api/events/search?name=${encodeURIComponent("Node.js (")}`)
                .set("Authorization", `Bearer ${userToken}`);

            expect(response.status).toBe(200);
            const matching = response.body.data.filter((e) =>
                e.eventCode.startsWith(codePrefix)
            );
            expect(matching.map((e) => e.eventCode)).toEqual([
                `${codePrefix}-SRCH-FUTURE`
            ]);
        });

        it("should support single-bound price filtering and empty search query", async () => {
            await seedSearchCatalog();

            const minOnlyRes = await request(app)
                .get("/api/events/search?minPrice=1200")
                .set("Authorization", `Bearer ${userToken}`);

            expect(minOnlyRes.status).toBe(200);
            const highPriced = minOnlyRes.body.data.filter((e) =>
                e.eventCode.startsWith(codePrefix)
            );
            expect(highPriced.map((e) => e.eventCode)).toEqual([
                `${codePrefix}-SRCH-2`,
                `${codePrefix}-SRCH-4`
            ]);

            const allRes = await request(app)
                .get("/api/events/search")
                .set("Authorization", `Bearer ${userToken}`);

            expect(allRes.status).toBe(200);
            expect(allRes.body.data.length).toBeGreaterThanOrEqual(4);
        });
    });

    describe("PUT /api/events/:id", () => {
        it("should allow ADMIN to update an event with valid fields", async () => {
            const event = await Event.create(buildEventPayload("UPD-1"));

            const response = await request(app)
                .put(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({
                    name: "Updated Tech Conference",
                    ticketPrice: 750,
                    seatsAvailable: 80
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.name).toBe("Updated Tech Conference");
            expect(response.body.data.ticketPrice).toBe(750);
            expect(response.body.data.seatsAvailable).toBe(80);
        });

        it("should allow updating an event while keeping its own eventCode", async () => {
            const event = await Event.create(buildEventPayload("UPD-SELF"));

            const response = await request(app)
                .put(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({
                    eventCode: event.eventCode.toLowerCase(),
                    venue: "Updated Venue"
                });

            expect(response.status).toBe(200);
            expect(response.body.data.eventCode).toBe(event.eventCode);
            expect(response.body.data.venue).toBe("Updated Venue");
        });

        it("should reject updating an event to another existing eventCode with 409", async () => {
            const first = await Event.create(buildEventPayload("UPD-FIRST"));
            const second = await Event.create(buildEventPayload("UPD-SECOND"));

            const response = await request(app)
                .put(`/api/events/${second._id}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ eventCode: first.eventCode.toLowerCase() });

            expect(response.status).toBe(409);
            expect(response.body.success).toBe(false);
        });

        it("should reject invalid prices, negative seats, and invalid categories on update with 400", async () => {
            const event = await Event.create(buildEventPayload("UPD-VAL"));

            const badPrice = await request(app)
                .put(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ ticketPrice: -1 });

            const badSeats = await request(app)
                .put(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ seatsAvailable: -3 });

            const badCategory = await request(app)
                .put(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ category: "esports" });

            const fractionalSeats = await request(app)
                .put(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ seatsAvailable: 4.5 });

            const emptyBody = await request(app)
                .put(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({});

            expect(badPrice.status).toBe(400);
            expect(badSeats.status).toBe(400);
            expect(badCategory.status).toBe(400);
            expect(fractionalSeats.status).toBe(400);
            expect(emptyBody.status).toBe(400);
        });

        it("should return 404 for nonexistent event ID and 400 for malformed ID", async () => {
            const nonexistentId = "507f1f77bcf86cd799439099";

            const notFoundRes = await request(app)
                .put(`/api/events/${nonexistentId}`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ name: "Ghost Event" });

            const badIdRes = await request(app)
                .put("/api/events/not-a-valid-object-id")
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ name: "Ghost Event" });

            expect(notFoundRes.status).toBe(404);
            expect(badIdRes.status).toBe(400);
        });
    });

    describe("DELETE /api/events/:id", () => {
        it("should allow ADMIN to delete an existing event", async () => {
            const event = await Event.create(buildEventPayload("DEL-1"));

            const response = await request(app)
                .delete(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            const deleted = await Event.findById(event._id);
            expect(deleted).toBeNull();
        });

        it("should return 404 for nonexistent event ID and 400 for malformed ID", async () => {
            const nonexistentId = "507f1f77bcf86cd799439099";

            const notFoundRes = await request(app)
                .delete(`/api/events/${nonexistentId}`)
                .set("Authorization", `Bearer ${adminToken}`);

            const badIdRes = await request(app)
                .delete("/api/events/not-a-valid-object-id")
                .set("Authorization", `Bearer ${adminToken}`);

            expect(notFoundRes.status).toBe(404);
            expect(badIdRes.status).toBe(400);
        });

        it("should reject deletion with 409 when confirmed bookings exist", async () => {
            const event = await Event.create(buildEventPayload("DEL-BOOKED"));
            await Booking.create({
                user: regularUser._id,
                event: event._id,
                tickets: 2,
                totalPrice: 1000,
                status: "confirmed"
            });

            const response = await request(app)
                .delete(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`);

            expect(response.status).toBe(409);
            expect(response.body.success).toBe(false);

            const stillExists = await Event.findById(event._id);
            expect(stillExists).not.toBeNull();
        });

        it("should allow deletion when an event only has cancelled bookings", async () => {
            const event = await Event.create(buildEventPayload("DEL-CANCELLED"));
            await Booking.create({
                user: regularUser._id,
                event: event._id,
                tickets: 1,
                totalPrice: 500,
                status: "cancelled",
                cancelledAt: new Date()
            });

            const response = await request(app)
                .delete(`/api/events/${event._id}`)
                .set("Authorization", `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            const deleted = await Event.findById(event._id);
            expect(deleted).toBeNull();
        });
    });

    describe("POST /api/events/:id/add-seats", () => {
        it("should allow ADMIN to atomically add seats to an upcoming event", async () => {
            const event = await Event.create(
                buildEventPayload("ADD-SEATS-1", { seatsAvailable: 20 })
            );

            const response = await request(app)
                .post(`/api/events/${event._id}/add-seats`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ seats: 50 });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data.seatsAvailable).toBe(70);

            const updated = await Event.findById(event._id);
            expect(updated.seatsAvailable).toBe(70);
        });

        it.each([0, -10, 5.5, "50", null])(
            "should reject invalid seat count %s with 400",
            async (invalidSeats) => {
                const event = await Event.create(
                    buildEventPayload("ADD-SEATS-BAD", { seatsAvailable: 20 })
                );

                const response = await request(app)
                    .post(`/api/events/${event._id}/add-seats`)
                    .set("Authorization", `Bearer ${adminToken}`)
                    .send({ seats: invalidSeats });

                expect(response.status).toBe(400);
                expect(response.body.success).toBe(false);

                const unchanged = await Event.findById(event._id);
                expect(unchanged.seatsAvailable).toBe(20);
            }
        );

        it("should reject missing seats and unexpected fields with 400", async () => {
            const event = await Event.create(
                buildEventPayload("ADD-SEATS-EXTRA", { seatsAvailable: 20 })
            );

            const missingRes = await request(app)
                .post(`/api/events/${event._id}/add-seats`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({});

            const extraRes = await request(app)
                .post(`/api/events/${event._id}/add-seats`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ seats: 10, ticketPrice: 1 });

            expect(missingRes.status).toBe(400);
            expect(extraRes.status).toBe(400);
        });

        it("should reject adding seats to a past event with 400", async () => {
            const pastEvent = await Event.create(
                buildEventPayload("ADD-SEATS-PAST", {
                    dateTime: pastDate(2),
                    seatsAvailable: 20
                })
            );

            const response = await request(app)
                .post(`/api/events/${pastEvent._id}/add-seats`)
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ seats: 15 });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);

            const unchanged = await Event.findById(pastEvent._id);
            expect(unchanged.seatsAvailable).toBe(20);
        });

        it("should return 404 for nonexistent event ID and 400 for malformed ID", async () => {
            const notFoundRes = await request(app)
                .post("/api/events/507f1f77bcf86cd799439099/add-seats")
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ seats: 10 });

            const badIdRes = await request(app)
                .post("/api/events/not-a-valid-object-id/add-seats")
                .set("Authorization", `Bearer ${adminToken}`)
                .send({ seats: 10 });

            expect(notFoundRes.status).toBe(404);
            expect(badIdRes.status).toBe(400);
        });
    });
});
