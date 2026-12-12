import { describe, it, expect } from "vitest";
import Event from "../src/models/Event.js";

describe("Event Model", () => {
    const validEvent = {
        eventCode: "EVT001",
        name: "Tech Conference",
        venue: "Ahmedabad",
        category: "conference",
        dateTime: new Date("2027-06-15T10:00:00"),
        ticketPrice: 500,
        seatsAvailable: 100
    };

    it("should create a valid event", async () => {
        const event = new Event(validEvent);

        await expect(event.validate()).resolves.toBeUndefined();
    });

    it("should reject a missing event code", async () => {
        const event = new Event({
            ...validEvent,
            eventCode: undefined
        });

        await expect(event.validate()).rejects.toThrow();
    });

    it("should reject an invalid category", async () => {
        const event = new Event({
            ...validEvent,
            category: "gaming"
        });

        await expect(event.validate()).rejects.toThrow();
    });

    it("should reject a negative ticket price", async () => {
        const event = new Event({
            ...validEvent,
            ticketPrice: -100
        });

        await expect(event.validate()).rejects.toThrow();
    });

    it("should reject negative available seats", async () => {
        const event = new Event({
            ...validEvent,
            seatsAvailable: -10
        });

        await expect(event.validate()).rejects.toThrow();
    });

    it("should normalize event code to uppercase", () => {
        const event = new Event({
            ...validEvent,
            eventCode: "evt001"
        });

        expect(event.eventCode).toBe("EVT001");
    });
});