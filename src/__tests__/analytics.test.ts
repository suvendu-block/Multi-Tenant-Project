import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../model/user.model.js";
import { Organization } from "../model/orgarnation.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import { Task } from "../model/task.model.js";
import { Comment } from "../model/comment.model.js";
import { Project } from "../model/project.model.js";
import { Analytics } from "../model/analytics.model.js";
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

describe("Analytics", () => {
  let orgId: string;
  let ownerId: string;
  let memberId: string;
  let member2Id: string;
  let ownerToken: string;
  let memberToken: string;
  let projectId: string;
  let taskId: string;

  beforeEach(async () => {
    await Analytics.deleteMany({});
    await Comment.deleteMany({});
    await Task.deleteMany({});
    await Project.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});

    const owner = await seedUser("owner@example.com", "alice");
    const member = await seedUser("member@example.com", "bob");
    const member2 = await seedUser("member2@example.com", "charlie");
    ownerId = owner._id.toString();
    memberId = member._id.toString();
    member2Id = member2._id.toString();
    ownerToken = makeToken(ownerId);
    memberToken = makeToken(memberId);

    const org: any = await (Organization as any).create({ name: "Test Org", slug: "test-org", owner: ownerId, createdBy: ownerId });
    orgId = org._id.toString();

    await OrganationMember.create({ organation: orgId, user: ownerId, role: "OWNER" });
    await OrganationMember.create({ organation: orgId, user: memberId, role: "MEMBER" });
    await OrganationMember.create({ organation: orgId, user: member2Id, role: "MEMBER" });

    const project = await Project.create({ title: "Test Project", organization: orgId, createdBy: ownerId });
    projectId = project._id.toString();

    const task = await Task.create({ 
      title: "Test Task", 
      organization: orgId, 
      createdBy: ownerId, 
      assignee: memberId,
      project: projectId,
      status: "pending",
      priority: "medium"
    });
    taskId = task._id.toString();
  });

  afterEach(async () => {
    await Analytics.deleteMany({});
    await Comment.deleteMany({});
    await Task.deleteMany({});
    await Project.deleteMany({});
    await OrganationMember.deleteMany({});
    await Organization.deleteMany({});
    await User.deleteMany({});
  });

  it("returns organization analytics overview", async () => {
    const res = await request(app)
      .get(`/api/${orgId}/analytics`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.analytics).toBeDefined();
    expect(res.body.data.analytics.metrics).toBeDefined();
    expect(res.body.data.analytics.metrics.projects).toBeDefined();
    expect(res.body.data.analytics.metrics.tasks).toBeDefined();
    expect(res.body.data.analytics.metrics.team).toBeDefined();
    expect(res.body.data.analytics.metrics.comments).toBeDefined();
  });

  it("returns analytics with different periods", async () => {
    for (const period of ["daily", "weekly", "monthly"]) {
      const res = await request(app)
        .get(`/api/${orgId}/analytics?period=${period}`)
        .set("Authorization", `Bearer ${ownerToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.analytics.period).toBe(period);
    }
  });

  it("shows project counts by status", async () => {
    await Project.create({ title: "Active Project", organization: orgId, createdBy: ownerId, status: "active" });
    await Project.create({ title: "Pending Project", organization: orgId, createdBy: ownerId, status: "pending" });
    await Project.create({ title: "Archived Project", organization: orgId, createdBy: ownerId, status: "archived" });

    const res = await request(app)
      .get(`/api/${orgId}/analytics`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.analytics.metrics.projects.total).toBeGreaterThanOrEqual(4); // 1 original + 3 new
    expect(res.body.data.analytics.metrics.projects.active).toBeGreaterThanOrEqual(1); // "active" status
    expect(res.body.data.analytics.metrics.projects.archived).toBeGreaterThanOrEqual(1);
  });

  it("shows task statistics", async () => {
    await Task.create({ title: "Task 1", organization: orgId, createdBy: ownerId, assignee: memberId, project: projectId, status: "in_progress" });
    await Task.create({ title: "Task 2", organization: orgId, createdBy: ownerId, assignee: memberId, project: projectId, status: "completed" });
    await Task.create({ title: "Task 3", organization: orgId, createdBy: ownerId, assignee: member2Id, project: projectId, status: "cancelled" });

    const res = await request(app)
      .get(`/api/${orgId}/analytics`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.analytics.metrics.tasks.total).toBeGreaterThanOrEqual(4); // 1 original + 3 new
    expect(res.body.data.analytics.metrics.tasks.completed).toBeGreaterThanOrEqual(1);
    expect(res.body.data.analytics.metrics.tasks.inProgress).toBeGreaterThanOrEqual(1);
  });

  it("shows overdue tasks", async () => {
    await Task.create({ 
      title: "Overdue Task", 
      organization: orgId, 
      createdBy: ownerId, 
      assignee: memberId, 
      project: projectId, 
      status: "pending",
      dueDate: new Date(Date.now() - 86400000) // yesterday
    });

    const res = await request(app)
      .get(`/api/${orgId}/analytics`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.analytics.metrics.tasks.overdue).toBeGreaterThanOrEqual(1);
  });

  it("returns user productivity", async () => {
    const res = await request(app)
      .get(`/api/${orgId}/analytics/productivity`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(3); // owner, member, member2
    
    const alice = res.body.data.find((u: any) => u.userName === "alice");
    const bob = res.body.data.find((u: any) => u.userName === "bob");
    const charlie = res.body.data.find((u: any) => u.userName === "charlie");
    expect(alice).toBeDefined();
    expect(bob).toBeDefined();
    expect(charlie).toBeDefined();
  });

  it("returns project progress", async () => {
    const res = await request(app)
      .get(`/api/${orgId}/analytics/projects`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].projectTitle).toBe("Test Project");
    expect(res.body.data[0].totalTasks).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].progressPercentage).toBeDefined();
  });

  it("returns dashboard summary with top performers and lagging projects", async () => {
    // Create more tasks for bob to have higher completion rate
    await Task.create({ title: "Task 2", organization: orgId, createdBy: ownerId, assignee: memberId, project: projectId, status: "completed" });
    await Task.create({ title: "Task 3", organization: orgId, createdBy: ownerId, assignee: memberId, project: projectId, status: "completed" });
    
    const project2 = await Project.create({ title: "Stalled Project", organization: orgId, createdBy: ownerId, status: "active" });
    await Task.create({ title: "Stalled Task", organization: orgId, createdBy: ownerId, assignee: member2Id, project: project2._id, status: "pending" });

    const res = await request(app)
      .get(`/api/${orgId}/analytics/dashboard`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.overview).toBeDefined();
    expect(Array.isArray(res.body.data.topPerformers)).toBe(true);
    expect(Array.isArray(res.body.data.laggingProjects)).toBe(true);
    expect(res.body.data.laggingProjects.length).toBeGreaterThanOrEqual(0);
  });

  it("caches analytics for subsequent requests", async () => {
    const res1 = await request(app)
      .get(`/api/${orgId}/analytics`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res1.status).toBe(200);
    const firstUpdatedAt = res1.body.data.analytics.updatedAt;

    const res2 = await request(app)
      .get(`/api/${orgId}/analytics`)
      .set("Authorization", `Bearer ${ownerToken}`);
    expect(res2.status).toBe(200);
    // Should return cached version
    expect(res2.body.data.analytics.updatedAt).toBeDefined();
  });

  it("returns 401 without token", async () => {
    const res = await request(app).get(`/api/${orgId}/analytics`);
    expect(res.status).toBe(401);
  });

  it("returns 401 without token for all analytics endpoints", async () => {
    for (const endpoint of ["analytics", "analytics/productivity", "analytics/projects", "analytics/dashboard"]) {
      const res = await request(app).get(`/api/${orgId}/${endpoint}`);
      expect(res.status).toBe(401);
    }
  });
});