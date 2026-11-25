import mongoose from "mongoose";
import dotenv from "dotenv";

// Load environment variables from .env before tests run
dotenv.config();

/**
 * Test setup: connects to MongoDB before all tests and closes the connection after.
 * Also clears the users collection before and after each test so tests are isolated.
 */

export const connectTestDB = async () => {
  const MONGODB_URL = process.env.MONGODB_URL;

  if (!MONGODB_URL) {
    throw new Error("MONGODB_URL is not defined in .env");
  }

  await mongoose.connect(MONGODB_URL);
  console.log("Test DB connected");
};

export const disconnectTestDB = async () => {
  await mongoose.connection.close();
  console.log("Test DB disconnected");
};

export const clearTestUsers = async () => {
  await mongoose.connection.collection("users").deleteMany({});
};