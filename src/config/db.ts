
import mongoose from "mongoose";

// Connect MongoDB
export const ConnectDB = async () => {
    try {
        const MONGODB_URL = process.env.MONGODB_URL;

        if (!MONGODB_URL) {
            throw new Error("MONGODB_URL environment variable is not defined");
        }

        const connection = await mongoose.connect(MONGODB_URL);

        console.log(
            `MongoDB connected successfully: ${connection.connection.host}`
        );
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        console.error("MongoDB connection failed:", message);

        throw error;
    }
};
