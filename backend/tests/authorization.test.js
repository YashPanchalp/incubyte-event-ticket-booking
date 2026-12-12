import express from "express";
import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import authenticate from "../src/middleware/authMiddleware.js";
import authorizeRoles from "../src/middleware/roleMiddleware.js";
import User from "../src/models/User.js";

const buildRoleApp = (injectUser, ...roles) => {
    const app = express();

    app.get(
        "/protected",
        (req, res, next) => {
            if (injectUser) {
                req.user = injectUser;
            }
            next();
        },
        authorizeRoles(...roles),
        (req, res) => {
            res.status(200).json({ success: true });
        }
    );

    return app;
};

describe("JWT Authentication & Role Authorization Middleware", () => {
    const originalJwtSecret = process.env.JWT_SECRET;
    const userId = "507f1f77bcf86cd799439011";
    const adminId = "507f1f77bcf86cd799439012";
    const missingUserId = "507f1f77bcf86cd799439099";

    beforeEach(() => {
        process.env.JWT_SECRET = "test_secret_for_authorization";
    });

    afterEach(() => {
        if (originalJwtSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = originalJwtSecret;
        }
    });

    it("should reject requests when req.user is missing in authorizeRoles", async () => {
        const app = buildRoleApp(null, "ADMIN");
        const response = await request(app).get("/protected");

        expect(response.status).toBe(401);
    });

    it("should reject a normal user from admin access", async () => {
        const app = buildRoleApp({ role: "USER" }, "ADMIN");
        const response = await request(app).get("/protected");

        expect(response.status).toBe(403);
    });

    it("should allow an admin user to access admin routes", async () => {
        const app = buildRoleApp({ role: "ADMIN" }, "ADMIN");
        const response = await request(app).get("/protected");

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
    });

    it("should support multiple allowed roles", async () => {
        const app = buildRoleApp({ role: "USER" }, "USER", "ADMIN");
        const response = await request(app).get("/protected");

        expect(response.status).toBe(200);
    });

    it("should reject missing token, invalid signature, and malformed header", async () => {
        const app = express();
        app.get("/secure", authenticate, (req, res) => {
            res.status(200).json({ success: true });
        });

        const missingRes = await request(app).get("/secure");
        expect(missingRes.status).toBe(401);

        const badHeaderRes = await request(app)
            .get("/secure")
            .set("Authorization", "Basic abc123");
        expect(badHeaderRes.status).toBe(401);

        const badSigToken = jwt.sign({ sub: userId }, "wrong_secret");
        const badSigRes = await request(app)
            .get("/secure")
            .set("Authorization", `Bearer ${badSigToken}`);
        expect(badSigRes.status).toBe(401);

        const nonHs256Token = jwt.sign({ sub: userId }, process.env.JWT_SECRET, {
            algorithm: "HS512"
        });
        const algMismatchRes = await request(app)
            .get("/secure")
            .set("Authorization", `Bearer ${nonHs256Token}`);
        expect(algMismatchRes.status).toBe(401);

        const numericSubToken = jwt.sign({ sub: 12345 }, process.env.JWT_SECRET);
        const numericSubRes = await request(app)
            .get("/secure")
            .set("Authorization", `Bearer ${numericSubToken}`);
        expect(numericSubRes.status).toBe(401);
    });

    it("should reject expired JWT tokens", async () => {
        const app = express();
        app.get("/secure", authenticate, (req, res) => {
            res.status(200).json({ success: true });
        });

        const expiredToken = jwt.sign(
            { sub: userId },
            process.env.JWT_SECRET,
            { expiresIn: "-1s" }
        );

        const response = await request(app)
            .get("/secure")
            .set("Authorization", `Bearer ${expiredToken}`);

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
    });

    it("should reject valid tokens for deleted or nonexistent users", async () => {
        vi.spyOn(User, "findById").mockResolvedValue(null);

        const app = express();
        app.get("/secure", authenticate, (req, res) => {
            res.status(200).json({ success: true });
        });

        const token = jwt.sign({ sub: missingUserId }, process.env.JWT_SECRET);

        const response = await request(app)
            .get("/secure")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
    });

    it("should enforce MongoDB role over client-provided or token-embedded roles", async () => {
        const app = express();
        app.get("/admin-resource", authenticate, authorizeRoles("ADMIN"), (req, res) => {
            res.status(200).json({ success: true, role: req.user.role });
        });

        vi.spyOn(User, "findById").mockImplementation(async (id) => {
            if (id === userId) {
                return { _id: userId, role: "USER" };
            }
            if (id === adminId) {
                return { _id: adminId, role: "ADMIN" };
            }
            return null;
        });

        // Token attempts to claim role: "ADMIN" for a DB USER
        const forgedRoleToken = jwt.sign(
            { sub: userId, role: "ADMIN" },
            process.env.JWT_SECRET
        );

        const userResponse = await request(app)
            .get("/admin-resource")
            .set("Authorization", `Bearer ${forgedRoleToken}`)
            .set("x-user-role", "ADMIN");
        expect(userResponse.status).toBe(403);

        const adminToken = jwt.sign({ sub: adminId }, process.env.JWT_SECRET);
        const adminResponse = await request(app)
            .get("/admin-resource")
            .set("Authorization", `Bearer ${adminToken}`);
        expect(adminResponse.status).toBe(200);
        expect(adminResponse.body.role).toBe("ADMIN");
    });
});
