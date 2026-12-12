import { z } from "zod";

const EVENT_CATEGORIES = ["concert", "conference", "sports", "theatre"];

const emptyStringToUndefined = (value) =>
    value === "" || value === null ? undefined : value;

const nonBlankDate = z.preprocess(
    emptyStringToUndefined,
    z.coerce.date()
);

const optionalQueryNumber = (schema) =>
    z.preprocess(emptyStringToUndefined, schema.optional());

const eventFields = {
    eventCode: z.string().trim().min(3).max(64).toUpperCase(),

    name: z.string().trim().min(2).max(150),

    venue: z.string().trim().min(2).max(150),

    category: z.enum(EVENT_CATEGORIES),

    dateTime: nonBlankDate,

    ticketPrice: z.number().finite().min(0),

    seatsAvailable: z.number().int().min(0)
};

export const createEventSchema = z.object({
    ...eventFields,
    dateTime: nonBlankDate.refine(
        (date) => date > new Date(),
        "Event date and time must be in the future"
    )
});

export const updateEventSchema = z
    .object({
        eventCode: eventFields.eventCode.optional(),
        name: eventFields.name.optional(),
        venue: eventFields.venue.optional(),
        category: eventFields.category.optional(),
        dateTime: eventFields.dateTime.optional(),
        ticketPrice: eventFields.ticketPrice.optional(),
        seatsAvailable: eventFields.seatsAvailable.optional()
    })
    .refine(
        (data) => Object.keys(data).length > 0,
        { message: "At least one field must be provided" }
    );

export const searchEventSchema = z
    .object({
        name: z.string().trim().min(1).optional(),
        venue: z.string().trim().min(1).optional(),
        category: z.enum(EVENT_CATEGORIES).optional(),

        startDate: z.preprocess(emptyStringToUndefined, z.coerce.date().optional()),
        endDate: z.preprocess(emptyStringToUndefined, z.coerce.date().optional()),

        minPrice: optionalQueryNumber(z.coerce.number().finite().min(0)),
        maxPrice: optionalQueryNumber(z.coerce.number().finite().min(0)),

        page: z.preprocess(
            emptyStringToUndefined,
            z.coerce.number().int().min(1).default(1)
        ),
        limit: z.preprocess(
            emptyStringToUndefined,
            z.coerce.number().int().min(1).max(100).default(10)
        )
    })
    .refine(
        (data) => !data.startDate || !data.endDate || data.startDate <= data.endDate,
        {
            message: "Start date cannot be after end date",
            path: ["endDate"]
        }
    )
    .refine(
        (data) =>
            data.minPrice === undefined ||
            data.maxPrice === undefined ||
            data.minPrice <= data.maxPrice,
        {
            message: "Minimum price cannot exceed maximum price",
            path: ["maxPrice"]
        }
    );

export const eventIdParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid event ID")
});

export const addSeatsSchema = z
    .object({
        seats: z
            .number({
                required_error: "Seats count is required",
                invalid_type_error: "Seats must be a number"
            })
            .int("Seats must be a whole number")
            .min(1, "At least 1 seat must be added")
    })
    .strict();
