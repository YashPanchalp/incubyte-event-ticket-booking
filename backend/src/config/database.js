import mongoose from "mongoose";

const connectDB = async (uri = process.env.MONGODB_URI) => {
    if (!uri) {
        throw new Error("MongoDB connection URI is missing");
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    try {
        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 5000
        });
        console.log("MongoDB connected successfully");

        return mongoose.connection;
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        throw error;
    }
};

export default connectDB;
