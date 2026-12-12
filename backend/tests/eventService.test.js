import mongoose from "mongoose";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Event from "../src/models/Event.js";
import Booking from "../src/models/Booking.js";
import {
    createEvent,
    getUpcomingEvents,
    searchEvents,
    updateEvent,
    deleteEvent,
    addEventSeats
} from "../src/services/eventService.js";

describe("Event Service", () => {
    const validEventId = "507f1f77bcf86cd799439011";

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe("createEvent", () => {
        it("should create and return a new event", async () => {
            const payload = {
                eventCode: "EVT001",
                name: "Tech Summit",
                venue: "Ahmedabad",
                category: "conference",
                dateTime: new Date("2027-06-15T10:00:00Z"),
                ticketPrice: 500,
                seatsAvailable: 100
            };
            const created = { _id: validEventId, ...payload };
            const createSpy = vi.spyOn(Event, "create").mockResolvedValue(created);

            const result = await createEvent(payload);

            expect(createSpy).toHaveBeenCalledWith(payload);
            expect(result).toEqual(created);
        });

        it("should throw 409 when eventCode already exists", async () => {
            vi.spyOn(Event, "create").mockRejectedValue({ code: 11000 });

            await expect(createEvent({ eventCode: "EVT001" })).rejects.toMatchObject({
                statusCode: 409,
                message: "Event code already exists"
            });
        });
    });

    describe("getUpcomingEvents", () => {
        it("should query only upcoming events with numeric pagination", async () => {
            const events = [{ _id: validEventId, eventCode: "EVT001" }];
            const leanMock = vi.fn().mockResolvedValue(events);
            const limitMock = vi.fn().mockReturnValue({ lean: leanMock });
            const skipMock = vi.fn().mockReturnValue({ limit: limitMock });
            const sortMock = vi.fn().mockReturnValue({ skip: skipMock });
            const findSpy = vi.spyOn(Event, "find").mockReturnValue({ sort: sortMock });
            const countSpy = vi.spyOn(Event, "countDocuments").mockResolvedValue(5);

            const result = await getUpcomingEvents({ page: "2", limit: "2" });

            const filterArg = findSpy.mock.calls[0][0];
            expect(filterArg.dateTime.$gt).toBeInstanceOf(Date);
            expect(sortMock).toHaveBeenCalledWith({ dateTime: 1 });
            expect(skipMock).toHaveBeenCalledWith(2);
            expect(limitMock).toHaveBeenCalledWith(2);
            expect(leanMock).toHaveBeenCalled();
            expect(countSpy).toHaveBeenCalledWith(filterArg);
            expect(result).toEqual({
                events,
                pagination: {
                    total: 5,
                    page: 2,
                    limit: 2,
                    totalPages: 3
                }
            });
        });
    });

    describe("searchEvents", () => {
        it("should apply combined filters and pagination", async () => {
            const events = [{ _id: validEventId, name: "Rock Night" }];
            const leanMock = vi.fn().mockResolvedValue(events);
            const limitMock = vi.fn().mockReturnValue({ lean: leanMock });
            const skipMock = vi.fn().mockReturnValue({ limit: limitMock });
            const sortMock = vi.fn().mockReturnValue({ skip: skipMock });
            const findSpy = vi.spyOn(Event, "find").mockReturnValue({ sort: sortMock });
            vi.spyOn(Event, "countDocuments").mockResolvedValue(1);

            const startDate = new Date("2027-01-01T00:00:00Z");
            const endDate = new Date("2027-12-31T00:00:00Z");

            const result = await searchEvents({
                name: "Rock (Live)",
                venue: "Mumbai",
                category: "concert",
                startDate,
                endDate,
                minPrice: 200,
                maxPrice: 1000,
                page: "1",
                limit: "10"
            });

            const queryArg = findSpy.mock.calls[0][0];
            expect(queryArg.name).toEqual({ $regex: "Rock \\(Live\\)", $options: "i" });
            expect(queryArg.venue).toEqual({ $regex: "Mumbai", $options: "i" });
            expect(queryArg.category).toBe("concert");
            expect(queryArg.ticketPrice).toEqual({ $gte: 200, $lte: 1000 });
            expect(queryArg.dateTime.$gte).toEqual(startDate);
            expect(queryArg.dateTime.$lte).toBeInstanceOf(Date);
            expect(result.pagination).toEqual({
                total: 1,
                page: 1,
                limit: 10,
                totalPages: 1
            });
        });
    });

    describe("updateEvent", () => {
        it("should reject invalid event IDs with 400 without querying the database", async () => {
            const updateSpy = vi.spyOn(Event, "findByIdAndUpdate");

            await expect(
                updateEvent("not-an-id", { name: "New Name" })
            ).rejects.toMatchObject({
                statusCode: 400,
                message: "Invalid event ID"
            });

            expect(updateSpy).not.toHaveBeenCalled();
        });

        it("should update an event using returnDocument after and runValidators true", async () => {
            const updated = { _id: validEventId, name: "Updated Name" };
            const updateSpy = vi
                .spyOn(Event, "findByIdAndUpdate")
                .mockResolvedValue(updated);

            const result = await updateEvent(validEventId, { name: "Updated Name" });

            expect(updateSpy).toHaveBeenCalledWith(
                validEventId,
                { name: "Updated Name" },
                {
                    returnDocument: "after",
                    runValidators: true
                }
            );
            expect(result).toEqual(updated);
        });

        it("should throw 404 when event does not exist", async () => {
            vi.spyOn(Event, "findByIdAndUpdate").mockResolvedValue(null);

            await expect(
                updateEvent(validEventId, { name: "Missing" })
            ).rejects.toMatchObject({
                statusCode: 404,
                message: "Event not found"
            });
        });

        it("should throw 409 when updating to a duplicate eventCode", async () => {
            vi.spyOn(Event, "findByIdAndUpdate").mockRejectedValue({ code: 11000 });

            await expect(
                updateEvent(validEventId, { eventCode: "EVT002" })
            ).rejects.toMatchObject({
                statusCode: 409,
                message: "Event code already exists"
            });
        });

        it("should map Mongoose ValidationError to 400", async () => {
            const validationErr = new Error("Validation failed");
            validationErr.name = "ValidationError";
            vi.spyOn(Event, "findByIdAndUpdate").mockRejectedValue(validationErr);

            await expect(
                updateEvent(validEventId, { ticketPrice: -5 })
            ).rejects.toMatchObject({
                statusCode: 400
            });
        });
    });

    describe("deleteEvent", () => {
        it("should reject invalid event IDs with 400 without querying the database", async () => {
            const existsSpy = vi.spyOn(Booking, "exists");
            const deleteSpy = vi.spyOn(Event, "findByIdAndDelete");

            await expect(deleteEvent("invalid-id")).rejects.toMatchObject({
                statusCode: 400,
                message: "Invalid event ID"
            });

            expect(existsSpy).not.toHaveBeenCalled();
            expect(deleteSpy).not.toHaveBeenCalled();
        });

        it("should reject deletion with 409 when confirmed bookings exist without extra event query", async () => {
            const mockSession = {
                withTransaction: vi.fn(async (cb) => cb()),
                endSession: vi.fn().mockResolvedValue(undefined)
            };
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Booking, "exists").mockReturnValue({
                session: vi.fn().mockResolvedValue({ _id: "booking-1" })
            });
            const findDeleteSpy = vi.spyOn(Event, "findByIdAndDelete");

            await expect(deleteEvent(validEventId)).rejects.toMatchObject({
                statusCode: 409,
                message: "Cannot delete an event with confirmed bookings"
            });

            expect(findDeleteSpy).not.toHaveBeenCalled();
            expect(mockSession.endSession).toHaveBeenCalledTimes(1);
        });

        it("should throw 404 when event does not exist", async () => {
            const mockSession = {
                withTransaction: vi.fn(async (cb) => cb()),
                endSession: vi.fn().mockResolvedValue(undefined)
            };
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Booking, "exists").mockReturnValue({
                session: vi.fn().mockResolvedValue(null)
            });
            vi.spyOn(Event, "findByIdAndDelete").mockResolvedValue(null);

            await expect(deleteEvent(validEventId)).rejects.toMatchObject({
                statusCode: 404,
                message: "Event not found"
            });
        });

        it("should delete the event when no confirmed bookings exist", async () => {
            const deleted = { _id: validEventId, eventCode: "EVT001" };
            const mockSession = {
                withTransaction: vi.fn(async (cb) => cb()),
                endSession: vi.fn().mockResolvedValue(undefined)
            };
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Booking, "exists").mockReturnValue({
                session: vi.fn().mockResolvedValue(null)
            });
            const findDeleteSpy = vi
                .spyOn(Event, "findByIdAndDelete")
                .mockResolvedValue(deleted);

            const result = await deleteEvent(validEventId);

            expect(findDeleteSpy).toHaveBeenCalledWith(validEventId, { session: mockSession });
            expect(result).toEqual(deleted);
        });
    });

    describe("addEventSeats", () => {
        it("should reject invalid event IDs and non-positive/fractional seats with 400", async () => {
            const updateSpy = vi.spyOn(Event, "findOneAndUpdate");

            await expect(addEventSeats("invalid-id", 10)).rejects.toMatchObject({
                statusCode: 400,
                message: "Invalid event ID"
            });
            await expect(addEventSeats(validEventId, 0)).rejects.toMatchObject({
                statusCode: 400
            });
            await expect(addEventSeats(validEventId, 1.5)).rejects.toMatchObject({
                statusCode: 400
            });

            expect(updateSpy).not.toHaveBeenCalled();
        });

        it("should atomically increment seatsAvailable on upcoming events using $inc", async () => {
            const updated = { _id: validEventId, seatsAvailable: 150 };
            const updateSpy = vi
                .spyOn(Event, "findOneAndUpdate")
                .mockResolvedValue(updated);

            const result = await addEventSeats(validEventId, 50);

            expect(updateSpy).toHaveBeenCalledWith(
                {
                    _id: validEventId,
                    dateTime: { $gt: expect.any(Date) }
                },
                { $inc: { seatsAvailable: 50 } },
                { returnDocument: "after", runValidators: true }
            );
            expect(result).toEqual(updated);
        });

        it("should throw 404 when event does not exist and 400 when event is in the past", async () => {
            vi.spyOn(Event, "findOneAndUpdate").mockResolvedValue(null);

            vi.spyOn(Event, "findById").mockReturnValueOnce({
                lean: vi.fn().mockResolvedValue(null)
            });
            await expect(addEventSeats(validEventId, 20)).rejects.toMatchObject({
                statusCode: 404,
                message: "Event not found"
            });

            vi.spyOn(Event, "findById").mockReturnValueOnce({
                lean: vi.fn().mockResolvedValue({
                    _id: validEventId,
                    dateTime: new Date(Date.now() - 60_000)
                })
            });
            await expect(addEventSeats(validEventId, 20)).rejects.toMatchObject({
                statusCode: 400,
                message: "Cannot add seats to a past event"
            });
        });
    });
});
