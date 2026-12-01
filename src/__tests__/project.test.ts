import { describe, it, expect, afterEach, vi } from "vitest";
import request from "supertest";
import app from "../app.js";
import mongoose from "mongoose";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import JWT from "jsonwebtoken";
import dotenv from "dotenv";
import bcrypt from "bcrypt";

dotenv.config();

vi.mock("express-rate-limit", () => ({ default: () => (_req: any, _res: any, next: any) => next() }));

const JWT_SECRET = process.env.JWT_SECRET || "test_secret";


// Mock JWT verification middleware
describe("Projects", () => {
  afterEach(async () => {
    await mongoose.connection.db?.dropDatabase();
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get("/api/projects");
    expect(res.status).toBe(401);
  });
});
