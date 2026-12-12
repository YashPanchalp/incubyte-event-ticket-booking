import { describe, it, expect } from "vitest";
import calculateBookingPrice from "../src/utils/calculateBookingPrice.js";

describe("calculateBookingPrice utility", () => {
    const categories = [
        { name: "student", label: "Student Pass", price: 799, seatsAvailable: 50 },
        { name: "vip", label: "VIP Seating", price: 3499, seatsAvailable: 10 },
        { name: "free", label: "Free Pass", price: 0, seatsAvailable: 20 }
    ];

    it("should calculate subtotal, convenience fee, tax, and total for paid tickets", () => {
        const result = calculateBookingPrice({
            selections: [
                { categoryName: "student", quantity: 2 },
                { categoryName: "vip", quantity: 1 }
            ],
            categories,
            maxTicketsPerBooking: 10
        });

        expect(result.totalTickets).toBe(3);
        expect(result.subtotal).toBe(5097);
        expect(result.convenienceFee).toBe(254.85);
        expect(result.taxAmount).toBe(45.87);
        expect(result.total).toBe(5397.72);
        expect(result.normalizedSelections).toHaveLength(2);
    });

    it("should charge zero fees for free events", () => {
        const result = calculateBookingPrice({
            selections: [{ categoryName: "free", quantity: 2 }],
            categories,
            maxTicketsPerBooking: 10
        });

        expect(result.totalTickets).toBe(2);
        expect(result.subtotal).toBe(0);
        expect(result.convenienceFee).toBe(0);
        expect(result.taxAmount).toBe(0);
        expect(result.total).toBe(0);
    });

    it("should reject unknown ticket categories", () => {
        expect(() =>
            calculateBookingPrice({
                selections: [{ categoryName: "unknown-tier", quantity: 1 }],
                categories,
                maxTicketsPerBooking: 10
            })
        ).toThrow(/invalid ticket category/i);
    });

    it("should reject exceeding maxTicketsPerBooking limit", () => {
        expect(() =>
            calculateBookingPrice({
                selections: [{ categoryName: "student", quantity: 11 }],
                categories,
                maxTicketsPerBooking: 10
            })
        ).toThrow(/maximum 10 tickets/i);
    });

    it("should reject fractional or non-positive quantities", () => {
        expect(() =>
            calculateBookingPrice({
                selections: [{ categoryName: "student", quantity: 0 }],
                categories,
                maxTicketsPerBooking: 10
            })
        ).toThrow();

        expect(() =>
            calculateBookingPrice({
                selections: [{ categoryName: "student", quantity: 1.5 }],
                categories,
                maxTicketsPerBooking: 10
            })
        ).toThrow();
    });
});
