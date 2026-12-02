import mongoose, { Schema, Document } from "mongoose";

export interface IMention extends Document {
  user: mongoose.Types.ObjectId;
  comment: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  read: boolean;
  createdAt: Date;
}

const mentionSchema = new Schema<IMention>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    comment: { type: Schema.Types.ObjectId, ref: "Comment", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

mentionSchema.index({ user: 1, read: 1 });
mentionSchema.index({ comment: 1 });

export const Mention = mongoose.model<IMention>("Mention", mentionSchema);
export default Mention;