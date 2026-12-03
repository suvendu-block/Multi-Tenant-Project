import mongoose, { Schema, Document } from "mongoose";

export type NotificationType =
  | "task_assigned"
  | "task_priority_changed"
  | "task_deadline_approaching"
  | "task_deadline_changed"
  | "task_status_changed"
  | "comment_created"
  | "comment_mention"
  | "comment_reply"
  | "project_created"
  | "project_updated"
  | "member_added"
  | "invitation_received"
  | "invitation_accepted";

export interface INotification extends Document {
  user: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  read: boolean;
  emailSent: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    type: { type: String, required: true, enum: [
      "task_assigned", "task_priority_changed", "task_deadline_approaching",
      "task_deadline_changed", "task_status_changed",
      "comment_created", "comment_mention", "comment_reply",
      "project_created", "project_updated",
      "member_added", "invitation_received", "invitation_accepted"
    ]},
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed },
    read: { type: Boolean, default: false },
    emailSent: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });
notificationSchema.index({ organization: 1, createdAt: -1 });
notificationSchema.index({ type: 1 });

export const Notification = mongoose.model<INotification>("Notification", notificationSchema);
export default Notification;