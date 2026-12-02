import mongoose, { Schema, Document } from "mongoose";

export type ActivityAction =
  | "comment_created"
  | "comment_updated"
  | "comment_deleted"
  | "task_created"
  | "task_updated"
  | "task_deleted"
  | "task_assigned"
  | "task_status_changed"
  | "project_created"
  | "project_updated"
  | "project_deleted"
  | "member_added"
  | "member_removed"
  | "member_role_changed"
  | "invitation_sent"
  | "invitation_accepted"
  | "mention_created";

export interface IActivity extends Document {
  action: ActivityAction;
  actor: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  targetType: "comment" | "task" | "project" | "member" | "invitation";
  targetId: mongoose.Types.ObjectId;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    action: { type: String, required: true, enum: [
      "comment_created", "comment_updated", "comment_deleted",
      "task_created", "task_updated", "task_deleted", "task_assigned", "task_status_changed",
      "project_created", "project_updated", "project_deleted",
      "member_added", "member_removed", "member_role_changed",
      "invitation_sent", "invitation_accepted",
      "mention_created"
    ]},
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    targetType: { type: String, enum: ["comment", "task", "project", "member", "invitation"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ organization: 1, createdAt: -1 });
activitySchema.index({ actor: 1, createdAt: -1 });
activitySchema.index({ targetType: 1, targetId: 1 });
activitySchema.index({ action: 1 });

export const Activity = mongoose.model<IActivity>("Activity", activitySchema);
export default Activity;