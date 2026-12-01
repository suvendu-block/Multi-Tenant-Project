import mongoose, { Schema, Document } from "mongoose";

export interface IProject extends Document {
  title: string;
  description?: string;
  status: "pending" | "active" | "archived";
  organization: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
}


/// project schema model
const projectSchema = new Schema<IProject>(
  {
    title: { 
      type: String, 
      required: true, 
      trim: true 
    },


    description: { 
      type: String, 
      trim: true 
    },


    status: { 
      type: String, 
      enum: ["pending", "active", "archived"], 
      default: "pending" 
    },


    organization: { 
      type: Schema.Types.ObjectId, 
      ref: "Organization", 
      required: true 
    },


    createdBy: { 
      type: Schema.Types.ObjectId, 
      ref: "User", 
      required: true 
    },

  },
  { timestamps: true }
);

export const Project = mongoose.model<IProject>("Project", projectSchema);
export default Project;
