import mongoose from "mongoose";

const connectDB = async (uri = process.env.MONGODB_URI) => {
    if (!uri) {
        throw new Error("MongoDB connection URI is missing");
    }

    try {
        await mongoose.connect(uri);
        console.log("MongoDB connected successfully");

        return mongoose.connection;
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        throw error;
    }
};

export default connectDB;
