import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import JWT from "jsonwebtoken";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import {
  connectTestDB,
  disconnectTestDB,
  clearTestUsers,
} from "./setup.js";

dotenv.config();

// Mock express-rate-limit so login/register tests are not blocked by rate limits.
// Both globalLimiter and authLimiting become no-op middlewares during tests.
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
  await clearTestUsers();
});

afterEach(async () => {
  await clearTestUsers();
});

// 
// Tests
// 








/// register route
describe("POST /api/users/register", () => {
  it("should register a new user and return 201", async () => {
    const res = await request(app)
      .post("/api/users/register")
      .send({
        name: "John Doe",
        email: "john@example.com",
        password: "password123",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe("john@example.com");
    expect(res.body.data.name).toBe("John Doe");
    expect(res.body.data.password).toBeUndefined();
  });

  it("should return 400 when required fields are missing", async () => {
    const res = await request(app)
      .post("/api/users/register")
      .send({ name: "John" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should return 400 when email is invalid", async () => {
    const res = await request(app)
      .post("/api/users/register")
      .send({
        name: "John",
        email: "not-an-email",
        password: "password123",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should return 400 when password is too short", async () => {
    const res = await request(app)
      .post("/api/users/register")
      .send({
        name: "John",
        email: "john@example.com",
        password: "short",
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("should return 409 when email already exists", async () => {
    await seedUser({
      name: "Existing User",
      email: "john@example.com",
      password: "password123",
    });

    const res = await request(app)
      .post("/api/users/register")
      .send({
        name: "John Doe",
        email: "john@example.com",
        password: "password123",
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Email already registered");
  });
});




/// user login route
describe("POST /api/users/login", () => {
  beforeEach(async () => {
    await seedUser({
      name: "John Doe",
      email: "john@example.com",
      password: "password123",
    });
  });

  it("should login successfully and return a JWT token", async () => {
    const res = await request(app)
      .post("/api/users/login")
      .send({ email: "john@example.com", password: "password123" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.data.email).toBe("john@example.com");
    expect(res.body.data.id).toBeDefined();
  });

  it("should return 401 when password is wrong", async () => {
    const res = await request(app)
      .post("/api/users/login")
      .send({ email: "john@example.com", password: "wrongpassword" });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Invalid email or password");
  });

  it("should return 401 when user does not exist", async () => {
    const res = await request(app)
      .post("/api/users/login")
      .send({ email: "nonexistent@example.com", password: "password123" });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("should return 400 when required fields are missing", async () => {
    const res = await request(app)
      .post("/api/users/login")
      .send({ email: "john@example.com" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});


// get user profile route
describe("GET /api/users/profile", () => {
  it("should return the profile when a valid token is provided", async () => {
    const user = await seedUser({
      name: "John Doe",
      email: "john@example.com",
      password: "password123",
    });

    const token = makeToken(user._id.toString(), "user");

    const res = await request(app)
      .get("/api/users/profile")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe("john@example.com");
    expect(res.body.data.name).toBe("John Doe");
  });

  it("should return 401 when no token is provided", async () => {
    const res = await request(app).get("/api/users/profile");

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentication required");
  });

  it("should return 401 when the token is invalid", async () => {
    const res = await request(app)
      .get("/api/users/profile")
      .set("Authorization", "Bearer invalid-token-string");

    expect(res.status).toBe(401);
  });

  it("should return 401 when the token is expired", async () => {
    const user = await seedUser({
      name: "John Doe",
      email: "john@example.com",
      password: "password123",
    });

    const expiredToken = JWT.sign(
      { userId: user._id.toString(), role: "user" },
      JWT_SECRET,
      { expiresIn: "0s" }
    );

    await new Promise((r) => setTimeout(r, 10));

    const res = await request(app)
      .get("/api/users/profile")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
  });
});


/// delete route
describe("DELETE /api/users/:id", () => {
  it("should delete a user when called by an admin", async () => {
    const admin = await seedUser({
      name: "Admin",
      email: "admin@example.com",
      password: "password123",
      role: "admin",
    });

    const target = await seedUser({
      name: "Target",
      email: "target@example.com",
      password: "password123",
    });

    const token = makeToken(admin._id.toString(), "admin");

    const res = await request(app)
      .delete(`/api/users/${target._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const deletedUser = await User.findById(target._id);
    expect(deletedUser).toBeNull();
  });

  it("should return 403 when a regular user tries to delete another user", async () => {
    const regular = await seedUser({
      name: "Regular",
      email: "regular@example.com",
      password: "password123",
      role: "user",
    });

    const target = await seedUser({
      name: "Target",
      email: "target@example.com",
      password: "password123",
    });

    const token = makeToken(regular._id.toString(), "user");

    const res = await request(app)
      .delete(`/api/users/${target._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe("Permission denied");
  });

  it("should return 401 when no authentication is provided", async () => {
    const res = await request(app).delete("/api/users/someid");

    expect(res.status).toBe(401);
  });

  it("should return 401 when the token is invalid", async () => {
    const res = await request(app)
      .delete("/api/users/someid")
      .set("Authorization", "Bearer invalid-token");

    expect(res.status).toBe(401);
  });

  it("should return 404 when the user id does not exist in the DB", async () => {
    const admin = await seedUser({
      name: "Admin",
      email: "admin@example.com",
      password: "password123",
      role: "admin",
    });

    const token = makeToken(admin._id.toString(), "admin");

    const fakeId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .delete(`/api/users/${fakeId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it("should return 500 when the user id format is invalid (Mongoose CastError)", async () => {
    const admin = await seedUser({
      name: "Admin",
      email: "admin@example.com",
      password: "password123",
      role: "admin",
    });

    const token = makeToken(admin._id.toString(), "admin");

    const res = await request(app)
      .delete("/api/users/not-a-valid-objectid")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
  });
});