import mongoose, { Schema, Document } from "mongoose";








/// type interface
export interface IInvitation extends Document {
  organizationId: mongoose.Types.ObjectId;
  email: string;
  role: "owner" | "admin" | "manager" | "member";
  tokenHash: string;
  invitedBy: mongoose.Types.ObjectId;
  expiresAt: Date;
  acceptedAt: Date | null;
}



/// schema 
const invitationSchema = new Schema<IInvitation>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },


    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },



    role: {
      type: String,
      enum: ["owner", "admin", "manager", "member"],
      default: "member",
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },

    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },


    expiresAt: {
      type: Date,
      required: true,
    },


    acceptedAt: {
      type: Date,
      default: null,
    },

  },

  { timestamps: true }
);


// indexing 
invitationSchema.index({ organizationId: 1, email: 1 });



export const Invitation = mongoose.model<IInvitation>(
  "Invitation",
  invitationSchema
);