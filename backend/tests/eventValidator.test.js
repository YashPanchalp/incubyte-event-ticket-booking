import { describe, it, expect } from "vitest";
import {
    createEventSchema,
    updateEventSchema,
    searchEventSchema,
    addSeatsSchema
} from "../src/validators/eventValidator.js";

describe("Event Validators", () => {
    const validCreate = {
        eventCode: "  evt001  ",
        name: "Indie Rock Concert",
        venue: "Mumbai Arena",
        category: "concert",
        dateTime: "2027-08-15T18:00:00.000Z",
        ticketPrice: 999,
        seatsAvailable: 120
    };

    describe("createEventSchema", () => {
        it("should validate and normalize a valid event payload", () => {
            const result = createEventSchema.safeParse(validCreate);

            expect(result.success).toBe(true);
            expect(result.data.eventCode).toBe("EVT001");
            expect(result.data.dateTime).toBeInstanceOf(Date);
        });

        it("should reject missing required fields, null dates, and non-numeric types", () => {
            expect(createEventSchema.safeParse({}).success).toBe(false);
            expect(
                createEventSchema.safeParse({ ...validCreate, dateTime: null }).success
            ).toBe(false);
            expect(
                createEventSchema.safeParse({ ...validCreate, ticketPrice: "" }).success
            ).toBe(false);
            expect(
                createEventSchema.safeParse({ ...validCreate, seatsAvailable: 10.5 }).success
            ).toBe(false);
            expect(
                createEventSchema.safeParse({ ...validCreate, category: "gaming" }).success
            ).toBe(false);
            expect(
                createEventSchema.safeParse({
                    ...validCreate,
                    dateTime: "2020-01-01T10:00:00.000Z"
                }).success
            ).toBe(false);
        });
    });

    describe("updateEventSchema", () => {
        it("should allow partial updates and reject empty objects", () => {
            expect(updateEventSchema.safeParse({}).success).toBe(false);

            const result = updateEventSchema.safeParse({
                eventCode: "evt-new",
                ticketPrice: 0
            });
            expect(result.success).toBe(true);
            expect(result.data).toEqual({
                eventCode: "EVT-NEW",
                ticketPrice: 0
            });
        });
    });

    describe("searchEventSchema", () => {
        it("should coerce query string filters and apply pagination defaults", () => {
            const result = searchEventSchema.safeParse({
                name: "  rock  ",
                category: "concert",
                minPrice: "100",
                maxPrice: "1500",
                startDate: "2027-01-01",
                endDate: "2027-12-31",
                page: "2",
                limit: "25"
            });

            expect(result.success).toBe(true);
            expect(result.data.name).toBe("rock");
            expect(result.data.minPrice).toBe(100);
            expect(result.data.maxPrice).toBe(1500);
            expect(result.data.page).toBe(2);
            expect(result.data.limit).toBe(25);
        });

        it("should reject invalid date ranges, price ranges, and pagination bounds", () => {
            expect(
                searchEventSchema.safeParse({
                    startDate: "2027-12-31",
                    endDate: "2027-01-01"
                }).success
            ).toBe(false);

            expect(
                searchEventSchema.safeParse({
                    minPrice: "1000",
                    maxPrice: "200"
                }).success
            ).toBe(false);

            expect(searchEventSchema.safeParse({ page: "0" }).success).toBe(false);
            expect(searchEventSchema.safeParse({ limit: "101" }).success).toBe(false);
        });
    });

    describe("addSeatsSchema", () => {
        it("should accept positive whole-number seats", () => {
            const result = addSeatsSchema.safeParse({ seats: 50 });

            expect(result.success).toBe(true);
            expect(result.data).toEqual({ seats: 50 });
        });

        it("should reject missing, zero, negative, fractional, non-numeric, or extra fields", () => {
            expect(addSeatsSchema.safeParse({}).success).toBe(false);
            expect(addSeatsSchema.safeParse({ seats: 0 }).success).toBe(false);
            expect(addSeatsSchema.safeParse({ seats: -10 }).success).toBe(false);
            expect(addSeatsSchema.safeParse({ seats: 2.5 }).success).toBe(false);
            expect(addSeatsSchema.safeParse({ seats: "50" }).success).toBe(false);
            expect(addSeatsSchema.safeParse({ seats: 10, extra: true }).success).toBe(false);
        });
    });
});
