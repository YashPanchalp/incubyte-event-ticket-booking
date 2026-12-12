import "dotenv/config";

import {
    describe,
    it,
    expect,
    beforeAll,
    afterEach,
    afterAll
} from "vitest";
import crypto from "node:crypto";
import mongoose from "mongoose";
import request from "supertest";

import app from "../src/app.js";
import connectDB from "../src/config/database.js";
import OtpChallenge from "../src/models/OtpChallenge.js";
import User from "../src/models/User.js";
import { hashOtp } from "../src/services/otpService.js";

describe("Authentication Step 5: Mobile OTP, Logout & Providers", () => {
    const originalJwtSecret = process.env.JWT_SECRET;
    const originalGoogleId = process.env.GOOGLE_CLIENT_ID;
    const originalGoogleSecret = process.env.GOOGLE_CLIENT_SECRET;
    const testPhoneDigits = "9876543210";
    const testPhoneE164 = `+91${testPhoneDigits}`;

    beforeAll(async () => {
        process.env.JWT_SECRET = "test_secret_for_step5_auth_1234567890";
        await connectDB(process.env.MONGODB_TEST_URI);
        await Promise.all([User.syncIndexes(), OtpChallenge.init()]);
    });

    afterEach(async () => {
        if (mongoose.connection.readyState === 1) {
            await OtpChallenge.deleteMany({ phone: testPhoneE164 });
            await User.deleteMany({ phone: testPhoneE164 });
            await User.deleteMany({ email: { $regex: /^step5-auth-/ } });
        }
        process.env.GOOGLE_CLIENT_ID = originalGoogleId;
        process.env.GOOGLE_CLIENT_SECRET = originalGoogleSecret;
    });

    afterAll(async () => {
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });

    it("should report configured auth providers accurately", async () => {
        delete process.env.GOOGLE_CLIENT_ID;
        delete process.env.GOOGLE_CLIENT_SECRET;

        const disabledRes = await request(app).get("/api/auth/providers");
        expect(disabledRes.status).toBe(200);
        expect(disabledRes.body.data).toEqual({
            email: true,
            mobileOtp: true,
            google: false,
            apple: false
        });

        process.env.GOOGLE_CLIENT_ID = "google-client-id";
        process.env.GOOGLE_CLIENT_SECRET = "google-client-secret";

        const enabledRes = await request(app).get("/api/auth/providers");
        expect(enabledRes.status).toBe(200);
        expect(enabledRes.body.data.google).toBe(true);
    });

    it("should send OTP without exposing raw code and enforce resend cooldown", async () => {
        const sendRes = await request(app)
            .post("/api/auth/send-otp")
            .send({
                countryCode: "+91",
                phoneNumber: testPhoneDigits
            });

        expect(sendRes.status).toBe(200);
        expect(sendRes.body.success).toBe(true);
        expect(sendRes.body.data.phone).toBe(testPhoneE164);
        expect(sendRes.body.data.otp).toBeUndefined();
        expect(JSON.stringify(sendRes.body)).not.toMatch(/"otp":/);

        const stored = await OtpChallenge.findOne({ phone: testPhoneE164 });
        expect(stored).not.toBeNull();
        expect(stored.otpHash).toMatch(/^[a-f0-9]{64}$/);

        const cooldownRes = await request(app)
            .post("/api/auth/send-otp")
            .send({
                countryCode: "+91",
                phoneNumber: testPhoneDigits
            });

        expect(cooldownRes.status).toBe(429);
        expect(cooldownRes.body.success).toBe(false);
    });

    it("should reject invalid phone number and invalid OTP codes", async () => {
        const badPhoneRes = await request(app)
            .post("/api/auth/send-otp")
            .send({
                countryCode: "+91",
                phoneNumber: "123"
            });
        expect(badPhoneRes.status).toBe(400);

        const knownOtp = "246810";
        await OtpChallenge.create({
            phone: testPhoneE164,
            otpHash: hashOtp(testPhoneE164, knownOtp),
            expiresAt: new Date(Date.now() + 60000),
            resendAvailableAt: new Date(Date.now() + 30000),
            windowStart: new Date(),
            requestCount: 1
        });

        const wrongRes = await request(app)
            .post("/api/auth/verify-otp")
            .send({
                countryCode: "+91",
                phoneNumber: testPhoneDigits,
                otp: "000000"
            });

        expect(wrongRes.status).toBe(401);
    });

    it("should reject expired OTP codes", async () => {
        await OtpChallenge.create({
            phone: testPhoneE164,
            otpHash: hashOtp(testPhoneE164, "123456"),
            expiresAt: new Date(Date.now() - 5000),
            resendAvailableAt: new Date(Date.now() - 1000),
            windowStart: new Date(),
            requestCount: 1
        });

        const res = await request(app)
            .post("/api/auth/verify-otp")
            .send({
                countryCode: "+91",
                phoneNumber: testPhoneDigits,
                otp: "123456"
            });

        expect(res.status).toBe(400);
    });

    it("should verify valid 6-digit OTP, issue JWT, and invalidate session on logout", async () => {
        const expectedOtp = String(crypto.randomInt(100000, 1000000));

        await OtpChallenge.create({
            phone: testPhoneE164,
            otpHash: hashOtp(testPhoneE164, expectedOtp),
            expiresAt: new Date(Date.now() + 300000),
            resendAvailableAt: new Date(Date.now() + 30000),
            windowStart: new Date(),
            requestCount: 1
        });

        const verifyRes = await request(app)
            .post("/api/auth/verify-otp")
            .send({
                countryCode: "+91",
                phoneNumber: testPhoneDigits,
                otp: expectedOtp
            });

        expect(verifyRes.status).toBe(200);
        expect(verifyRes.body.success).toBe(true);
        expect(typeof verifyRes.body.data.token).toBe("string");
        expect(verifyRes.body.data.user.phone).toBe(testPhoneE164);
        expect(verifyRes.body.data.user.password).toBeUndefined();

        const token = verifyRes.body.data.token;

        const meBeforeLogout = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);
        expect(meBeforeLogout.status).toBe(200);

        const logoutRes = await request(app)
            .post("/api/auth/logout")
            .set("Authorization", `Bearer ${token}`);
        expect(logoutRes.status).toBe(200);
        expect(logoutRes.body.success).toBe(true);

        const meAfterLogout = await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${token}`);
        expect(meAfterLogout.status).toBe(401);
    });
});
