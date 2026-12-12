import { z } from "zod";

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const VALID_CATEGORIES = ["concert", "conference", "sports", "theatre"];
const VALID_BOOKING_TYPES = ["general", "seated"];
const VALID_EVENT_STATUSES = ["draft", "published", "archived"];
const RASTER_DATA_IMAGE_REGEX =
    /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;

const isSafeMediaSource = (val) => {
    if (!val) return true;
    if (val.startsWith("/assets/")) {
        return !val.includes("..") && !/\s/.test(val);
    }
    if (RASTER_DATA_IMAGE_REGEX.test(val)) {
        return true;
    }
    try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
        return false;
    }
};

const safeMediaSourceSchema = z
    .string()
    .trim()
    .max(2_000_000)
    .refine(
        isSafeMediaSource,
        "Media URL must be an http(s) URL, /assets/ path, or PNG/JPEG/WEBP data image"
    );

const ticketCategoryInputSchema = z.object({
    name: z.string().trim().min(1).max(60),
    label: z.string().trim().min(1).max(80),
    price: z.number().min(0),
    seatsAvailable: z.number().int().min(0),
    description: z.string().trim().max(300).optional()
});

const showScheduleInputSchema = z.object({
    showDate: z.string().trim().min(4).max(40),
    showTimes: z.array(z.string().trim().min(2).max(40)).min(1)
});

export const adminIdParamSchema = z.object({
    id: z.string().regex(OBJECT_ID_REGEX, "Invalid resource ID")
});

export const adminCreateEventSchema = z
    .object({
        eventCode: z.string().trim().min(2).max(40),
        name: z.string().trim().min(2).max(150),
        venue: z.string().trim().min(2).max(200),
        address: z.string().trim().max(300).optional(),
        city: z.string().trim().max(100).optional(),
        category: z.enum(VALID_CATEGORIES),
        bookingType: z.enum(VALID_BOOKING_TYPES).optional().default("general"),
        status: z.enum(VALID_EVENT_STATUSES).optional().default("published"),
        dateTime: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
            message: "Valid event dateTime is required"
        }),
        salesStartDate: z
            .string()
            .nullable()
            .optional()
            .refine(
                (val) => !val || !Number.isNaN(Date.parse(val)),
                "Invalid sales start date"
            ),
        salesEndDate: z
            .string()
            .nullable()
            .optional()
            .refine(
                (val) => !val || !Number.isNaN(Date.parse(val)),
                "Invalid sales end date"
            ),
        ticketPrice: z.number().min(0),
        seatsAvailable: z.number().int().min(0),
        maxTicketsPerBooking: z.number().int().min(1).max(20).optional().default(10),
        description: z.string().trim().max(4000).optional(),
        duration: z.string().trim().max(80).optional(),
        language: z.string().trim().max(100).optional(),
        ageLimit: z.string().trim().max(60).optional(),
        posterUrl: safeMediaSourceSchema.optional(),
        bannerUrl: safeMediaSourceSchema.optional(),
        highlights: z.array(z.string().trim().min(1).max(300)).optional(),
        terms: z.array(z.string().trim().min(1).max(400)).optional(),
        shows: z.array(showScheduleInputSchema).optional(),
        ticketCategories: z.array(ticketCategoryInputSchema).optional(),
        seatLayout: z
            .object({
                rows: z.array(z.string().trim().min(1).max(5)).min(1),
                seatsPerRow: z.number().int().min(1).max(30)
            })
            .optional()
    })
    .strict();

export const adminUpdateEventSchema = adminCreateEventSchema.partial().strict();

export const adminEventListQuerySchema = z.object({
    search: z.string().trim().max(120).optional(),
    category: z.enum(["all", ...VALID_CATEGORIES]).optional(),
    status: z.enum(["all", ...VALID_EVENT_STATUSES]).optional(),
    timeScope: z.enum(["all", "upcoming", "past"]).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional()
});

export const adminBookingListQuerySchema = z.object({
    search: z.string().trim().max(120).optional(),
    status: z
        .enum(["all", "confirmed", "cancelled", "pending", "expired"])
        .optional(),
    eventId: z
        .string()
        .regex(OBJECT_ID_REGEX, "Invalid event ID")
        .optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional()
});

export const adminUserListQuerySchema = z.object({
    search: z.string().trim().max(120).optional(),
    role: z.enum(["ALL", "USER", "ADMIN", "ORGANIZER"]).optional(),
    status: z.enum(["ALL", "ACTIVE", "RESTRICTED"]).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional()
});

export const adminUpdateUserStatusSchema = z
    .object({
        status: z.enum(["ACTIVE", "RESTRICTED"])
    })
    .strict();
