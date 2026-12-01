import { describe, it, expect, afterEach, vi } from "vitest";
import request from "supertest";
import app from "../app.js";
import mongoose from "mongoose";




//// rate limit mock
vi.mock("express-rate-limit", () => ({ default: () => (_req: any, _res: any, next: any) => next() }));

describe("Projects", () => {
  afterEach(async () => {
    await mongoose.connection.db?.dropDatabase();
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get("/api/projects");
    expect(res.status).toBe(401);
  });
});