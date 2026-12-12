import { z } from "zod";

const eventFields = {
    eventCode: z.string().trim().min(3).max(30).toUpperCase(),

    name: z.string().trim().min(3).max(150),

    venue: z.string().trim().min(2).max(150),

    category: z.enum([
        "concert",
        "conference",
        "sports",
        "theatre"
    ]),

    dateTime: z.coerce.date(),

    ticketPrice: z.coerce.number().finite().min(0),

    seatsAvailable: z.coerce.number()
        .int()
        .min(0)
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z.object({
    eventCode: eventFields.eventCode.optional(),
    name: eventFields.name.optional(),
    venue: eventFields.venue.optional(),
    category: eventFields.category.optional(),
    dateTime: eventFields.dateTime.optional(),
    ticketPrice: eventFields.ticketPrice.optional(),
    seatsAvailable: eventFields.seatsAvailable.optional()
}).refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided" }
);

export const searchEventSchema = z.object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),

    category: z.enum([
        "concert",
        "conference",
        "sports",
        "theatre"
    ]).optional(),

    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),

    minPrice: z.coerce.number().finite().min(0).optional(),
    maxPrice: z.coerce.number().finite().min(0).optional(),

    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10)
}).refine(
    (data) =>
        !data.startDate ||
        !data.endDate ||
        data.startDate <= data.endDate,
    {
        message: "Start date cannot be after end date"
    }
).refine(
    (data) =>
        data.minPrice === undefined ||
        data.maxPrice === undefined ||
        data.minPrice <= data.maxPrice,
    {
        message: "Minimum price cannot exceed maximum price"
    }
);