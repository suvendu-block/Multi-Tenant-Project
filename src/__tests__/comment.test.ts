import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import { Comment } from "../model/comment.model.js";
import { Task } from "../model/task.model.js";
import { Project } from "../model/project.model.js";
import JWT from "jsonwebtoken";
import dotenv from "dotenv";
import bcrypt from "bcrypt";

dotenv.config();

vi.mock("express-rate-limit", () => ({ default: () => (_req: any, _res: any, next: any) => next() }));

const JWT_SECRET = process.env.JWT_SECRET || "test_secret";
const makeToken = (userId: string) => JWT.sign({ userId }, JWT_SECRET, { expiresIn: "1d" });

const seedUser = async (email: string) => {
  const hashedPassword = await bcrypt.hash("password123", 12);
  return User.create({ name: "Test User", email, password: hashedPassword, role: "user", isVerified: true });
};

describe("Comments", () => {
  let orgId: string;
  let ownerId: string;
  let memberId: string;
  let ownerToken: string;
  let memberToken: string;
  let taskId: string;
  let projectId: string;

  beforeEach(async () => {
    await Comment.deleteMany({});
    await Task.deleteMany({});
    await Project.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});

    const owner = await seedUser("owner@example.com");
    const member = await seedUser("member@example.com");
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

    const project = await Project.create({ title: "Test Project", organization: orgId, createdBy: ownerId });
    projectId = project._id.toString();
  });

  afterEach(async () => {
    await Comment.deleteMany({});
    await Task.deleteMany({});
    await Project.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});
  });

  it("creates a comment on a task", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/comments`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ content: "Great work!", taskId });
    expect(res.status).toBe(201);
    expect(res.body.data.content).toBe("Great work!");
    expect(res.body.data.task).toBe(taskId);
  });

  it("creates a comment on a project", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/comments`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ content: "Project update", projectId });
    expect(res.status).toBe(201);
    expect(res.body.data.project).toBe(projectId);
  });

  it("lists comments for a task", async () => {
    await Comment.create({ content: "C1", author: ownerId, task: taskId, organization: orgId });
    await Comment.create({ content: "C2", author: memberId, task: taskId, organization: orgId });
    const res = await request(app).get(`/api/${orgId}/comments?taskId=${taskId}`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
  });

  it("creates a reply to a comment", async () => {
    const parent = await Comment.create({ content: "Parent", author: ownerId, task: taskId, organization: orgId });
    const res = await request(app)
      .post(`/api/${orgId}/comments`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ content: "Reply", taskId, parentCommentId: parent._id.toString() });
    expect(res.status).toBe(201);
    expect(res.body.data.parentComment).toBe(parent._id.toString());
  });

  it("gets replies for a comment", async () => {
    const parent = await Comment.create({ content: "Parent", author: ownerId, task: taskId, organization: orgId });
    await Comment.create({ content: "Reply 1", author: memberId, task: taskId, organization: orgId, parentComment: parent._id });
    const res = await request(app).get(`/api/${orgId}/comments/${parent._id}/replies`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it("updates own comment", async () => {
    const comment = await Comment.create({ content: "Original", author: ownerId, task: taskId, organization: orgId });
    const res = await request(app)
      .put(`/api/${orgId}/comments/${comment._id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ content: "Updated" });
    expect(res.status).toBe(200);
    expect(res.body.data.content).toBe("Updated");
    expect(res.body.data.isEdited).toBe(true);
  });

  it("member cannot update another user's comment (403)", async () => {
    const comment = await Comment.create({ content: "Original", author: ownerId, task: taskId, organization: orgId });
    const res = await request(app)
      .put(`/api/${orgId}/comments/${comment._id}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ content: "Hack" });
    expect(res.status).toBe(403);
  });

  it("deletes own comment", async () => {
    const comment = await Comment.create({ content: "To delete", author: ownerId, task: taskId, organization: orgId });
    const res = await request(app)
      .delete(`/api/${orgId}/comments/${comment._id}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get(`/api/${orgId}/comments`);
    expect(res.status).toBe(401);
  });
});