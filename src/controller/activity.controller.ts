import { type Request, type Response, type NextFunction } from "express";
import { ActivityService } from "../service/activity.service.js";

const activityService = new ActivityService();

export const getActivityFeed = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { actor, targetType, targetId, action, limit, offset } = req.query;

    const result = await activityService.getActivityFeed({
      organization: organizationId,
      actor: actor as string,
      targetType: targetType as string,
      targetId: targetId as string,
      action: action as string,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getRecentActivity = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
    const activity = await activityService.getRecentActivity(organizationId, limit);
    res.status(200).json({ success: true, data: activity });
  } catch (error) {
    next(error);
  }
};