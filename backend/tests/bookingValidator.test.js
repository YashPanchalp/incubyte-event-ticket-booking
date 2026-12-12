import { describe, it, expect } from "vitest";
import {
    createBookingSchema,
    bookingIdParamSchema,
    listBookingsQuerySchema
} from "../src/validators/bookingValidator.js";

describe("Booking Validators", () => {
    const validEventId = "507f1f77bcf86cd799439011";

    describe("createBookingSchema", () => {
        it("should validate a valid booking payload", () => {
            const result = createBookingSchema.safeParse({
                eventId: validEventId,
                tickets: 3
            });

            expect(result.success).toBe(true);
            expect(result.data).toEqual({
                eventId: validEventId,
                tickets: 3
            });
        });

        it("should reject invalid eventId, non-integer, zero, or negative tickets", () => {
            expect(
                createBookingSchema.safeParse({ eventId: "bad-id", tickets: 2 }).success
            ).toBe(false);
            expect(
                createBookingSchema.safeParse({ eventId: validEventId, tickets: 0 }).success
            ).toBe(false);
            expect(
                createBookingSchema.safeParse({ eventId: validEventId, tickets: -1 }).success
            ).toBe(false);
            expect(
                createBookingSchema.safeParse({ eventId: validEventId, tickets: 1.5 }).success
            ).toBe(false);
            expect(
                createBookingSchema.safeParse({ eventId: validEventId, tickets: "2" }).success
            ).toBe(false);
        });
    });

    describe("bookingIdParamSchema", () => {
        it("should validate 24-char hex booking IDs", () => {
            expect(bookingIdParamSchema.safeParse({ id: validEventId }).success).toBe(true);
            expect(bookingIdParamSchema.safeParse({ id: "invalid" }).success).toBe(false);
        });
    });

    describe("listBookingsQuerySchema", () => {
        it("should apply pagination defaults and validate optional status filter", () => {
            const defaults = listBookingsQuerySchema.safeParse({});
            expect(defaults.success).toBe(true);
            expect(defaults.data).toEqual({ page: 1, limit: 10 });

            const filtered = listBookingsQuerySchema.safeParse({
                page: "2",
                limit: "5",
                status: "confirmed"
            });
            expect(filtered.success).toBe(true);
            expect(filtered.data).toEqual({
                page: 2,
                limit: 5,
                status: "confirmed"
            });

            expect(
                listBookingsQuerySchema.safeParse({ status: "pending" }).success
            ).toBe(false);
            expect(listBookingsQuerySchema.safeParse({ page: "0" }).success).toBe(false);
        });
    });
});
