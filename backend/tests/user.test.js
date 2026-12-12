import { describe, it, expect } from "vitest";
import User from "../src/models/User.js";

describe("User Model", () => {
    it("should create a valid user", async () => {
        const user = new User({
            name: "Test User",
            email: "test@example.com",
            password: "password123"
        });

        await expect(user.validate()).resolves.toBeUndefined();

        expect(user.role).toBe("USER");
    });

    it("should reject a user without an email", async () => {
        const user = new User({
            name: "Test User",
            password: "password123"
        });

        await expect(user.validate()).rejects.toThrow();
    });

    it("should reject an invalid role", async () => {
        const user = new User({
            name: "Test User",
            email: "test@example.com",
            password: "password123",
            role: "SUPERADMIN"
        });

        await expect(user.validate()).rejects.toThrow();
    });

    it("should normalize email to lowercase", () => {
        const user = new User({
            name: "Test User",
            email: "TEST@EXAMPLE.COM",
            password: "password123"
        });

        expect(user.email).toBe("test@example.com");
    });
});