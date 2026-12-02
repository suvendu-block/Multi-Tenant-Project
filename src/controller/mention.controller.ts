import { type Request, type Response, type NextFunction } from "express";
import { MentionService } from "../service/mention.service.js";

const mentionService = new MentionService();

export const getMyMentions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { unreadOnly } = req.query;

    const mentions = await mentionService.getMentionsForUser(userId, organizationId, unreadOnly === "true");
    res.status(200).json({ success: true, data: mentions });
  } catch (error) {
    next(error);
  }
};

export const markMentionsAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { mentionIds } = req.body;

    await mentionService.markAsRead(mentionIds, userId);
    res.status(200).json({ success: true, message: "Mentions marked as read" });
  } catch (error) {
    next(error);
  }
};

export const getUnreadMentionCount = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const count = await mentionService.getUnreadCount(userId, organizationId);
    res.status(200).json({ success: true, data: { count } });
  } catch (error) {
    next(error);
  }
};