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

    it("should accept ADMIN role", async () => {
        const user = new User({
            name: "Admin User",
            email: "admin@example.com",
            password: "password123",
            role: "ADMIN"
        });

        await expect(user.validate()).resolves.toBeUndefined();
        expect(user.role).toBe("ADMIN");
    });

    it("should reject a user without a name", async () => {
        const user = new User({
            email: "test@example.com",
            password: "password123"
        });

        await expect(user.validate()).rejects.toThrow();
    });

    it("should reject a user without an email", async () => {
        const user = new User({
            name: "Test User",
            password: "password123"
        });

        await expect(user.validate()).rejects.toThrow();
    });

    it("should reject a user without a password", async () => {
        const user = new User({
            name: "Test User",
            email: "test@example.com"
        });

        await expect(user.validate()).rejects.toThrow();
    });

    it("should reject an invalid email format", async () => {
        const user = new User({
            name: "Test User",
            email: "not-an-email",
            password: "password123"
        });

        await expect(user.validate()).rejects.toThrow();
    });

    it("should reject a name shorter than 2 characters", async () => {
        const user = new User({
            name: "A",
            email: "test@example.com",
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
