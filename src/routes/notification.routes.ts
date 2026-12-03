import { Router } from "express";
import { authenticate } from "../middleware/user.middleware.js";
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from "../controller/notification.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get("/:organizationId/notifications", getNotifications);
router.get("/:organizationId/notifications/unread-count", getUnreadCount);
router.post("/:organizationId/notifications/read", markAsRead);
router.post("/:organizationId/notifications/read-all", markAllAsRead);
router.delete("/:organizationId/notifications/:notificationId", deleteNotification);

export default router;