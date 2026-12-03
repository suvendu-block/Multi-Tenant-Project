import { type Request, type Response, type NextFunction } from "express";
import { Task } from "../model/task.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import { TaskService } from "../service/task.service.js";

const taskService = new TaskService();

async function getMemberRole(organizationId: string, userId: string): Promise<string | null> {
  const m = await OrganationMember.findOne({ organation: organizationId, user: userId });
  return m ? m.role : null;
}

const MANAGE_ROLES = ["OWNER", "ADMIN", "MANAGER"];
const CREATE_ROLES = ["OWNER", "ADMIN", "MANAGER", "MEMBER"];

export const createTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const role = await getMemberRole(organizationId, userId);

    if (!role || !CREATE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const { title, description, status, priority, dueDate, assignee, project } = req.body;

    const task = await taskService.createTask({
      title,
      description,
      status,
      priority,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      assignee,
      project,
      organization: organizationId,
      createdBy: userId,
    });
    res.status(201).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

export const getOrganizationTasks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const tasks = await taskService.getAllTasks(organizationId);
    res.status(200).json({ success: true, data: tasks });
  } catch (error) {
    next(error);
  }
};

export const getTaskById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, taskId } = req.params as any;
    const task = await taskService.getTaskById(taskId);
    if (!task || task.organization.toString() !== organizationId) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }
    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, taskId } = req.params as any;
    const userId = (req as any).user?.userId;
    const role = await getMemberRole(organizationId, userId);

    if (!role || !MANAGE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const { title, description, status, priority, dueDate, assignee } = req.body;
    const task = await taskService.updateTask(taskId, {
      title,
      description,
      status,
      priority,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      assignee,
    });

    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, taskId } = req.params as any;
    const userId = (req as any).user?.userId;
    const role = await getMemberRole(organizationId, userId);

    if (!role || !MANAGE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const deleted = await taskService.deleteTask(taskId);
    if (!deleted) return res.status(404).json({ success: false, message: "Task not found" });
    res.status(200).json({ success: true, message: "Task deleted" });
  } catch (error) {
    next(error);
  }
};