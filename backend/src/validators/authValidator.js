import { z } from "zod";

export const registerSchema = z.object({
    name: z.string().trim().min(2).max(100),

    email: z.string().trim().email().max(254).toLowerCase(),

    password: z
        .string()
        .min(8)
        .max(72)
        .refine((value) => value.trim().length > 0, "Password cannot be blank")
});

export const loginSchema = z.object({
    email: z.string().trim().email().max(254).toLowerCase(),

    password: z.string().min(1).max(72)
});
