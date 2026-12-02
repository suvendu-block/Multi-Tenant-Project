import mongoose, { Schema, Document } from "mongoose";

export interface IComment extends Document {
  content: string;
  author: mongoose.Types.ObjectId;
  task?: mongoose.Types.ObjectId;
  project?: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  mentions: mongoose.Types.ObjectId[];
  parentComment?: mongoose.Types.ObjectId;
  isEdited: boolean;
  editedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    content: { type: String, required: true, trim: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    task: { type: Schema.Types.ObjectId, ref: "Task" },
    project: { type: Schema.Types.ObjectId, ref: "Project" },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    mentions: [{ type: Schema.Types.ObjectId, ref: "User" }],
    parentComment: { type: Schema.Types.ObjectId, ref: "Comment" },
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date },
  },
  { timestamps: true }
);

commentSchema.index({ task: 1, createdAt: -1 });
commentSchema.index({ project: 1, createdAt: -1 });
commentSchema.index({ organization: 1, createdAt: -1 });
commentSchema.index({ author: 1 });

export const Comment = mongoose.model<IComment>("Comment", commentSchema);
export default Comment;