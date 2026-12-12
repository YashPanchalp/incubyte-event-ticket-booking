import { z } from "zod";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const emptyStringToUndefined = (value) =>
    value === "" || value === null ? undefined : value;

export const createBookingSchema = z.object({
    eventId: z.string().regex(OBJECT_ID_REGEX, "Invalid event ID"),
    tickets: z.number().int().min(1)
});

export const bookingIdParamSchema = z.object({
    id: z.string().regex(OBJECT_ID_REGEX, "Invalid booking ID")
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
