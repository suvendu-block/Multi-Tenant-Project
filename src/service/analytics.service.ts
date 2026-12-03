import { Project } from "../model/project.model.js";
import { Task } from "../model/task.model.js";
import { Comment } from "../model/comment.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import User from "../model/user.model.js";
import { Analytics, type IAnalytics } from "../model/analytics.model.js";
import mongoose from "mongoose";

interface TimeRange {
  start: Date;
  end: Date;
}

interface UserProductivity {
  userId: string;
  userName: string;
  tasksAssigned: number;
  tasksCompleted: number;
  tasksInProgress: number;
  commentsCreated: number;
  mentionsReceived: number;
  completionRate: number;
}

interface ProjectProgress {
  projectId: string;
  projectTitle: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  progressPercentage: number;
  assignees: { userId: string; userName: string; taskCount: number }[];
}

interface AnalyticsResult {
  analytics: IAnalytics | null;
  userProductivity: UserProductivity[];
  projectProgress: ProjectProgress[];
}

export class AnalyticsService {
  private getTimeRange(period: "daily" | "weekly" | "monthly", date = new Date()): TimeRange {
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    
    const start = new Date(date);
    if (period === "daily") {
      start.setHours(0, 0, 0, 0);
    } else if (period === "weekly") {
      start.setDate(start.getDate() - start.getDay());
      start.setHours(0, 0, 0, 0);
    } else if (period === "monthly") {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    }
    
    return { start, end };
  }

  async getOrganizationAnalytics(
    organizationId: string,
    period: "daily" | "weekly" | "monthly" = "weekly"
  ): Promise<AnalyticsResult> {
    const { start, end } = this.getTimeRange(period);
    
    const cached = await Analytics.findOne({
      organization: organizationId,
      period,
      date: { $gte: start, $lte: end },
    }).sort({ date: -1 }).exec();
    
    if (cached) return { analytics: cached, userProductivity: [], projectProgress: [] };

    return await this.computeAndCacheAnalytics(organizationId, period, start, end);
  }

  async computeAndCacheAnalytics(
    organizationId: string,
    period: "daily" | "weekly" | "monthly",
    start: Date,
    end: Date
  ): Promise<AnalyticsResult> {
    const [
      projectStats,
      taskStats,
      teamStats,
      commentStats,
      userProductivity,
      projectProgress,
    ] = await Promise.all([
      this.getProjectStats(organizationId),
      this.getTaskStats(organizationId, start, end),
      this.getTeamStats(organizationId, start, end),
      this.getCommentStats(organizationId, start, end),
      this.getUserProductivity(organizationId, start, end),
      this.getProjectProgress(organizationId),
    ]);

    const metrics = {
      projects: projectStats,
      tasks: taskStats,
      team: teamStats,
      comments: commentStats,
    };

    const analytics = await Analytics.findOneAndUpdate(
      { organization: organizationId, period, date: { $gte: start, $lte: end } },
      { $set: { metrics }, $setOnInsert: { organization: organizationId, period, date: start } },
      { upsert: true, new: true, runValidators: true }
    ).exec();

    return { analytics, userProductivity, projectProgress };
  }

  private async getProjectStats(organizationId: string) {
    const [total, active, pending, archived] = await Promise.all([
      Project.countDocuments({ organization: organizationId }),
      Project.countDocuments({ organization: organizationId, status: "active" }),
      Project.countDocuments({ organization: organizationId, status: "pending" }),
      Project.countDocuments({ organization: organizationId, status: "archived" }),
    ]);

    const completionRate = total > 0 ? ((total - pending - active) / total) * 100 : 0;

    return { total, active, completed: total - pending - active, archived, pending, completionRate: Math.round(completionRate * 100) / 100 };
  }

