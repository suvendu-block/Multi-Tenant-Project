import { type Request, type Response, type NextFunction } from "express";
import { NotificationService } from "../service/notification.service.js";

const notificationService = new NotificationService();

export const getNotifications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { read, type, limit, offset } = req.query;

    const readValue = read === "true" ? true : read === "false" ? false : undefined;

    const result = await notificationService.getNotifications({
      userId,
      organizationId,
      read: readValue,
      type: type as string,
      limit: limit ? parseInt(limit as string) : 50,
      offset: offset ? parseInt(offset as string) : 0,
    });
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const count = await notificationService.getUnreadCount(userId, organizationId);
    res.status(200).json({ success: true, data: { count } });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.userId;
    const { notificationIds } = req.body;

    await notificationService.markAsRead(notificationIds, userId);
    res.status(200).json({ success: true, message: "Notifications marked as read" });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;

    await notificationService.markAllAsRead(userId, organizationId);
    res.status(200).json({ success: true, message: "All notifications marked as read" });
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, notificationId } = req.params as any;
    const userId = (req as any).user?.userId;

    await notificationService.deleteNotification(notificationId, userId);
    res.status(200).json({ success: true, message: "Notification deleted" });
  } catch (error) {
    next(error);
  }
};