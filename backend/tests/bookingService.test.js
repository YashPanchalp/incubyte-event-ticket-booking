import mongoose from "mongoose";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Event from "../src/models/Event.js";
import Booking from "../src/models/Booking.js";
import {
    bookTickets,
    createBooking,
    getUserBookings,
    getBookingById,
    cancelBooking
} from "../src/services/bookingService.js";

const buildMockSession = () => ({
    withTransaction: vi.fn(async (callback) => callback()),
    endSession: vi.fn().mockResolvedValue(undefined)
});

describe("Booking Service", () => {
    const userId = "507f1f77bcf86cd799439011";
    const otherUserId = "507f1f77bcf86cd799439099";
    const eventId = "507f1f77bcf86cd799439012";
    const bookingId = "507f1f77bcf86cd799439013";

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    describe("bookTickets", () => {
        it("should reject invalid eventId with 400 without starting a session", async () => {
            const sessionSpy = vi.spyOn(mongoose, "startSession");

            await expect(bookTickets("bad-id", userId, 2)).rejects.toMatchObject({
                statusCode: 400,
                message: "Invalid event ID"
            });

            expect(sessionSpy).not.toHaveBeenCalled();
        });

        it("should reject non-positive or fractional tickets with 400", async () => {
            const sessionSpy = vi.spyOn(mongoose, "startSession");

            await expect(bookTickets(eventId, userId, 0)).rejects.toMatchObject({
                statusCode: 400
            });
            await expect(bookTickets(eventId, userId, 1.5)).rejects.toMatchObject({
                statusCode: 400
            });

            expect(sessionSpy).not.toHaveBeenCalled();
        });

        it("should atomically decrease seats, calculate totalPrice, and create Booking in a transaction", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);

            const updatedEvent = {
                _id: eventId,
                ticketPrice: 499.99,
                seatsAvailable: 8
            };
            const createdBooking = {
                _id: bookingId,
                user: userId,
                event: eventId,
                tickets: 2,
                totalPrice: 999.98,
                status: "confirmed"
            };

            const updateSpy = vi
                .spyOn(Event, "findOneAndUpdate")
                .mockResolvedValue(updatedEvent);
            const createSpy = vi
                .spyOn(Booking, "create")
                .mockResolvedValue([createdBooking]);

            const result = await bookTickets(eventId, userId, 2);

            expect(updateSpy).toHaveBeenCalledWith(
                {
                    _id: eventId,
                    dateTime: { $gt: expect.any(Date) },
                    seatsAvailable: { $gte: 2 }
                },
                { $inc: { seatsAvailable: -2 } },
                { returnDocument: "after", session: mockSession }
            );
            expect(createSpy).toHaveBeenCalledWith(
                [
                    {
                        user: userId,
                        event: eventId,
                        tickets: 2,
                        totalPrice: 999.98,
                        status: "confirmed"
                    }
                ],
                { session: mockSession }
            );
            expect(mockSession.endSession).toHaveBeenCalled();
            expect(result).toEqual(createdBooking);
        });

        it("should abort transaction and end session if Booking.create fails", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Event, "findOneAndUpdate").mockResolvedValue({
                _id: eventId,
                ticketPrice: 500,
                seatsAvailable: 5
            });
            vi.spyOn(Booking, "create").mockRejectedValue(new Error("Write failed"));

            await expect(bookTickets(eventId, userId, 2)).rejects.toThrow("Write failed");
            expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
            expect(mockSession.endSession).toHaveBeenCalledTimes(1);
        });
    });

    describe("createBooking", () => {
        it("should reject invalid eventId with 400 without starting a session", async () => {
            const sessionSpy = vi.spyOn(mongoose, "startSession");

            await expect(
                createBooking(userId, { eventId: "bad-id", tickets: 2 })
            ).rejects.toMatchObject({
                statusCode: 400,
                message: "Invalid event ID"
            });

            expect(sessionSpy).not.toHaveBeenCalled();
        });

        it("should decrement seats and create a booking with calculated totalPrice inside a transaction", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);

            const updatedEvent = {
                _id: eventId,
                ticketPrice: 499.99,
                seatsAvailable: 8
            };
            const createdBooking = {
                _id: bookingId,
                user: userId,
                event: eventId,
                tickets: 2,
                totalPrice: 999.98,
                status: "confirmed"
            };

            const updateSpy = vi
                .spyOn(Event, "findOneAndUpdate")
                .mockResolvedValue(updatedEvent);
            const createSpy = vi
                .spyOn(Booking, "create")
                .mockResolvedValue([createdBooking]);

            const result = await createBooking(userId, { eventId, tickets: 2 });

            expect(updateSpy).toHaveBeenCalledWith(
                {
                    _id: eventId,
                    dateTime: { $gt: expect.any(Date) },
                    seatsAvailable: { $gte: 2 }
                },
                { $inc: { seatsAvailable: -2 } },
                { returnDocument: "after", session: mockSession }
            );
            expect(createSpy).toHaveBeenCalledWith(
                [
                    {
                        user: userId,
                        event: eventId,
                        tickets: 2,
                        totalPrice: 999.98,
                        status: "confirmed"
                    }
                ],
                { session: mockSession }
            );
            expect(mockSession.endSession).toHaveBeenCalled();
            expect(result).toEqual(createdBooking);
        });

        it("should throw 404 when event does not exist", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Event, "findOneAndUpdate").mockResolvedValue(null);
            vi.spyOn(Event, "findById").mockReturnValue({
                session: vi.fn().mockReturnValue({
                    lean: vi.fn().mockResolvedValue(null)
                })
            });

            await expect(
                createBooking(userId, { eventId, tickets: 2 })
            ).rejects.toMatchObject({
                statusCode: 404,
                message: "Event not found"
            });
            expect(mockSession.endSession).toHaveBeenCalled();
        });

        it("should throw 400 when attempting to book a past event", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Event, "findOneAndUpdate").mockResolvedValue(null);
            vi.spyOn(Event, "findById").mockReturnValue({
                session: vi.fn().mockReturnValue({
                    lean: vi.fn().mockResolvedValue({
                        _id: eventId,
                        dateTime: new Date(Date.now() - 60_000),
                        seatsAvailable: 10
                    })
                })
            });

            await expect(
                createBooking(userId, { eventId, tickets: 2 })
            ).rejects.toMatchObject({
                statusCode: 400,
                message: "Cannot book tickets for a past event"
            });
        });

        it("should throw 409 when seatsAvailable is insufficient", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Event, "findOneAndUpdate").mockResolvedValue(null);
            vi.spyOn(Event, "findById").mockReturnValue({
                session: vi.fn().mockReturnValue({
                    lean: vi.fn().mockResolvedValue({
                        _id: eventId,
                        dateTime: new Date(Date.now() + 86_400_000),
                        seatsAvailable: 1
                    })
                })
            });

            await expect(
                createBooking(userId, { eventId, tickets: 2 })
            ).rejects.toMatchObject({
                statusCode: 409,
                message: "Insufficient seats available"
            });
        });
    });

    describe("getUserBookings", () => {
        it("should return confirmed and cancelled bookings newest first and ignore client userId", async () => {
            const bookings = [
                { _id: bookingId, tickets: 2, status: "cancelled" },
                { _id: "507f1f77bcf86cd799439014", tickets: 1, status: "confirmed" }
            ];
            const leanMock = vi.fn().mockResolvedValue(bookings);
            const limitMock = vi.fn().mockReturnValue({ lean: leanMock });
            const skipMock = vi.fn().mockReturnValue({ limit: limitMock });
            const sortMock = vi.fn().mockReturnValue({ skip: skipMock });
            const populateMock = vi.fn().mockReturnValue({ sort: sortMock });
            const findSpy = vi.spyOn(Booking, "find").mockReturnValue({ populate: populateMock });
            vi.spyOn(Booking, "countDocuments").mockResolvedValue(2);

            const result = await getUserBookings(userId, {
                page: 1,
                limit: 10,
                userId: otherUserId,
                user: otherUserId
            });

            expect(findSpy).toHaveBeenCalledWith({ user: userId });
            expect(populateMock).toHaveBeenCalledWith(
                "event",
                "eventCode name venue category dateTime ticketPrice"
            );
            expect(sortMock).toHaveBeenCalledWith({ bookedAt: -1, createdAt: -1 });
            expect(result).toEqual({
                bookings,
                pagination: { total: 2, page: 1, limit: 10, totalPages: 1 }
            });
        });
    });

    describe("getBookingById", () => {
        it("should forbid non-owner regular users from viewing another user's booking", async () => {
            vi.spyOn(Booking, "findById").mockReturnValue({
                populate: vi.fn().mockReturnValue({
                    lean: vi.fn().mockResolvedValue({
                        _id: bookingId,
                        user: otherUserId
                    })
                })
            });

            await expect(
                getBookingById(bookingId, { _id: userId, role: "USER" })
            ).rejects.toMatchObject({
                statusCode: 403
            });
        });
    });

    describe("cancelBooking", () => {
        it("should reject invalid bookingId with 400 and missing booking with 404", async () => {
            const sessionSpy = vi.spyOn(mongoose, "startSession");

            await expect(
                cancelBooking("bad-id", userId)
            ).rejects.toMatchObject({ statusCode: 400 });
            expect(sessionSpy).not.toHaveBeenCalled();

            const mockSession = buildMockSession();
            sessionSpy.mockResolvedValue(mockSession);
            vi.spyOn(Booking, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue(null)
            });

            await expect(
                cancelBooking(bookingId, userId)
            ).rejects.toMatchObject({ statusCode: 404, message: "Booking not found" });
        });

        it("should reject cancellation of another user's booking with 403", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Booking, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue({
                    _id: bookingId,
                    user: otherUserId,
                    status: "confirmed"
                })
            });

            await expect(
                cancelBooking(bookingId, { _id: userId, role: "ADMIN" })
            ).rejects.toMatchObject({
                statusCode: 403
            });
        });

        it("should reject cancelling an already cancelled booking with 409", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Booking, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue({
                    _id: bookingId,
                    user: userId,
                    status: "cancelled"
                })
            });

            await expect(
                cancelBooking(bookingId, { _id: userId, role: "USER" })
            ).rejects.toMatchObject({
                statusCode: 409,
                message: "Booking is already cancelled"
            });
        });

        it("should reject cancelling a booking for a past event with 400", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Booking, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue({
                    _id: bookingId,
                    user: userId,
                    event: eventId,
                    tickets: 2,
                    status: "confirmed"
                })
            });
            vi.spyOn(Event, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue({
                    _id: eventId,
                    dateTime: new Date(Date.now() - 60_000)
                })
            });

            await expect(
                cancelBooking(bookingId, { _id: userId, role: "USER" })
            ).rejects.toMatchObject({
                statusCode: 400,
                message: "Cannot cancel booking for a past event"
            });
        });

        it("should cancel confirmed booking and restore event seats inside transaction", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Booking, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue({
                    _id: bookingId,
                    user: userId,
                    event: eventId,
                    tickets: 3,
                    status: "confirmed"
                })
            });
            vi.spyOn(Event, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue({
                    _id: eventId,
                    dateTime: new Date(Date.now() + 86_400_000)
                })
            });
            const cancelledDoc = {
                _id: bookingId,
                status: "cancelled",
                cancelledAt: new Date()
            };
            const bookingUpdateSpy = vi
                .spyOn(Booking, "findOneAndUpdate")
                .mockResolvedValue(cancelledDoc);
            const eventUpdateSpy = vi
                .spyOn(Event, "findByIdAndUpdate")
                .mockResolvedValue({ _id: eventId, seatsAvailable: 13 });

            const result = await cancelBooking(bookingId, { _id: userId, role: "USER" });

            expect(bookingUpdateSpy).toHaveBeenCalledWith(
                { _id: bookingId, user: userId, status: "confirmed" },
                { status: "cancelled", cancelledAt: expect.any(Date) },
                { returnDocument: "after", session: mockSession }
            );
            expect(eventUpdateSpy).toHaveBeenCalledWith(
                eventId,
                { $inc: { seatsAvailable: 3 } },
                { session: mockSession }
            );
            expect(result).toEqual(cancelledDoc);
        });

        it("should not restore seats if atomic status update matches no confirmed booking", async () => {
            const mockSession = buildMockSession();
            vi.spyOn(mongoose, "startSession").mockResolvedValue(mockSession);
            vi.spyOn(Booking, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue({
                    _id: bookingId,
                    user: userId,
                    event: eventId,
                    tickets: 3,
                    status: "confirmed"
                })
            });
            vi.spyOn(Event, "findById").mockReturnValue({
                session: vi.fn().mockResolvedValue({
                    _id: eventId,
                    dateTime: new Date(Date.now() + 86_400_000)
                })
            });
            vi.spyOn(Booking, "findOneAndUpdate").mockResolvedValue(null);
            const eventUpdateSpy = vi.spyOn(Event, "findByIdAndUpdate");

            await expect(
                cancelBooking(bookingId, userId)
            ).rejects.toMatchObject({
                statusCode: 409,
                message: "Booking is already cancelled"
            });

            expect(eventUpdateSpy).not.toHaveBeenCalled();
            expect(mockSession.endSession).toHaveBeenCalledTimes(1);
        });
    });
});
