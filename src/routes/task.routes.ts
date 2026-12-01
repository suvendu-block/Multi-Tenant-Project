import { Router } from "express";
import { authenticate } from "../middleware/user.middleware.js";
import {
  createTask,
  getOrganizationTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from "../controller/task.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);


/// task routes
router.post("/:organizationId/tasks", createTask);
router.get("/:organizationId/tasks", getOrganizationTasks);
router.get("/:organizationId/tasks/:taskId", getTaskById);
router.put("/:organizationId/tasks/:taskId", updateTask);
router.delete("/:organizationId/tasks/:taskId", deleteTask);

export default router;