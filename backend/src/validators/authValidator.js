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

export const sendOtpSchema = z.object({
    countryCode: z
        .string()
        .trim()
        .default("+91")
        .refine((val) => /^\+\d{1,4}$/.test(val), "Invalid country code"),

    phoneNumber: z
        .string()
        .trim()
        .transform((val) => val.replace(/\D/g, ""))
        .refine(
            (digits) => digits.length >= 7 && digits.length <= 14,
            "Please enter a valid mobile number"
        )
});

export const verifyOtpSchema = z.object({
    countryCode: z
        .string()
        .trim()
        .default("+91")
        .refine((val) => /^\+\d{1,4}$/.test(val), "Invalid country code"),

    phoneNumber: z
        .string()
        .trim()
        .transform((val) => val.replace(/\D/g, ""))
        .refine(
            (digits) => digits.length >= 7 && digits.length <= 14,
            "Please enter a valid mobile number"
        ),

    otp: z
        .string()
        .trim()
        .regex(/^\d{6}$/, "OTP must be a 6-digit code"),

    name: z.string().trim().min(2).max(100).optional()
});
