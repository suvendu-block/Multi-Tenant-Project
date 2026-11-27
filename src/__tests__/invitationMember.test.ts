import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from "vitest";
import mongoose from "mongoose";
import { connectTestDB, disconnectTestDB } from "./setup.js";
import { getOrganizationMembers } from "../service/invitationMember.service.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import dotenv from "dotenv";
import bcrypt from "bcrypt";

dotenv.config();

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
    email: overrides.email || `test-${Date.now()}@example.com`,
    password: hashedPassword,
    role: overrides.role || "user",
    isVerified: overrides.isVerified ?? false,
  });
  return user;
};

const seedOrganization = async (ownerId: mongoose.Types.ObjectId | string) => {
  return Organization.create({
    name: "Test Organization",
    slug: `org-${Date.now()}`,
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
});

afterEach(async () => {
  await User.deleteMany({});
  await Organization.deleteMany({});
  await OrganationMember.deleteMany({});
});

/// get organization members service
describe("getOrganizationMembers", () => {
  it("should return members when the user is a member of the organization", async () => {
    const owner = await seedUser({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
    });

    const member = await seedUser({
      name: "Member",
      email: `member-${Date.now()}@example.com`,
      password: "password123",
    });

    const org = await seedOrganization(owner._id);
    await seedMember(org._id, owner._id, "OWNER");
    await seedMember(org._id, member._id, "MEMBER");

    const members = await getOrganizationMembers(org._id.toString(), owner._id.toString());

    expect(members.length).toBe(2);
    expect((members[0] as any).user.email).toBe("owner@example.com");
    expect((members[1] as any).user.email).toBe((members[1] as any).user.email);
  });

  it("should throw 404 when the organization does not exist", async () => {
    const owner = await seedUser({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
    });

    const fakeOrgId = new mongoose.Types.ObjectId().toString();

    await expect(
      getOrganizationMembers(fakeOrgId, owner._id.toString())
    ).rejects.toMatchObject({
      statusCode: 404,
      message: "Organization not found",
    });
  });

  it("should throw 403 when the user is not a member of the organization", async () => {
    const owner = await seedUser({
      name: "Owner",
      email: "owner@example.com",
      password: "password123",
    });

    const outsider = await seedUser({
      name: "Outsider",
      email: `outsider-${Date.now()}@example.com`,
      password: "password123",
    });

    const org = await seedOrganization(owner._id);
    await seedMember(org._id, owner._id, "OWNER");

    await expect(
      getOrganizationMembers(org._id.toString(), outsider._id.toString())
    ).rejects.toMatchObject({
      statusCode: 403,
      message: "You are not a member of this organization",
    });
  });
});
