import { Router } from "express";
import { authenticate } from "../middleware/user.middleware.js";
import { getActivityFeed, getRecentActivity } from "../controller/activity.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get("/:organizationId/activity", getActivityFeed);
router.get("/:organizationId/activity/recent", getRecentActivity);

export default router;