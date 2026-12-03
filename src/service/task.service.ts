import Task, { type ITask } from "../model/task.model.js";
import { NotificationService } from "./notification.service.js";

type TaskStatus = ITask["status"];
type TaskPriority = ITask["priority"];

interface CreateTaskInput {
  title: string;
  description?: string | undefined;
  status?: TaskStatus | undefined;
  priority?: TaskPriority | undefined;
  dueDate?: Date | undefined;
  assignee?: string | undefined;
  project?: string | undefined;
  organization: string;
  createdBy: string;
}

interface UpdateTaskInput {
  title?: string | undefined;
  description?: string | undefined;
  status?: TaskStatus | undefined;
  priority?: TaskPriority | undefined;
  dueDate?: Date | undefined;
  assignee?: string | undefined;
}

export class TaskService {
  private notificationService = new NotificationService();

  async getAllTasks(organizationId: string) {
    return await Task.find({ organization: organizationId }).sort({ createdAt: -1 });
  }

  async getTaskById(id: string) {
    return await Task.findById(id);
  }

  async createTask(data: CreateTaskInput) {
    const task = await Task.create({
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

    if (data.assignee && data.assignee !== data.createdBy) {
      await this.notificationService.createNotification({
        userId: data.assignee,
        organizationId: data.organization,
        type: "task_assigned",
        title: "New Task Assigned",
        message: `You have been assigned to task "${data.title}"`,
        data: { taskId: task._id.toString() },
      });
    }

    return task;
  }

  async updateTask(id: string, data: UpdateTaskInput) {
    const oldTask = await Task.findById(id);
    if (!oldTask) return null;

    const updatedTask = await Task.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true });
    if (!updatedTask) return null;

    const assigneeId = (updatedTask.assignee || oldTask.assignee)?.toString();
    const isAssigneeDifferent = assigneeId && assigneeId !== data.assignee;

    if (data.assignee && data.assignee !== oldTask.assignee?.toString()) {
      await this.notificationService.createNotification({
        userId: data.assignee,
        organizationId: updatedTask.organization.toString(),
        type: "task_assigned",
        title: "Task Assigned",
        message: `You have been assigned to task "${updatedTask.title}"`,
        data: { taskId: updatedTask._id.toString() },
      });
    }

    if (data.priority && data.priority !== oldTask.priority && assigneeId) {
      await this.notificationService.createNotification({
        userId: assigneeId,
        organizationId: updatedTask.organization.toString(),
        type: "task_priority_changed",
        title: "Task Priority Changed",
        message: `Priority of task "${updatedTask.title}" changed from ${oldTask.priority} to ${data.priority}`,
        data: { taskId: updatedTask._id.toString(), oldPriority: oldTask.priority, newPriority: data.priority },
      });
    }

    if (data.dueDate && oldTask.dueDate && new Date(data.dueDate).getTime() !== oldTask.dueDate.getTime() && assigneeId) {
      await this.notificationService.createNotification({
        userId: assigneeId,
        organizationId: updatedTask.organization.toString(),
        type: "task_deadline_changed",
        title: "Task Deadline Changed",
        message: `Deadline for task "${updatedTask.title}" has been updated`,
        data: { taskId: updatedTask._id.toString(), newDeadline: data.dueDate },
      });
    }

    if (data.status && data.status !== oldTask.status && assigneeId) {
      await this.notificationService.createNotification({
        userId: assigneeId,
        organizationId: updatedTask.organization.toString(),
        type: "task_status_changed",
        title: "Task Status Updated",
        message: `Status of task "${updatedTask.title}" changed from ${oldTask.status} to ${data.status}`,
        data: { taskId: updatedTask._id.toString(), oldStatus: oldTask.status, newStatus: data.status },
      });
    }

    return updatedTask;
  }

  async deleteTask(id: string): Promise<boolean> {
    const deleted = await Task.findByIdAndDelete(id);
    return deleted !== null;
  }
}