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
    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_authentication";

        await connectDB(process.env.MONGODB_TEST_URI);

        await User.init();
    });

    afterAll(async () => {
        if (mongoose.connection.readyState === 1) {
            await User.deleteMany({
                email: { $regex: /^auth-test-/ }
            });
        }

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    it("should register a new user", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: `auth-test-${Date.now()}@example.com`,
                password: "SecurePass123"
            });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.role).toBe("USER");
        expect(response.body.data.password).toBeUndefined();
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

    it("should reject duplicate email registration", async () => {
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
                email,
                password: "SecurePass123"
            });

        expect(response.status).toBe(409);
    });

    it("should login with correct credentials", async () => {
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
                password: "SecurePass123"
            });

        expect(response.status).toBe(200);
        expect(response.body.data.token).toBeDefined();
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

    it("should reject a normal user from admin-only routes", async () => {
        const user = new User({
            name: "Normal User",
            email: `auth-test-${Date.now()}@example.com`,
            password: "hashed-password",
            role: "USER"
        });

        await user.save();

        const jwt = await import("jsonwebtoken");

        const token = jwt.default.sign(
            { sub: user._id.toString() },
            process.env.JWT_SECRET
        );

        const response = await request(app)
            .get("/api/auth/admin-test")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
    });
});