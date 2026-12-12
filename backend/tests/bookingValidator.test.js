import { describe, it, expect } from "vitest";
import {
    createBookingSchema,
    bookingIdParamSchema,
    listBookingsQuerySchema
} from "../src/validators/bookingValidator.js";

describe("Booking Validators", () => {
    const validObjectId = "507f1f77bcf86cd799439011";

    describe("createBookingSchema", () => {
        it("should validate a valid ticket quantity", () => {
            const single = createBookingSchema.safeParse({ tickets: 1 });
            const multiple = createBookingSchema.safeParse({ tickets: 4 });

            expect(single.success).toBe(true);
            expect(single.data).toEqual({ tickets: 1 });
            expect(multiple.success).toBe(true);
            expect(multiple.data).toEqual({ tickets: 4 });
        });

        it("should reject missing tickets", () => {
            expect(createBookingSchema.safeParse({}).success).toBe(false);
            expect(createBookingSchema.safeParse({ tickets: undefined }).success).toBe(false);
        });

        it.each([0, -1, -5, 1.5, 2.25, "2", null, true])(
            "should reject invalid ticket quantity %s",
            (invalidTickets) => {
                const result = createBookingSchema.safeParse({ tickets: invalidTickets });
                expect(result.success).toBe(false);
            }
        );

        it.each([
            { tickets: 2, userId: validObjectId },
            { tickets: 2, user: validObjectId },
            { tickets: 2, status: "cancelled" },
            { tickets: 2, totalPrice: 0 },
            { tickets: 2, bookedAt: "2027-01-01T00:00:00Z" },
            { tickets: 2, cancelledAt: "2027-01-01T00:00:00Z" },
            { tickets: 2, extraField: "unexpected" }
        ])(
            "should reject unexpected client-controlled payload %o",
            (payload) => {
                const result = createBookingSchema.safeParse(payload);
                expect(result.success).toBe(false);
            }
        );
    });

    describe("bookingIdParamSchema", () => {
        it("should validate 24-char hex booking IDs", () => {
            expect(bookingIdParamSchema.safeParse({ id: validObjectId }).success).toBe(true);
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
