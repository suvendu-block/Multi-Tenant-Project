import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import { Attachment } from "../model/attachment.model.js";
import JWT from "jsonwebtoken";
import dotenv from "dotenv";
import bcrypt from "bcrypt";

dotenv.config();

vi.mock("express-rate-limit", () => ({ default: () => (_req: any, _res: any, next: any) => next() }));

const JWT_SECRET = process.env.JWT_SECRET || "test_secret";
const makeToken = (userId: string) => JWT.sign({ userId }, JWT_SECRET, { expiresIn: "1d" });

const seedUser = async (email: string, name = "Test User") => {
  const hashedPassword = await bcrypt.hash("password123", 12);
  return User.create({ name, email, password: hashedPassword, role: "user", isVerified: true });
};

describe("Attachments", () => {
  let orgId: string;
  let ownerId: string;
  let memberId: string;
  let ownerToken: string;
  let memberToken: string;

  beforeEach(async () => {
    await Attachment.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});

    const owner = await seedUser("owner@example.com", "alice");
    const member = await seedUser("member@example.com", "bob");
    ownerId = owner._id.toString();
    memberId = member._id.toString();
    ownerToken = makeToken(ownerId);
    memberToken = makeToken(memberId);

    const org: any = await (Organization as any).create({ name: "Test Org", slug: "test-org", owner: ownerId, createdBy: ownerId });
    orgId = org._id.toString();

    await OrganationMember.create({ organation: orgId, user: ownerId, role: "OWNER" });
    await OrganationMember.create({ organation: orgId, user: memberId, role: "MEMBER" });
  });

  afterEach(async () => {
    await Attachment.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});
  });

  it("uploads a file as owner", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/attachments`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("entityType", "task")
      .field("entityId", new mongoose.Types.ObjectId().toString())
      .attach("file", Buffer.from("test content"), "test.txt");
    expect(res.status).toBe(201);
    expect(res.body.data.originalName).toBe("test.txt");
    expect(res.body.data.size).toBeGreaterThan(0);
  });

  it("uploads a file as member", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/attachments`)
      .set("Authorization", `Bearer ${memberToken}`)
      .field("entityType", "task")
      .field("entityId", new mongoose.Types.ObjectId().toString())
      .attach("file", Buffer.from("member content"), "member.txt");
    expect(res.status).toBe(201);
    expect(res.body.data.originalName).toBe("member.txt");
  });

  it("returns 400 without file", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/attachments`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .field("entityType", "task")
      .field("entityId", new mongoose.Types.ObjectId().toString());
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("lists attachments for organization", async () => {
    const attachment = await Attachment.create({
      filename: "test.txt",
      originalName: "test.txt",
      mimetype: "text/plain",
      size: 100,
      url: "/api/attachments/test.txt/download",
      storagePath: "/tmp/test.txt",
      uploadedBy: ownerId,
      organization: orgId,
      entityType: "task",
      entityId: new mongoose.Types.ObjectId(),
    });

    const res = await request(app).get(`/api/${orgId}/attachments`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it("filters attachments by entityType", async () => {
    await Attachment.create({
      filename: "task.txt",
      originalName: "task.txt",
      mimetype: "text/plain",
      size: 100,
      url: "/api/attachments/task.txt/download",
      storagePath: "/tmp/task.txt",
      uploadedBy: ownerId,
      organization: orgId,
      entityType: "task",
      entityId: new mongoose.Types.ObjectId(),
    });
    await Attachment.create({
      filename: "comment.txt",
      originalName: "comment.txt",
      mimetype: "text/plain",
      size: 50,
      url: "/api/attachments/comment.txt/download",
      storagePath: "/tmp/comment.txt",
      uploadedBy: ownerId,
      organization: orgId,
      entityType: "comment",
      entityId: new mongoose.Types.ObjectId(),
    });

    const res = await request(app).get(`/api/${orgId}/attachments?entityType=task`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].entityType).toBe("task");
  });

  it("gets attachment by id", async () => {
    const attachment = await Attachment.create({
      filename: "test.txt",
      originalName: "test.txt",
      mimetype: "text/plain",
      size: 100,
      url: "/api/attachments/test.txt/download",
      storagePath: "/tmp/test.txt",
      uploadedBy: ownerId,
      organization: orgId,
      entityType: "task",
      entityId: new mongoose.Types.ObjectId(),
    });

    const res = await request(app).get(`/api/${orgId}/attachments/${attachment._id}`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.originalName).toBe("test.txt");
  });

  it("deletes own attachment", async () => {
    const attachment = await Attachment.create({
      filename: "test.txt",
      originalName: "test.txt",
      mimetype: "text/plain",
      size: 100,
      url: "/api/attachments/test.txt/download",
      storagePath: "/tmp/test.txt",
      uploadedBy: ownerId,
      organization: orgId,
      entityType: "task",
      entityId: new mongoose.Types.ObjectId(),
    });

    const res = await request(app).delete(`/api/${orgId}/attachments/${attachment._id}`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Attachment deleted");

    const deleted = await Attachment.findById(attachment._id);
    expect(deleted).toBeNull();
  });

  it("member cannot delete another user's attachment (403)", async () => {
    const attachment = await Attachment.create({
      filename: "test.txt",
      originalName: "test.txt",
      mimetype: "text/plain",
      size: 100,
      url: "/api/attachments/test.txt/download",
      storagePath: "/tmp/test.txt",
      uploadedBy: ownerId,
      organization: orgId,
      entityType: "task",
      entityId: new mongoose.Types.ObjectId(),
    });

    const res = await request(app).delete(`/api/${orgId}/attachments/${attachment._id}`).set("Authorization", `Bearer ${memberToken}`);
    expect(res.status).toBe(403);
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get(`/api/${orgId}/attachments`);
    expect(res.status).toBe(401);
  });

  it("returns 404 for non-existent attachment", async () => {
    const res = await request(app).get(`/api/${orgId}/attachments/${new mongoose.Types.ObjectId()}`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(404);
  });
});