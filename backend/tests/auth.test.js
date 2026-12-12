import "dotenv/config";

import {
    describe,
    it,
    expect,
    beforeAll,
    afterAll
} from "vitest";

import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";
import User from "../src/models/User.js";

describe("Authentication API", () => {
    const originalJwtSecret = process.env.JWT_SECRET;

    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_authentication";

        await connectDB(process.env.MONGODB_TEST_URI);

        await User.init();
    });

    afterAll(async () => {
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }

        if (mongoose.connection.readyState === 1) {
            await User.deleteMany({
                email: { $regex: /^auth-test-/ }
            });
        }

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    it("should register a new user, normalize email, and hash password without exposing it", async () => {
        const rawEmail = `  AUTH-TEST-NORM-${Date.now()}@Example.COM  `;
        const expectedEmail = rawEmail.trim().toLowerCase();

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: rawEmail,
                password: "SecurePass123"
            });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.email).toBe(expectedEmail);
        expect(response.body.data.role).toBe("USER");
        expect(response.body.data.password).toBeUndefined();

        const savedUser = await User.findOne({ email: expectedEmail }).select("+password");
        expect(savedUser).not.toBeNull();
        expect(savedUser.password).not.toBe("SecurePass123");
        expect(savedUser.password).toMatch(/^\$2[aby]\$/);
    });

    it("should reject invalid registration data", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "",
                email: "invalid-email",
                password: "123"
            });

        expect(response.status).toBe(400);
    });

    it("should reject whitespace-only password on registration", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Blank Password User",
                email: `auth-test-${Date.now()}@example.com`,
                password: "        "
            });

        expect(response.status).toBe(400);
    });

    it("should reject passwords longer than 72 characters on registration", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Long Password User",
                email: `auth-test-${Date.now()}@example.com`,
                password: "a".repeat(73)
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
    });

    it("should ignore client-supplied role during registration and enforce USER role", async () => {
        const email = `auth-test-role-${Date.now()}@example.com`;

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Escalation Attempt",
                email,
                password: "SecurePass123",
                role: "ADMIN"
            });

        expect(response.status).toBe(201);
        expect(response.body.data.role).toBe("USER");

        const savedUser = await User.findOne({ email });
        expect(savedUser.role).toBe("USER");
    });

    it("should reject malformed JSON payloads with 400", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .set("Content-Type", "application/json")
            .send('{"email": "broken@example.com",');

        expect(response.status).toBe(400);
    });

    it("should reject duplicate email registration including case variants", async () => {
        const email = `auth-test-${Date.now()}@example.com`;

        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email,
                password: "SecurePass123"
            });

        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Another User",
                email: email.toUpperCase(),
                password: "SecurePass123"
            });

        expect(response.status).toBe(409);
        expect(response.body.success).toBe(false);
    });

    it("should reject invalid login data with 400", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "not-an-email",
                password: ""
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(Array.isArray(response.body.errors)).toBe(true);
    });

    it("should login with correct credentials and normalized email without exposing password", async () => {
        const email = `auth-test-${Date.now()}@example.com`;

        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Login User",
                email,
                password: "SecurePass123"
            });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: `  ${email.toUpperCase()}  `,
                password: "SecurePass123"
            });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.token).toBeDefined();
        expect(response.body.data.user.email).toBe(email);
        expect(response.body.data.user.password).toBeUndefined();
    });

    it("should reject incorrect password", async () => {
        const email = `auth-test-${Date.now()}@example.com`;

        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Login User",
                email,
                password: "SecurePass123"
            });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password: "WrongPassword123"
            });

        expect(response.status).toBe(401);
    });

    it("should reject login for an unknown email", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "auth-test-unknown@example.com",
                password: "SecurePass123"
            });

        expect(response.status).toBe(401);
    });
    it("should return the logged-in user with a valid token", async () => {
        const email = `auth-test-${Date.now()}@example.com`;

        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Profile User",
                email,
                password: "SecurePass123"
            });

        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                email,
                password: "SecurePass123"
            });

        const token = loginResponse.body.data.token;

        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.data.email).toBe(email);
    });

    it("should reject requests without a token", async () => {
        const response = await request(app)
            .get("/api/auth/me");

        expect(response.status).toBe(401);
    });

    it("should reject an invalid token", async () => {
        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", "Bearer invalid-token");

        expect(response.status).toBe(401);
    });

    it("should reject an empty bearer token", async () => {
        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", "Bearer ");

        expect(response.status).toBe(401);
    });

    it("should reject a signed token with a non-ObjectId subject", async () => {
        const jwt = await import("jsonwebtoken");
        const token = jwt.default.sign(
            { sub: "not-a-valid-object-id" },
            process.env.JWT_SECRET
        );

        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(401);
    });

    it("should reject an expired token", async () => {
        const jwt = await import("jsonwebtoken");
        const expiredToken = jwt.default.sign(
            { sub: "507f1f77bcf86cd799439011" },
            process.env.JWT_SECRET,
            { expiresIn: "-1s" }
        );

        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${expiredToken}`);

        expect(response.status).toBe(401);
    });

    it("should reject a token for a deleted user", async () => {
        const user = await User.create({
            name: "Deleted User",
            email: `auth-test-deleted-${Date.now()}@example.com`,
            password: "hashed-password"
        });

        const jwt = await import("jsonwebtoken");
        const token = jwt.default.sign(
            { sub: user._id.toString() },
            process.env.JWT_SECRET
        );

        await User.findByIdAndDelete(user._id);

        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(401);
    });

    it("should mask unexpected internal server errors with 500", async () => {
        const { vi } = await import("vitest");
        const jwt = await import("jsonwebtoken");
        const token = jwt.default.sign(
            { sub: "507f1f77bcf86cd799439011" },
            process.env.JWT_SECRET
        );

        vi.spyOn(User, "findById").mockRejectedValueOnce(new Error("Sensitive DB failure"));

        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(500);
        expect(response.body).toEqual({
            success: false,
            message: "Internal server error"
        });
    });
});