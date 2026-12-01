import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import { Task } from "../model/task.model.js";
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



/// describe
describe("Tasks", () => {
  let orgId: string;
  let ownerId: string;
  let memberId: string;
  let ownerToken: string;
  let memberToken: string;

  beforeEach(async () => {
    await Task.deleteMany({});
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
  });


  afterEach(async () => {
    await Task.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});
  });

  /// Tests
  it("creates a task as owner", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/tasks`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ title: "Task 1", priority: "high", dueDate: new Date().toISOString() });
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe("Task 1");
  });

  //// test member can create a task
  it("member can create a task", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/tasks`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ title: "Member Task" });
    expect(res.status).toBe(201);
  });


  //// test list tasks
  it("lists tasks for organization", async () => {
    await Task.create({ title: "T", organization: orgId, createdBy: ownerId });
    const res = await request(app).get(`/api/${orgId}/tasks`).set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });


  /// test update task as owner
  it("updates task as owner (assign/priority/deadline/status)", async () => {
    const task = await Task.create({ title: "T", organization: orgId, createdBy: ownerId });
    const res = await request(app)
      .put(`/api/${orgId}/tasks/${task._id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ status: "in_progress", priority: "low", assignee: memberId });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe("in_progress");
    expect(res.body.data.priority).toBe("low");
  });


  /// test member cannot update a task
  it("member cannot update a task (403)", async () => {
    const task = await Task.create({ title: "T", organization: orgId, createdBy: ownerId });
    const res = await request(app)
      .put(`/api/${orgId}/tasks/${task._id}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ status: "completed" });
    expect(res.status).toBe(403);
  });


  /// test delete task
  it("member cannot delete a task (403)", async () => {
    const task = await Task.create({ title: "T", organization: orgId, createdBy: ownerId });
    const res = await request(app)
      .delete(`/api/${orgId}/tasks/${task._id}`)
      .set("Authorization", `Bearer ${memberToken}`);
    expect(res.status).toBe(403);
  });


  //// test 
  it("owner can delete a task", async () => {
    const task = await Task.create({ title: "T", organization: orgId, createdBy: ownerId });
    const res = await request(app)
      .delete(`/api/${orgId}/tasks/${task._id}`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
  });
});
