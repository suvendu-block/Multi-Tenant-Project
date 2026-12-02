import { Activity, type IActivity, type ActivityAction } from "../model/activity.model.js";

interface LogActivityInput {
  action: ActivityAction;
  actor: string;
  organization: string;
  targetType: "comment" | "task" | "project" | "member" | "invitation";
  targetId: string;
  metadata?: Record<string, any>;
}

export class ActivityService {
  async logActivity(data: LogActivityInput) {
    const activityData: any = {
      action: data.action,
      actor: data.actor,
      organization: data.organization,
      targetType: data.targetType,
      targetId: data.targetId,
    };
    if (data.metadata !== undefined) activityData.metadata = data.metadata;
    return await Activity.create(activityData);
  }

  async getActivityFeed(filters: {
    organization: string;
    actor?: string;
    targetType?: string;
    targetId?: string;
    action?: string;
    limit?: number;
    offset?: number;
  }) {
    const query: any = { organization: filters.organization };
    if (filters.actor) query.actor = filters.actor;
    if (filters.targetType) query.targetType = filters.targetType;
    if (filters.targetId) query.targetId = filters.targetId;
    if (filters.action) query.action = filters.action;

    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;

    const [items, total] = await Promise.all([
      Activity.find(query).sort({ createdAt: -1 }).skip(offset).limit(limit).populate("actor", "name email").exec(),
      Activity.countDocuments(query),
    ]);

    return { items, total, limit, offset };
  }

  async getRecentActivity(organization: string, limit = 20) {
    return await Activity.find({ organization })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("actor", "name email")
      .exec();
  }
}