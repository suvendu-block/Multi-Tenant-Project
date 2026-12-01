import { type Request, type Response, type NextFunction } from "express";
import { Task } from "../model/task.model.js";
import { OrganationMember } from "../model/organation-member.model.js";



//// get member role
async function getMemberRole(organizationId: string, userId: string): Promise<string | null> {
  const m = await OrganationMember.findOne({ organation: organizationId, user: userId });
  return m ? m.role : null;
}

const MANAGE_ROLES = ["OWNER", "ADMIN", "MANAGER"];
const CREATE_ROLES = ["OWNER", "ADMIN", "MANAGER", "MEMBER"];







/// create task service
export const createTask = async (req: Request, res: Response, next: NextFunction) => {

  try {

    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const role = await getMemberRole(organizationId, userId);

    /// check if user has permission to create task
    if (!role || !CREATE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const { title, description, status, priority, dueDate, assignee, project } = req.body;

    const task = await Task.create({
      title,
      description,
      status: status || "pending",
      priority: priority || "medium",
      ...(dueDate ? { dueDate: new Date(dueDate) } : {}),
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



//// get organization tasks service
export const getOrganizationTasks = async (req: Request, res: Response, next: NextFunction) => {

  try {
    const { organizationId } = req.params as any;

    const tasks = await Task.find({ organization: organizationId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: tasks });

  } catch (error) {
    next(error);
  }
};




/// get task by id service
export const getTaskById = async (req: Request, res: Response, next: NextFunction) => {

  try {

    const { organizationId, taskId } = req.params as any;
    const task = await Task.findOne({ _id: taskId, organization: organizationId });

    if (!task) return res.status(404).json({ success: false, message: "Task not found" });

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};



//// update task service
export const updateTask = async (req: Request, res: Response, next: NextFunction) => {

  try {
    const { organizationId, taskId } = req.params as any;

    const userId = (req as any).user?.userId;

    const role = await getMemberRole(organizationId, userId);

    /// check if user has permission to update task
    if (!role || !MANAGE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const { title, description, status, priority, dueDate, assignee } = req.body;
    /// update task
    const task = await Task.findOneAndUpdate(
      { _id: taskId, organization: organizationId },
      { title, description, status, priority, ...(dueDate ? { dueDate: new Date(dueDate) } : {}), assignee },
      { new: true }
    );

    /// check if task exists
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};






//// delete task service
export const deleteTask = async (req: Request, res: Response, next: NextFunction) => {
  try {

    const { organizationId, taskId } = req.params as any;

    const userId = (req as any).user?.userId;

    const role = await getMemberRole(organizationId, userId);

    /// check if user has permission to delete task
    if (!role || !MANAGE_ROLES.includes(role)) {
      return res.status(403).json({ success: false, message: "Permission denied" });
    }

    const task = await Task.findOneAndDelete({ _id: taskId, organization: organizationId });

    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.status(200).json({ success: true, message: "Task deleted" });
    
  } catch (error) {
    next(error);
  }
};