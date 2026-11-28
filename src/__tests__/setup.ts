import mongoose from "mongoose";
import dotenv from "dotenv";
import { beforeAll, afterAll } from "vitest";

// Load environment variables from .env before tests run
dotenv.config();

/**
 * Test setup: connects to MongoDB before all tests and closes the connection after.
 * Also clears the users collection before and after each test so tests are isolated.
 */

// Connection string is provided by src/__tests__/globalSetup.ts, which starts an
// ephemeral replica-set MongoDB before the run. MONGODB_URL_TEST can be set in .env
// to point tests at an external database instead (e.g. in CI).
const TEST_MONGODB_URL =
  process.env.MONGODB_URL_TEST || "mongodb://127.0.0.1:27017/hackjudge_test";

export const connectTestDB = async () => {
  await mongoose.connect(TEST_MONGODB_URL);
  console.log("Test DB connected");
};

export const disconnectTestDB = async () => {
  await mongoose.connection.close();
  console.log("Test DB disconnected");
};

export const clearTestUsers = async () => {
  await mongoose.connection.collection("users").deleteMany({});
};

// Register the connection globally so every test file gets a live DB connection.
// (app.ts never connects to MongoDB — only server.ts does — so without these hooks
// every mongoose query buffers and times out after 10s.)
beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await disconnectTestDB();
});
