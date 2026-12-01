import { Router } from "express";
import { authenticate } from "../middleware/user.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createProjectSchema, updateProjectSchema } from "../validators/projects.validation.js";
import {
  createProject,
  getOrganizationProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from "../controller/projects.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get("/", getOrganizationProjects);
router.post("/", validate(createProjectSchema), createProject);
router.get("/:projectId", getProjectById);
router.put("/:projectId", validate(updateProjectSchema), updateProject);
router.delete("/:projectId", deleteProject);

export default router;
