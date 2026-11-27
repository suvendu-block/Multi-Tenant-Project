import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import JWT from "jsonwebtoken";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import { connectTestDB, disconnectTestDB } from "./setup.js";

dotenv.config();

// Mock express-rate-limit so routes are not blocked by rate limits during tests.
vi.mock("express-rate-limit", () => {
  return {
    default: () => (_req: any, _res: any, next: any) => next(),
  };
});

const JWT_SECRET = process.env.JWT_SECRET || "test_secret";

// Generate a valid JWT for a given user id and role.
const makeToken = (userId: string, role: "user" | "admin" = "user") => {
  return JWT.sign({ userId, role }, JWT_SECRET, { expiresIn: "1d" });
};

// Insert a user directly into the database (bypasses the API).
const seedUser = async (overrides: Partial<{
  name: string;
  email: string;
  password: string;
  role: "user" | "admin";
  isVerified: boolean;

}> = {}) => {

  const hashedPassword = await bcrypt.hash(overrides.password || "password123", 12);
  const user = await User.create({
    name: overrides.name || "Test User",
    email: overrides.email || "test@example.com",
    password: hashedPassword,
    role: overrides.role || "user",
    isVerified: overrides.isVerified ?? false,
  });
  return user;
};

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await disconnectTestDB();
});

beforeEach(async () => {
  await Organization.deleteMany({});
  await OrganationMember.deleteMany({});
});

afterEach(async () => {
  await Organization.deleteMany({});
  await OrganationMember.deleteMany({});
});

// Tests

/// create organization route
describe("POST /api/organizations/", () => {
  it("should create an organization and return 201", async () => {
    const user = await seedUser({
      name: "John Doe",
      email: "org-owner@example.com",
      password: "password123",
    });

    const token = makeToken(user._id.toString(), "user");

    const res = await request(app)
      .post("/api/organizations/")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Test Organization",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Test Organization");
  });

  it("should return 401 when no token is provided", async () => {
    const res = await request(app)
      .post("/api/organizations/")
      .send({
        name: "Test Organization",
      });

    expect(res.status).toBe(401);
  });

  it("should return 400 when name is missing", async () => {
    const user = await seedUser({
      name: "John Doe",
      email: "org-missing@example.com",
      password: "password123",
    });

    const token = makeToken(user._id.toString(), "user");

    const res = await request(app)
      .post("/api/organizations/")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should return 400 when name is too short", async () => {
    const user = await seedUser({
      name: "John Doe",
      email: "org-short@example.com",
      password: "password123",
    });

    const token = makeToken(user._id.toString(), "user");

    const res = await request(app)
      .post("/api/organizations/")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "X",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
