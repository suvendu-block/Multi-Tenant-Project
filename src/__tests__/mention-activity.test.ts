import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import { Comment } from "../model/comment.model.js";
import { Mention } from "../model/mention.model.js";
import { Activity } from "../model/activity.model.js";
import { Task } from "../model/task.model.js";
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

describe("Mentions", () => {
  let orgId: string;
  let ownerId: string;
  let memberId: string;
  let ownerToken: string;
  let memberToken: string;
  let taskId: string;

  beforeEach(async () => {
    await Mention.deleteMany({});
    await Comment.deleteMany({});
    await Task.deleteMany({});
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

    const task = await Task.create({ title: "Test Task", organization: orgId, createdBy: ownerId });
    taskId = task._id.toString();
  });

  afterEach(async () => {
    await Mention.deleteMany({});
    await Comment.deleteMany({});
    await Task.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});
  });

  it("creates mention when commenting with @username", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/comments`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ content: "Hey @bob, check this out", taskId });
    expect(res.status).toBe(201);

    const mentions = await Mention.find({ comment: res.body.data._id });
    expect(mentions.length).toBe(1);
    expect(mentions[0]?.user.toString()).toBe(memberId);
  });

  it("lists mentions for user", async () => {
    const comment = await Comment.create({ content: "Hey @bob", author: ownerId, task: taskId, organization: orgId, mentions: [memberId] });
    await Mention.create({ user: memberId, comment: comment._id, organization: orgId });

    const res = await request(app).get(`/api/${orgId}/mentions`).set("Authorization", `Bearer ${memberToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it("returns unread mention count", async () => {
    const comment = await Comment.create({ content: "Hey @bob", author: ownerId, task: taskId, organization: orgId });
    await Mention.create({ user: memberId, comment: comment._id, organization: orgId, read: false });

    const res = await request(app).get(`/api/${orgId}/mentions/unread-count`).set("Authorization", `Bearer ${memberToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.count).toBe(1);
  });

  it("marks mentions as read", async () => {
    const comment = await Comment.create({ content: "Hey @bob", author: ownerId, task: taskId, organization: orgId });
    const mention = await Mention.create({ user: memberId, comment: comment._id, organization: orgId, read: false });

    const res = await request(app)
      .post(`/api/${orgId}/mentions/read`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ mentionIds: [mention._id.toString()] });
    expect(res.status).toBe(200);

    const updated = await Mention.findById(mention._id);
    expect(updated?.read).toBe(true);
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get(`/api/${orgId}/mentions`);
    expect(res.status).toBe(401);
  });
});

describe("Activity Feed", () => {
  let orgId: string;
  let ownerId: string;
  let memberId: string;
  let ownerToken: string;
  let taskId: string;

  beforeEach(async () => {
    await Activity.deleteMany({});
    await Comment.deleteMany({});
    await Task.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});

    const owner = await seedUser("owner@example.com", "alice");
    const member = await seedUser("member@example.com", "bob");
    ownerId = owner._id.toString();
    memberId = member._id.toString();
    ownerToken = makeToken(ownerId);

    const org: any = await (Organization as any).create({ name: "Test Org", slug: "test-org", owner: ownerId, createdBy: ownerId });
    orgId = org._id.toString();

    await OrganationMember.create({ organation: orgId, user: ownerId, role: "OWNER" });
    await OrganationMember.create({ organation: orgId, user: memberId, role: "MEMBER" });

    const task = await Task.create({ title: "Test Task", organization: orgId, createdBy: ownerId });
    taskId = task._id.toString();
  });

  afterEach(async () => {
    await Activity.deleteMany({});
    await Comment.deleteMany({});
    await Task.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});
  });

  it("logs activity on comment creation", async () => {
    await request(app)
      .post(`/api/${orgId}/comments`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ content: "Test comment", taskId });

    const activities = await Activity.find({ organization: orgId, action: "comment_created" });
    expect(activities.length).toBe(1);
  });

  it("returns activity feed with filters", async () => {
    await Activity.create({ action: "comment_created", actor: ownerId, organization: orgId, targetType: "comment", targetId: new mongoose.Types.ObjectId() });
    await Activity.create({ action: "task_created", actor: ownerId, organization: orgId, targetType: "task", targetId: new mongoose.Types.ObjectId() });

    const res = await request(app).get(`/api/${orgId}/activity?action=comment_created`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(1);
    expect(res.body.data.items[0].action).toBe("comment_created");
  });

  it("returns recent activity", async () => {
    await Activity.create({ action: "comment_created", actor: ownerId, organization: orgId, targetType: "comment", targetId: new mongoose.Types.ObjectId() });

    const res = await request(app).get(`/api/${orgId}/activity/recent`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get(`/api/${orgId}/activity`);
    expect(res.status).toBe(401);
  });
});