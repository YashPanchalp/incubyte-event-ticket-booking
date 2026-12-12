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
        await User.deleteMany({
            email: { $regex: /^auth-test-/ }
        });

        await mongoose.disconnect();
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
});