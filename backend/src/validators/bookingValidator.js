import { z } from "zod";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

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
