import { describe, it, expect } from "vitest";
import Event from "../src/models/Event.js";

describe("Event Model", () => {
    const validEvent = {
        eventCode: "EVT001",
        name: "Tech Conference",
        venue: "Ahmedabad",
        category: "conference",
        dateTime: new Date("2027-06-15T10:00:00Z"),
        ticketPrice: 500,
        seatsAvailable: 100
    };

    it("should create a valid event", async () => {
        const event = new Event(validEvent);

        await expect(event.validate()).resolves.toBeUndefined();
    });

    it.each(["concert", "conference", "sports", "theatre"])(
        "should accept valid category %s",
        async (category) => {
            const event = new Event({ ...validEvent, category });

            await expect(event.validate()).resolves.toBeUndefined();
        }
    );

    it("should allow a free event with ticketPrice 0", async () => {
        const event = new Event({ ...validEvent, ticketPrice: 0 });

        await expect(event.validate()).resolves.toBeUndefined();
    });

    it.each([
        "eventCode",
        "name",
        "venue",
        "category",
        "dateTime",
        "ticketPrice",
        "seatsAvailable"
    ])("should reject missing required field %s", async (field) => {
        const event = new Event({
            ...validEvent,
            [field]: undefined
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

    it("should reject fractional available seats", async () => {
        const event = new Event({
            ...validEvent,
            seatsAvailable: 10.5
        });

        await expect(event.validate()).rejects.toThrow();
    });

    it("should normalize event code by trimming and uppercasing", () => {
        const event = new Event({
            ...validEvent,
            eventCode: "  evt001  "
        });

        expect(event.eventCode).toBe("EVT001");
    });
});
