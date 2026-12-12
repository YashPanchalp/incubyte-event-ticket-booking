import "dotenv/config";
import { describe, it, expect, afterAll, vi } from "vitest";
import mongoose from "mongoose";
import connectDB from "../src/config/database.js";

describe("MongoDB connection", () => {
    it("should throw an error without exiting when URI is missing", async () => {
        const exitSpy = vi.spyOn(process, "exit").mockImplementation(() => {});
        const originalUri = process.env.MONGODB_URI;
        delete process.env.MONGODB_URI;

        try {
            await expect(connectDB()).rejects.toThrow("MongoDB connection URI is missing");
            expect(exitSpy).not.toHaveBeenCalled();
        } finally {
            if (originalUri !== undefined) {
                process.env.MONGODB_URI = originalUri;
            }
        }
    });

    it("should reject safely without exiting when URI scheme is invalid", async () => {
        const exitSpy = vi.spyOn(process, "exit").mockImplementation(() => {});

        await expect(connectDB("invalid-mongodb-uri")).rejects.toThrow();
        expect(exitSpy).not.toHaveBeenCalled();
    });

    it("should connect to the test database", async () => {
        const connection = await connectDB(process.env.MONGODB_TEST_URI);

        expect(mongoose.connection.readyState).toBe(1);
        expect(connection.readyState).toBe(1);
    });
});

afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
});
