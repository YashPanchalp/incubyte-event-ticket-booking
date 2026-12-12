import "dotenv/config";

import {
    describe,
    it,
    expect,
    beforeAll,
    afterEach,
    afterAll,
    vi
} from "vitest";
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";
import User from "../src/models/User.js";

describe("Google OAuth Authentication", () => {
    const originalJwtSecret = process.env.JWT_SECRET;
    const originalClientId = process.env.GOOGLE_CLIENT_ID;
    const originalClientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const originalClientUrl = process.env.CLIENT_URL;
    const originalFetch = global.fetch;

    const testEmail = `google-oauth-${Date.now()}@example.com`;

    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_google_oauth_1234567890";
        process.env.CLIENT_URL = "http://localhost:5173";
        await connectDB(process.env.MONGODB_TEST_URI);
        await User.syncIndexes();
    });

    afterEach(async () => {
        global.fetch = originalFetch;
        vi.restoreAllMocks();

        if (mongoose.connection.readyState === 1) {
            await User.deleteMany({ email: testEmail });
        }

        if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
        else process.env.GOOGLE_CLIENT_ID = originalClientId;

        if (originalClientSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
        else process.env.GOOGLE_CLIENT_SECRET = originalClientSecret;
    });

    afterAll(async () => {
        if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalJwtSecret;

        if (originalClientUrl === undefined) delete process.env.CLIENT_URL;
        else process.env.CLIENT_URL = originalClientUrl;

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    it("should return 503 when Google OAuth credentials are missing in env", async () => {
        delete process.env.GOOGLE_CLIENT_ID;
        delete process.env.GOOGLE_CLIENT_SECRET;

        const res = await request(app).get("/api/auth/google");

        expect(res.status).toBe(503);
        expect(res.body.success).toBe(false);
    });

    it("should redirect to Google OAuth consent screen and sanitize returnTo", async () => {
        process.env.GOOGLE_CLIENT_ID = "test-client-id";
        process.env.GOOGLE_CLIENT_SECRET = "test-client-secret";

        const res = await request(app).get(
            "/api/auth/google?returnTo=//evil.example.com"
        );

        expect(res.status).toBe(302);
        const location = new URL(res.headers.location);
        expect(location.origin).toBe("https://accounts.google.com");
        expect(location.searchParams.get("client_id")).toBe("test-client-id");
        expect(location.searchParams.get("state")).toBeTruthy();
    });

    it("should redirect callback with oauthError when state is tampered", async () => {
        process.env.GOOGLE_CLIENT_ID = "test-client-id";
        process.env.GOOGLE_CLIENT_SECRET = "test-client-secret";

        const res = await request(app).get(
            "/api/auth/google/callback?code=abc&state=tampered-state"
        );

        expect(res.status).toBe(302);
        expect(res.headers.location).toContain("http://localhost:5173/login?oauthError=");
    });

    it("should exchange Google code, create user, and redirect with valid JWT token", async () => {
        process.env.GOOGLE_CLIENT_ID = "test-client-id";
        process.env.GOOGLE_CLIENT_SECRET = "test-client-secret";

        const startRes = await request(app).get(
            "/api/auth/google?returnTo=/my-bookings"
        );
        const state = new URL(startRes.headers.location).searchParams.get("state");

        global.fetch = vi.fn(async (url) => {
            if (String(url).includes("oauth2.googleapis.com/token")) {
                return new Response(
                    JSON.stringify({ access_token: "google-access-token" }),
                    { status: 200, headers: { "Content-Type": "application/json" } }
                );
            }
            if (String(url).includes("googleapis.com/oauth2/v3/userinfo")) {
                return new Response(
                    JSON.stringify({
                        sub: `google-sub-${Date.now()}`,
                        email: testEmail,
                        email_verified: true,
                        name: "Google Test User"
                    }),
                    { status: 200, headers: { "Content-Type": "application/json" } }
                );
            }
            throw new Error(`Unexpected fetch URL: ${url}`);
        });

        const cbRes = await request(app).get(
            `/api/auth/google/callback?code=valid-code&state=${encodeURIComponent(state)}`
        );

        expect(cbRes.status).toBe(302);
        expect(cbRes.headers.location).toContain(
            "http://localhost:5173/auth/google/callback#"
        );

        const hashParams = new URLSearchParams(cbRes.headers.location.split("#")[1]);
        const jwtToken = hashParams.get("token");
        const returnTo = hashParams.get("returnTo");

        expect(jwtToken).toBeTruthy();
        expect(returnTo).toBe("/my-bookings");

        const meRes = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${jwtToken}`);

        expect(meRes.status).toBe(200);
        expect(meRes.body.data.email).toBe(testEmail);
        expect(meRes.body.data.name).toBe("Google Test User");
    });
});
