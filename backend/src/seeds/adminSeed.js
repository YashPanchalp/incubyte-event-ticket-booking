import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../config/database.js";
import User from "../models/User.js";

const runAdminSeed = async () => {
    const email = (process.env.ADMIN_EMAIL || "admin@stagepass.dev").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const name = (process.env.ADMIN_NAME || "StagePass Admin").trim();

    if (!password || password.length < 8) {
        throw new Error(
            "ADMIN_PASSWORD (at least 8 characters) must be provided in backend/.env to seed an admin account securely"
        );
    }

    await connectDB();

    const hashedPassword = await bcrypt.hash(password, 12);
    const existing = await User.findOne({ email });

    if (existing) {
        existing.name = name;
        existing.role = "ADMIN";
        existing.status = "ACTIVE";
        existing.password = hashedPassword;
        await existing.save();
        console.log(`Updated admin account: ${email}`);
    } else {
        await User.create({
            name,
            email,
            password: hashedPassword,
            role: "ADMIN",
            status: "ACTIVE"
        });
        console.log(`Created admin account: ${email}`);
    }
};

runAdminSeed()
    .catch((error) => {
        console.error("Admin seed failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });
