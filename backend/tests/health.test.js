import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Health API", () => {
  it("should return API health status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/json/);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      "Event Ticket Booking API is running"
    );
  });

  it("should return JSON 404 for unknown routes", async () => {
    const response = await request(app).get("/api/non-existent-route");

    expect(response.status).toBe(404);
    expect(response.headers["content-type"]).toMatch(/json/);
    expect(response.body).toEqual({
      success: false,
      message: "Route not found"
    });
  });
});