  private async getTaskStats(organizationId: string, start: Date, end: Date) {
    const now = new Date();
    
    const [total, completed, inProgress, pending] = await Promise.all([
      Task.countDocuments({ organization: organizationId, createdAt: { $gte: start, $lte: end } }),
      Task.countDocuments({ organization: organizationId, status: "completed", createdAt: { $gte: start, $lte: end } }),
      Task.countDocuments({ organization: organizationId, status: "in_progress", createdAt: { $gte: start, $lte: end } }),
      Task.countDocuments({ organization: organizationId, status: "pending", createdAt: { $gte: start, $lte: end } }),
    ]);

    const overdue = await Task.countDocuments({
      organization: organizationId,
      status: { $nin: ["completed", "cancelled"] },
      dueDate: { $lt: now },
    });

    const completionRate = total > 0 ? (completed / total) * 100 : 0;

    const completedTasks = await Task.find({
      organization: organizationId,
      status: "completed",
      createdAt: { $gte: start, $lte: end },
    }).select("createdAt updatedAt").exec();

    let avgCompletionTime = 0;
    if (completedTasks.length > 0) {
      const totalHours = completedTasks.reduce((sum, task) => {
        const created = new Date(task.createdAt).getTime();
        const updated = new Date(task.updatedAt).getTime();
        return sum + (updated - created) / (1000 * 60 * 60);
      }, 0);
      avgCompletionTime = Math.round((totalHours / completedTasks.length) * 100) / 100;
    }

    return {
      total,
      completed,
      inProgress,
      pending,
      overdue,
      completionRate: Math.round(completionRate * 100) / 100,
      avgCompletionTime,
    };
  }

  private async getTeamStats(organizationId: string, start: Date, end: Date) {
    const members = await OrganationMember.find({ organation: organizationId }).exec();
    const totalMembers = members.length;
    
    const memberIds = members.map(m => m.user.toString());
    
    const [tasksInPeriod, commentsInPeriod] = await Promise.all([
      Task.countDocuments({ organization: organizationId, assignee: { $in: memberIds }, createdAt: { $gte: start, $lte: end } }),
      Comment.countDocuments({ organization: organizationId, author: { $in: memberIds }, createdAt: { $gte: start, $lte: end } }),
    ]);

    const activeMembersData = await Task.aggregate([
      { $match: { organization: new mongoose.Types.ObjectId(organizationId), status: "completed", createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: "$assignee" } },
    ]);
    
    const activeMemberIds = new Set(activeMembersData.map(d => d._id?.toString()));
    const commentAuthors = await Comment.distinct("author", { organization: organizationId, createdAt: { $gte: start, $lte: end } });
    commentAuthors.forEach(id => activeMemberIds.add(id.toString()));

    const activeMembers = activeMemberIds.size;
    const tasksPerMember = totalMembers > 0 ? Math.round((tasksInPeriod / totalMembers) * 100) / 100 : 0;
    const commentsPerMember = totalMembers > 0 ? Math.round((commentsInPeriod / totalMembers) * 100) / 100 : 0;

    return { totalMembers, activeMembers, tasksPerMember, commentsPerMember };
  }

  private async getCommentStats(organizationId: string, start: Date, end: Date) {
    const [total, mentions, replies] = await Promise.all([
      Comment.countDocuments({ organization: organizationId, createdAt: { $gte: start, $lte: end } }),
      Comment.countDocuments({ organization: organizationId, mentions: { $ne: [] }, createdAt: { $gte: start, $lte: end } }),
      Comment.countDocuments({ organization: organizationId, parentComment: { $exists: true, $ne: null }, createdAt: { $gte: start, $lte: end } }),
    ]);

    return { total, mentions, replies };
  }

