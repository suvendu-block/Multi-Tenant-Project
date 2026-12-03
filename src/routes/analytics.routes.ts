import { Router } from "express";
import { authenticate } from "../middleware/user.middleware.js";
import {
  getOrganizationAnalytics,
  getUserProductivity,
  getProjectProgress,
  getDashboardSummary,
} from "../controller/analytics.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get("/:organizationId/analytics", getOrganizationAnalytics);
router.get("/:organizationId/analytics/productivity", getUserProductivity);
router.get("/:organizationId/analytics/projects", getProjectProgress);
router.get("/:organizationId/analytics/dashboard", getDashboardSummary);

export default router;