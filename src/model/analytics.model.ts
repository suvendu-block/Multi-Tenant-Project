import mongoose, { Schema, Document } from "mongoose";

export interface IAnalytics extends Document {
  organization: mongoose.Types.ObjectId;
  period: "daily" | "weekly" | "monthly";
  date: Date;
  metrics: {
    projects: {
      total: number;
      active: number;
      completed: number;
      archived: number;
      completionRate: number;
    };
    tasks: {
      total: number;
      completed: number;
      inProgress: number;
      pending: number;
      overdue: number;
      completionRate: number;
      avgCompletionTime: number; // in hours
    };
    team: {
      totalMembers: number;
      activeMembers: number;
      tasksPerMember: number;
      commentsPerMember: number;
    };
    comments: {
      total: number;
      mentions: number;
      replies: number;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

const analyticsSchema = new Schema<IAnalytics>(
  {
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    period: { type: String, enum: ["daily", "weekly", "monthly"], required: true },
    date: { type: Date, required: true },
    metrics: {
      projects: {
        total: { type: Number, default: 0 },
        active: { type: Number, default: 0 },
        completed: { type: Number, default: 0 },
        archived: { type: Number, default: 0 },
        completionRate: { type: Number, default: 0 },
      },
      tasks: {
        total: { type: Number, default: 0 },
        completed: { type: Number, default: 0 },
        inProgress: { type: Number, default: 0 },
        pending: { type: Number, default: 0 },
        overdue: { type: Number, default: 0 },
        completionRate: { type: Number, default: 0 },
        avgCompletionTime: { type: Number, default: 0 },
      },
      team: {
        totalMembers: { type: Number, default: 0 },
        activeMembers: { type: Number, default: 0 },
        tasksPerMember: { type: Number, default: 0 },
        commentsPerMember: { type: Number, default: 0 },
      },
      comments: {
        total: { type: Number, default: 0 },
        mentions: { type: Number, default: 0 },
        replies: { type: Number, default: 0 },
      },
    },
  },
  { timestamps: true }
);

analyticsSchema.index({ organization: 1, period: 1, date: -1 }, { unique: true });

export const Analytics = mongoose.model<IAnalytics>("Analytics", analyticsSchema);
export default Analytics;