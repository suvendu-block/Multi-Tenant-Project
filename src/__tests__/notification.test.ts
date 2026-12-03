import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import { Task } from "../model/task.model.js";
import { Comment } from "../model/comment.model.js";
import { Notification } from "../model/notification.model.js";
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

describe("Notifications", () => {
  let orgId: string;
  let ownerId: string;
  let memberId: string;
  let ownerToken: string;
  let memberToken: string;
  let taskId: string;

  beforeEach(async () => {
    await Notification.deleteMany({});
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
    await Notification.deleteMany({});
    await Comment.deleteMany({});
    await Task.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});
  });

  it("creates in-app notification on task assignment", async () => {
    const res = await request(app)
      .post(`/api/${orgId}/tasks`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ title: "New Task", assignee: memberId });
    expect(res.status).toBe(201);

    const notifications = await Notification.find({ user: memberId, type: "task_assigned" });
    expect(notifications.length).toBe(1);
    expect(notifications[0]?.title).toBe("New Task Assigned");
  });

  it("creates notification on priority change", async () => {
    const task = await Task.create({ title: "Task", organization: orgId, createdBy: ownerId, assignee: memberId, priority: "low" });
    
    await request(app)
      .put(`/api/${orgId}/tasks/${task._id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ priority: "high" });

    const notifications = await Notification.find({ user: memberId, type: "task_priority_changed" });
    expect(notifications.length).toBe(1);
    expect(notifications[0]?.data?.oldPriority).toBe("low");
    expect(notifications[0]?.data?.newPriority).toBe("high");
  });

  it("creates notification on deadline change", async () => {
    const dueDate = new Date(Date.now() + 86400000);
    const task = await Task.create({ title: "Task", organization: orgId, createdBy: ownerId, assignee: memberId, dueDate });
    
    const newDueDate = new Date(Date.now() + 172800000);
    await request(app)
      .put(`/api/${orgId}/tasks/${task._id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ dueDate: newDueDate.toISOString() });

    const notifications = await Notification.find({ user: memberId, type: "task_deadline_changed" });
    expect(notifications.length).toBe(1);
    expect(notifications[0]?.data?.newDeadline).toBeDefined();
  });

  it("creates notification on status change", async () => {
    const task = await Task.create({ title: "Task", organization: orgId, createdBy: ownerId, assignee: memberId, status: "pending" });
    
    await request(app)
      .put(`/api/${orgId}/tasks/${task._id}`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ status: "completed" });

    const notifications = await Notification.find({ user: memberId, type: "task_status_changed" });
    expect(notifications.length).toBe(1);
    expect(notifications[0]?.data?.oldStatus).toBe("pending");
    expect(notifications[0]?.data?.newStatus).toBe("completed");
  });

  it("creates notification on comment mention", async () => {
    await request(app)
      .post(`/api/${orgId}/comments`)
      .set("Authorization", `Bearer ${ownerToken}`)
      .send({ content: "Hey @bob, check this", taskId });

    const notifications = await Notification.find({ user: memberId, type: "comment_mention" });
    expect(notifications.length).toBe(1);
  });

  it("creates notification on comment reply", async () => {
    const parentComment = await Comment.create({ content: "Parent", author: ownerId, task: taskId, organization: orgId });
    
    await request(app)
      .post(`/api/${orgId}/comments`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ content: "Reply", taskId, parentCommentId: parentComment._id.toString() });

    const notifications = await Notification.find({ user: ownerId, type: "comment_reply" });
    expect(notifications.length).toBe(1);
  });

  it("lists notifications for user", async () => {
    await Notification.create({ user: memberId, organization: orgId, type: "task_assigned", title: "Test", message: "Test" });
    await Notification.create({ user: memberId, organization: orgId, type: "comment_mention", title: "Test2", message: "Test2" });

    const res = await request(app).get(`/api/${orgId}/notifications`).set("Authorization", `Bearer ${memberToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items.length).toBe(2);
  });

  it("returns unread notification count", async () => {
    await Notification.create({ user: memberId, organization: orgId, type: "task_assigned", title: "Test", message: "Test", read: false });
    await Notification.create({ user: memberId, organization: orgId, type: "comment_mention", title: "Test2", message: "Test2", read: true });

    const res = await request(app).get(`/api/${orgId}/notifications/unread-count`).set("Authorization", `Bearer ${memberToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.count).toBe(1);
  });

  it("marks notifications as read", async () => {
    const notif = await Notification.create({ user: memberId, organization: orgId, type: "task_assigned", title: "Test", message: "Test", read: false });
    
    const res = await request(app)
      .post(`/api/${orgId}/notifications/read`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ notificationIds: [notif._id.toString()] });
    expect(res.status).toBe(200);

    const updated = await Notification.findById(notif._id);
    expect(updated?.read).toBe(true);
  });

  it("marks all notifications as read", async () => {
    await Notification.create({ user: memberId, organization: orgId, type: "task_assigned", title: "Test", message: "Test", read: false });
    await Notification.create({ user: memberId, organization: orgId, type: "comment_mention", title: "Test2", message: "Test2", read: false });

    const res = await request(app).post(`/api/${orgId}/notifications/read-all`).set("Authorization", `Bearer ${memberToken}`);
    expect(res.status).toBe(200);

    const unread = await Notification.countDocuments({ user: memberId, read: false });
    expect(unread).toBe(0);
  });

  it("deletes a notification", async () => {
    const notif = await Notification.create({ user: memberId, organization: orgId, type: "task_assigned", title: "Test", message: "Test" });
    
    const res = await request(app).delete(`/api/${orgId}/notifications/${notif._id}`).set("Authorization", `Bearer ${memberToken}`);
    expect(res.status).toBe(200);

    const deleted = await Notification.findById(notif._id);
    expect(deleted).toBeNull();
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get(`/api/${orgId}/notifications`);
    expect(res.status).toBe(401);
  });
});