  async getUserProductivity(organizationId: string, start: Date, end: Date): Promise<UserProductivity[]> {
    const members = await OrganationMember.find({ organation: organizationId }).populate("user", "name email").exec();
    const memberIds = members.map(m => m.user._id.toString());
    
    if (memberIds.length === 0) return [];

    const [
      tasksAssigned,
      tasksCompleted,
      tasksInProgress,
      commentsCreated,
      mentionsReceived,
    ] = await Promise.all([
      Task.aggregate([
        { $match: { organization: new mongoose.Types.ObjectId(organizationId), assignee: { $in: memberIds }, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: "$assignee", count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { organization: new mongoose.Types.ObjectId(organizationId), assignee: { $in: memberIds }, status: "completed", createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: "$assignee", count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { organization: new mongoose.Types.ObjectId(organizationId), assignee: { $in: memberIds }, status: "in_progress", createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: "$assignee", count: { $sum: 1 } } },
      ]),
      Comment.aggregate([
        { $match: { organization: new mongoose.Types.ObjectId(organizationId), author: { $in: memberIds }, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: "$author", count: { $sum: 1 } } },
      ]),
      Comment.aggregate([
        { $match: { organization: new mongoose.Types.ObjectId(organizationId), mentions: { $in: memberIds }, createdAt: { $gte: start, $lte: end } } },
        { $unwind: "$mentions" },
        { $match: { mentions: { $in: memberIds } } },
        { $group: { _id: "$mentions", count: { $sum: 1 } } },
      ]),
    ]);

    const statsMap = new Map<string, Record<string, number>>();
    
    const addStats = (data: { _id: string; count: number }[], field: string) => {
      data.forEach(d => {
        if (!statsMap.has(d._id.toString())) statsMap.set(d._id.toString(), {});
        statsMap.get(d._id.toString())![field] = d.count;
      });
    };

    addStats(tasksAssigned, "tasksAssigned");
    addStats(tasksCompleted, "tasksCompleted");
    addStats(tasksInProgress, "tasksInProgress");
    addStats(commentsCreated, "commentsCreated");
    addStats(mentionsReceived, "mentionsReceived");

    return members.map(member => {
      const userId = member.user._id.toString();
      const stats = statsMap.get(userId) || {};
      const assigned = stats.tasksAssigned || 0;
      const completed = stats.tasksCompleted || 0;
      const completionRate = assigned > 0 ? Math.round((completed / assigned) * 10000) / 100 : 0;
      
      return {
        userId,
        userName: (member.user as any).name || "Unknown",
        tasksAssigned: assigned,
        tasksCompleted: completed,
        tasksInProgress: stats.tasksInProgress || 0,
        commentsCreated: stats.commentsCreated || 0,
        mentionsReceived: stats.mentionsReceived || 0,
        completionRate,
      };
    });
  }

  async getProjectProgress(organizationId: string): Promise<ProjectProgress[]> {
    const projects = await Project.find({ organization: organizationId, status: { $ne: "archived" } }).exec();
    if (projects.length === 0) return [];

    const projectIds = projects.map(p => p._id);
    
    const tasksData = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: "$project", total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } }, inProgress: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } }, pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } } } },
    ]);

    const assigneeData = await Task.aggregate([
      { $match: { project: { $in: projectIds }, assignee: { $exists: true, $ne: null } } },
      { $group: { _id: { project: "$project", assignee: "$assignee" }, count: { $sum: 1 } } },
    ]);

    const assigneeMap = new Map<string, { userId: string; userName: string; taskCount: number }[]>();
    const assigneeIds = [...new Set(assigneeData.map(d => d._id.assignee.toString()))];
    const users = await User.find({ _id: { $in: assigneeIds } }).select("name").exec();
    const userNameMap = new Map(users.map(u => [u._id.toString(), u.name]));

    assigneeData.forEach(d => {
      const projectId = d._id.project.toString();
      if (!assigneeMap.has(projectId)) assigneeMap.set(projectId, []);
      assigneeMap.get(projectId)!.push({
        userId: d._id.assignee.toString(),
        userName: userNameMap.get(d._id.assignee.toString()) || "Unknown",
        taskCount: d.count,
      });
    });

    return projects.map(project => {
      const taskStats = tasksData.find(t => t._id.toString() === project._id.toString()) || { total: 0, completed: 0, inProgress: 0, pending: 0 };
      const progressPercentage = taskStats.total > 0 ? Math.round((taskStats.completed / taskStats.total) * 10000) / 100 : 0;
      
      return {
        projectId: project._id.toString(),
        projectTitle: project.title,
        totalTasks: taskStats.total,
        completedTasks: taskStats.completed,
        inProgressTasks: taskStats.inProgress,
        pendingTasks: taskStats.pending,
        progressPercentage,
        assignees: assigneeMap.get(project._id.toString()) || [],
      };
    });
  }

  async getDashboardSummary(organizationId: string) {
    const { analytics, userProductivity, projectProgress } = await this.getOrganizationAnalytics(organizationId, "weekly");
    
    const topPerformers = userProductivity
      .sort((a: UserProductivity, b: UserProductivity) => b.completionRate - a.completionRate)
      .slice(0, 5);
    
    const laggingProjects = projectProgress
      .filter((p: ProjectProgress) => p.progressPercentage < 50 && p.totalTasks > 0)
      .sort((a: ProjectProgress, b: ProjectProgress) => a.progressPercentage - b.progressPercentage)
      .slice(0, 5);

    return {
      overview: analytics?.metrics,
      topPerformers,
      laggingProjects,
      lastUpdated: analytics?.updatedAt,
    };
  }
}