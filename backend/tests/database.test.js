import "dotenv/config";
import { describe, it, expect, afterAll } from "vitest";
import mongoose from "mongoose";
import connectDB from "../src/config/database.js";

describe("MongoDB connection", () => {
    it("should connect to the test database", async () => {
        await connectDB(process.env.MONGODB_TEST_URI);

        expect(mongoose.connection.readyState).toBe(1);
    });
});

afterAll(async () => {
    await mongoose.disconnect();
});
