import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import JWT from "jsonwebtoken";
import dotenv from "dotenv";
import bcrypt from "bcrypt";

dotenv.config();

vi.mock("express-rate-limit", () => {
  return {
    default: () => (_req: any, _res: any, next: any) => next(),
  };
});

const JWT_SECRET = process.env.JWT_SECRET || "test_secret";

const makeToken = (userId: string) => JWT.sign({ userId, role: "admin" }, JWT_SECRET, { expiresIn: "1d" });

const seedUser = async (overrides: any = {}) => {
  const hashedPassword = await bcrypt.hash(overrides.password || "password123", 12);
  const user = await User.create({
    name: overrides.name || "Test User",
    email: overrides.email || "test@example.com",
    password: hashedPassword,
    role: overrides.role || "user",
    isVerified: overrides.isVerified ?? true,
  });
  return user;
};

const seedOrganization = async (ownerId: any) => {
  return Organization.create({
    name: "Test Organization",
    slug: `test-organization-${Date.now()}`,
    owner: ownerId,
  });
};

const seedMember = async (organizationId: any, userId: any, role: "OWNER" | "ADMIN" | "MANAGER" | "MEMBER" = "MEMBER") => {
  return OrganationMember.create({ organation: organizationId, user: userId, role });
};

describe("RBAC invitation roles", () => {
  afterEach(async () => {
    await User.deleteMany({});
    await Organization.deleteMany({});
    await OrganationMember.deleteMany({});
  });

  for (const role of ["Owner", "Admin", "Manager", "Member"] as const) {
    it(`creates an invitation with role ${role}`, async () => {
      const owner = await seedUser({ name: "Owner", email: `owner-${role}@example.com` });
      const org = await seedOrganization(owner._id);
      await seedMember(org._id, owner._id, "OWNER");
      const token = makeToken(owner._id.toString());

      const res = await request(app)
        .post(`/api/organizations/${org._id}/invitations`)
        .set("Authorization", `Bearer ${token}`)
        .send({ email: `invitee-${role}@example.com`, role });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });
  }

  it("forbids a MEMBER from inviting", async () => {
    const owner = await seedUser({ name: "Owner", email: "owner@example.com" });
    const member = await seedUser({ name: "Member", email: "member@example.com" });
    const org = await seedOrganization(owner._id);
    await seedMember(org._id, owner._id, "OWNER");
    await seedMember(org._id, member._id, "MEMBER");

    const token = makeToken(member._id.toString());
    const res = await request(app)
      .post(`/api/organizations/${org._id}/invitations`)
      .set("Authorization", `Bearer ${token}`)
      .send({ email: "x@example.com", role: "Member" });

    expect(res.status).toBe(403);
  });
});
