import { Notification, type INotification, type NotificationType } from "../model/notification.model.js";
import User from "../model/user.model.js";
import { emailService } from "./email.service.js";

interface CreateNotificationInput {
  userId: string;
  organizationId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  sendEmail?: boolean;
}

interface NotificationFilters {
  userId?: string | undefined;
  organizationId?: string | undefined;
  read?: boolean | undefined;
  type?: string | undefined;
  limit?: number | undefined;
  offset?: number | undefined;
}

export class NotificationService {
  async createNotification(input: CreateNotificationInput) {
    const notificationData: any = {
      user: input.userId,
      organization: input.organizationId,
      type: input.type,
      title: input.title,
      message: input.message,
    };
    if (input.data !== undefined) notificationData.data = input.data;

    const notification = await Notification.create(notificationData);

    if (input.sendEmail !== false) {
      await this.sendEmailIfNeeded(input.userId, input.type, input.title, input.message);
    }

    return notification;
  }

  async createBulkNotifications(inputs: CreateNotificationInput[]) {
    const notifications = await Notification.insertMany(
      inputs.map(i => ({
        user: i.userId,
        organization: i.organizationId,
        type: i.type,
        title: i.title,
        message: i.message,
        data: i.data,
      }))
    );

    for (const input of inputs) {
      if (input.sendEmail !== false) {
        await this.sendEmailIfNeeded(input.userId, input.type, input.title, input.message);
      }
    }

    return notifications;
  }

  async getNotifications(filters: NotificationFilters) {
    const query: any = {};
    if (filters.userId) query.user = filters.userId;
    if (filters.organizationId) query.organization = filters.organizationId;
    if (filters.read !== undefined) query.read = filters.read;
    if (filters.type) query.type = filters.type;

    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;

    const [items, total] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(offset).limit(limit).exec(),
      Notification.countDocuments(query),
    ]);

    return { items, total, limit, offset };
  }

  async getUnreadCount(userId: string, organizationId?: string) {
    const query: any = { user: userId, read: false };
    if (organizationId) query.organization = organizationId;
    return await Notification.countDocuments(query);
  }

  async markAsRead(notificationIds: string[], userId: string) {
    return await Notification.updateMany(
      { _id: { $in: notificationIds }, user: userId },
      { $set: { read: true } }
    ).exec();
  }

  async markAllAsRead(userId: string, organizationId?: string) {
    const query: any = { user: userId, read: false };
    if (organizationId) query.organization = organizationId;
    return await Notification.updateMany(query, { $set: { read: true } }).exec();
  }

  async deleteNotification(notificationId: string, userId: string) {
    return await Notification.findOneAndDelete({ _id: notificationId, user: userId });
  }

  private async sendEmailIfNeeded(userId: string, type: NotificationType, title: string, message: string) {
    const user = await User.findById(userId).select("email name").exec();
    if (!user?.email) return;

    const actionUrl = this.getActionUrl(type);
    await emailService.sendNotificationEmail(user.email, user.name || "User", type, title, message, actionUrl);

    await Notification.updateMany(
      { user: userId, title, message, emailSent: false },
      { $set: { emailSent: true } }
    ).exec();
  }

  private getActionUrl(type: NotificationType): string | undefined {
    const baseUrl = process.env.CLIENT_URL || "";
    const urls: Record<string, string> = {
      task_assigned: "/tasks",
      task_priority_changed: "/tasks",
      task_deadline_approaching: "/tasks",
      task_deadline_changed: "/tasks",
      task_status_changed: "/tasks",
      comment_created: "/comments",
      comment_mention: "/comments",
      comment_reply: "/comments",
      project_created: "/projects",
      project_updated: "/projects",
      member_added: "/organization/members",
      invitation_received: "/invitations",
      invitation_accepted: "/invitations",
    };
    const path = urls[type];
    return path ? `${baseUrl}${path}` : undefined;
  }
}