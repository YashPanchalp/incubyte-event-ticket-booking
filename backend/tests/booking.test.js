import { describe, it, expect } from "vitest";
import Booking from "../src/models/Booking.js";

describe("Booking Model", () => {
    const validBooking = {
        user: "507f1f77bcf86cd799439011",
        event: "507f1f77bcf86cd799439012",
        tickets: 2,
        totalPrice: 1000
    };

    it("should create a valid booking with default status and timestamp", async () => {
        const booking = new Booking(validBooking);

        await expect(booking.validate()).resolves.toBeUndefined();

        expect(booking.status).toBe("confirmed");
        expect(booking.bookedAt).toBeInstanceOf(Date);
        expect(booking.cancelledAt).toBeNull();
    });

    it("should accept cancelled status and zero totalPrice for free events", async () => {
        const booking = new Booking({
            ...validBooking,
            totalPrice: 0,
            status: "cancelled"
        });

        await expect(booking.validate()).resolves.toBeUndefined();
        expect(booking.status).toBe("cancelled");
    });

    it.each(["user", "event", "tickets", "totalPrice"])(
        "should reject missing required field %s",
        async (field) => {
            const booking = new Booking({
                ...validBooking,
                [field]: undefined
            });

            await expect(booking.validate()).rejects.toThrow();
        }
    );

    it("should reject zero tickets", async () => {
        const booking = new Booking({
            ...validBooking,
            tickets: 0
        });

        await expect(booking.validate()).rejects.toThrow();
    });

    it("should reject negative tickets", async () => {
        const booking = new Booking({
            ...validBooking,
            tickets: -2
        });

        await expect(booking.validate()).rejects.toThrow();
    });

    it("should reject fractional tickets", async () => {
        const booking = new Booking({
            ...validBooking,
            tickets: 1.5
        });

        await expect(booking.validate()).rejects.toThrow();
    });

    it("should reject negative total price", async () => {
        const booking = new Booking({
            ...validBooking,
            totalPrice: -100
        });

        await expect(booking.validate()).rejects.toThrow();
    });

    it("should reject an invalid booking status", async () => {
        const booking = new Booking({
            ...validBooking,
            status: "pending"
        });

        await expect(booking.validate()).rejects.toThrow();
    });
});
