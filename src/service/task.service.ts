import Task, { type ITask } from "../model/task.model.js";

type TaskStatus = ITask["status"];
type TaskPriority = ITask["priority"];



/// input types
interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: Date;
  assignee?: string;
  project?: string;
  organization: string;
  createdBy: string;
}



// update task input type
interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: Date;
  assignee?: string;
}



/// task service class
export class TaskService {
  async getAllTasks(organizationId: string) {
    return await Task.find({ organization: organizationId }).sort({ createdAt: -1 });
  }


  // get task by id service
  async getTaskById(id: string) {
    return await Task.findById(id);
  }


  /// create task service
  async createTask(data: CreateTaskInput) {
    return await Task.create({
      title: data.title,
      ...(data.description === undefined ? {} : { description: data.description }),
      status: data.status ?? "pending",
      priority: data.priority ?? "medium",
      ...(data.dueDate === undefined ? {} : { dueDate: data.dueDate }),
      ...(data.assignee === undefined ? {} : { assignee: data.assignee }),
      ...(data.project === undefined ? {} : { project: data.project }),
      organization: data.organization,
      createdBy: data.createdBy,
    });
  }



  /// update task service
  async updateTask(id: string, data: UpdateTaskInput) {
    return await Task.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
  }



  /// delete task service
  async deleteTask(id: string): Promise<boolean> {
    const deleted = await Task.findByIdAndDelete(id);
    return deleted !== null;
  }
}