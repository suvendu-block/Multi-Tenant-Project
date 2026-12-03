import mongoose, { Schema, Document } from "mongoose";

export interface IAttachment extends Document {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  url: string;
  storagePath: string;
  uploadedBy: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  entityType: "task" | "comment" | "project";
  entityId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    storagePath: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    entityType: { type: String, enum: ["task", "comment", "project"], required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: true }
);

attachmentSchema.index({ organization: 1, entityType: 1, entityId: 1 });
attachmentSchema.index({ uploadedBy: 1 });

export const Attachment = mongoose.model<IAttachment>("Attachment", attachmentSchema);
export default Attachment;