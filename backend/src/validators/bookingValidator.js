import { z } from "zod";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const SEAT_ID_REGEX = /^[A-Z]\d{1,2}$/;

const emptyStringToUndefined = (value) =>
    value === "" || value === null ? undefined : value;

export const createBookingSchema = z
    .object({
        tickets: z
            .number({
                required_error: "Tickets quantity is required",
                invalid_type_error: "Tickets must be a number"
            })
            .int("Tickets must be a whole number")
            .min(1, "At least 1 ticket is required")
    })
    .strict();

export const bookingIdParamSchema = z.object({
    id: z.string().regex(OBJECT_ID_REGEX, "Invalid booking ID")
});

export const eventAvailabilityParamSchema = z.object({
    eventId: z.string().regex(OBJECT_ID_REGEX, "Invalid event ID")
});

export const listBookingsQuerySchema = z.object({
    status: z.preprocess(
        emptyStringToUndefined,
        z.enum(["confirmed", "cancelled"]).optional()
    ),
    page: z.preprocess(
        emptyStringToUndefined,
        z.coerce.number().int().min(1).default(1)
    ),
    limit: z.preprocess(
        emptyStringToUndefined,
        z.coerce.number().int().min(1).max(100).default(10)
    )
});

const categorySelectionItemSchema = z
    .object({
        categoryName: z.string().trim().min(1).max(60),
        quantity: z.number().int().min(1).max(20)
    })
    .strict();

const step7BookingPayloadSchema = z
    .object({
        eventId: z.string().regex(OBJECT_ID_REGEX, "Invalid event ID"),
        showDate: z.string().trim().min(4).max(40),
        showTime: z.string().trim().min(3).max(40),
        selections: z.array(categorySelectionItemSchema).min(1),
        selectedSeats: z
            .array(
                z
                    .string()
                    .trim()
                    .toUpperCase()
                    .regex(SEAT_ID_REGEX, "Invalid seat identifier")
            )
            .optional()
            .default([])
    })
    .strict();

export const validateBookingSchema = step7BookingPayloadSchema;
export const createStep7BookingSchema = step7BookingPayloadSchema;
