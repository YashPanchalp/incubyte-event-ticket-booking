import express from "express";
import request from "supertest";
import { describe, it, expect } from "vitest";

import authorizeRoles from "../src/middleware/roleMiddleware.js";

const app = express();

app.get(
    "/admin",
    (req, res, next) => {
        req.user = { role: "USER" };
        next();
    },
    authorizeRoles("ADMIN"),
    (req, res) => {
        res.json({ success: true });
    }
);

describe("Role authorization", () => {
    it("should reject a normal user from admin access", async () => {
        const response = await request(app).get("/admin");

        expect(response.status).toBe(403);
    });
});