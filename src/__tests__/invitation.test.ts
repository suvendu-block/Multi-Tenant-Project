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

vi.mock("express-rate-limit", () => {
  return {
    default: () => (_req: any, _res: any, next: any) => next(),
  };
});

const JWT_SECRET = process.env.JWT_SECRET || "test_secret";

const makeToken = (userId: string, role: "user" | "admin" = "user") => {
  return JWT.sign({ userId, role }, JWT_SECRET, { expiresIn: "1d" });
};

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

const seedOrganization = async (ownerId: mongoose.Types.ObjectId | string) => {
  return Organization.create({
    name: "Test Organization",
    slug: "test-organization",
    owner: ownerId,
  });
};

const seedMember = async (organizationId: mongoose.Types.ObjectId | string, userId: mongoose.Types.ObjectId | string, role: "OWNER" | "ADMIN" | "MEMBER" = "MEMBER") => {
  return OrganationMember.create({
    organation: organizationId,
    user: userId,
    role: role,
  });
};

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await disconnectTestDB();
});

beforeEach(async () => {
  await User.deleteMany({});
  await Organization.deleteMany({});
  await OrganationMember.deleteMany({});
  await mongoose.connection.collection("invitations").deleteMany({});
});

afterEach(async () => {
  await User.deleteMany({});
  await Organization.deleteMany({});
  await OrganationMember.deleteMany({});
  await mongoose.connection.collection("invitations").deleteMany({});
});

/// create invitation route
describe("POST /api/organizations/:organizationId/invitations", () => {
  it("should create an invitation and return 201", async () => {
    const owner = await seedUser({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
      role: "admin",
    });

    const org = await seedOrganization(owner._id);
    await seedMember(org._id, owner._id, "OWNER");

    const token = makeToken(owner._id.toString(), "admin");

    const res = await request(app)
      .post(`/api/organizations/${org._id}/invitations`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        email: "invitee@example.com",
        role: "Admin",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.invitation.email).toBe("invitee@example.com");
  });

  it("should return 401 when no token is provided", async () => {
    const owner = await seedUser({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
    });

    const org = await seedOrganization(owner._id);

    const res = await request(app)
      .post(`/api/organizations/${org._id}/invitations`)
      .send({
        email: "invitee@example.com",
      });

    expect(res.status).toBe(401);
  });

  it("should return 400 when email is invalid", async () => {
    const owner = await seedUser({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
      role: "admin",
    });

    const org = await seedOrganization(owner._id);
    await seedMember(org._id, owner._id, "OWNER");

    const token = makeToken(owner._id.toString(), "admin");

    const res = await request(app)
      .post(`/api/organizations/${org._id}/invitations`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        email: "not-an-email",
      });

    expect(res.status).toBe(400);
  });

  it("should return 403 when a regular member tries to invite", async () => {
    const owner = await seedUser({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
    });

    const member = await seedUser({
      name: "Member",
      email: "member@example.com",
      password: "password123",
    });

    const org = await seedOrganization(owner._id);
    await seedMember(org._id, owner._id, "OWNER");
    await seedMember(org._id, member._id, "MEMBER");

    const token = makeToken(member._id.toString(), "user");

    const res = await request(app)
      .post(`/api/organizations/${org._id}/invitations`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        email: "invitee@example.com",
      });

    expect(res.status).toBe(403);
  });

  it("should return 404 when organization does not exist", async () => {
    const owner = await seedUser({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
      role: "admin",
    });

    const token = makeToken(owner._id.toString(), "admin");
    const fakeOrgId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .post(`/api/organizations/${fakeOrgId}/invitations`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        email: "invitee@example.com",
      });

    expect(res.status).toBe(404);
  });
});
