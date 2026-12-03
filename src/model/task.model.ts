import mongoose, { Schema, Document } from "mongoose";




//// typescirpt
export interface ITask extends Document {
  title: string;
  description?: string;
  status: "pending" | "in_progress" | "completed" | "cancelled";
  priority: "low" | "medium" | "high";
  dueDate?: Date;
  assignee?: mongoose.Types.ObjectId;
  project?: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}


//// task schema
const taskSchema = new Schema<ITask>(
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
      enum: ["pending", "in_progress", "completed", "cancelled"], 
      default: "pending" 
    },

    priority: { 
      type: String, 
      enum: ["low", "medium", "high"], 
      default: "medium" 
    },

    dueDate: { 
      type: Date 
    },


    assignee: { 
      type: Schema.Types.ObjectId, 
      ref: "User" 
    },

    project: { 
      type: Schema.Types.ObjectId, 
      ref: "Project" 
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


/// create and export task model
export const Task = mongoose.model<ITask>("Task", taskSchema);
export default Task;