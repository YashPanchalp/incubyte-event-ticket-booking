import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import User from "../src/models/User.js";
import { registerUser, loginUser } from "../src/services/authService.js";

describe("Auth Service", () => {
    const originalJwtSecret = process.env.JWT_SECRET;

    beforeEach(() => {
        process.env.JWT_SECRET = "unit_test_jwt_secret";
    });

    afterEach(() => {
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });

    it("should normalize email, hash password, and return safe user DTO on register", async () => {
        vi.spyOn(User, "findOne").mockResolvedValue(null);
        vi.spyOn(bcrypt, "hash").mockResolvedValue("hashed_secret");
        const createSpy = vi.spyOn(User, "create").mockResolvedValue({
            _id: "507f1f77bcf86cd799439011",
            name: "Alice",
            email: "alice@example.com",
            role: "USER"
        });

        const result = await registerUser({
            name: "Alice",
            email: "ALICE@EXAMPLE.COM",
            password: "Password123",
            role: "ADMIN"
        });

        expect(createSpy).toHaveBeenCalledWith({
            name: "Alice",
            email: "alice@example.com",
            password: "hashed_secret"
        });
        expect(result).toEqual({
            id: "507f1f77bcf86cd799439011",
            name: "Alice",
            email: "alice@example.com",
            role: "USER"
        });
    });

    it("should throw 409 when email is already registered", async () => {
        vi.spyOn(User, "findOne").mockResolvedValue({ _id: "existing-id" });

        await expect(
            registerUser({
                name: "Alice",
                email: "alice@example.com",
                password: "Password123"
            })
        ).rejects.toMatchObject({
            statusCode: 409,
            message: "Email already registered"
        });
    });

    it("should throw 409 when concurrent registration triggers duplicate key error", async () => {
        vi.spyOn(User, "findOne").mockResolvedValue(null);
        vi.spyOn(bcrypt, "hash").mockResolvedValue("hashed_secret");
        vi.spyOn(User, "create").mockRejectedValue({ code: 11000 });

        await expect(
            registerUser({
                name: "Alice",
                email: "alice@example.com",
                password: "Password123"
            })
        ).rejects.toMatchObject({
            statusCode: 409
        });
    });

    it("should throw 401 when login email is not found", async () => {
        vi.spyOn(User, "findOne").mockReturnValue({
            select: vi.fn().mockResolvedValue(null)
        });

        await expect(
            loginUser({
                email: "missing@example.com",
                password: "Password123"
            })
        ).rejects.toMatchObject({
            statusCode: 401,
            message: "Invalid email or password"
        });
    });

    it("should throw 401 when login password does not match", async () => {
        vi.spyOn(User, "findOne").mockReturnValue({
            select: vi.fn().mockResolvedValue({
                _id: "507f1f77bcf86cd799439011",
                password: "hashed_secret"
            })
        });
        vi.spyOn(bcrypt, "compare").mockResolvedValue(false);

        await expect(
            loginUser({
                email: "alice@example.com",
                password: "WrongPassword"
            })
        ).rejects.toMatchObject({
            statusCode: 401,
            message: "Invalid email or password"
        });
    });

    it("should return a signed JWT and safe user DTO on valid login", async () => {
        vi.spyOn(User, "findOne").mockReturnValue({
            select: vi.fn().mockResolvedValue({
                _id: "507f1f77bcf86cd799439011",
                name: "Alice",
                email: "alice@example.com",
                role: "USER",
                password: "hashed_secret"
            })
        });
        vi.spyOn(bcrypt, "compare").mockResolvedValue(true);

        const result = await loginUser({
            email: "ALICE@EXAMPLE.COM",
            password: "Password123"
        });

        const decoded = jwt.verify(result.token, process.env.JWT_SECRET);
        expect(decoded.sub).toBe("507f1f77bcf86cd799439011");
        expect(decoded.exp).toBeTypeOf("number");
        expect(result.user).toEqual({
            id: "507f1f77bcf86cd799439011",
            name: "Alice",
            email: "alice@example.com",
            role: "USER"
        });
    });

    it("should throw when JWT_SECRET is missing during login", async () => {
        delete process.env.JWT_SECRET;

        vi.spyOn(User, "findOne").mockReturnValue({
            select: vi.fn().mockResolvedValue({
                _id: "507f1f77bcf86cd799439011",
                password: "hashed_secret"
            })
        });
        vi.spyOn(bcrypt, "compare").mockResolvedValue(true);

        await expect(
            loginUser({
                email: "alice@example.com",
                password: "Password123"
            })
        ).rejects.toThrow("JWT_SECRET is not configured");
    });
});
