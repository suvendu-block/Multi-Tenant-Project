import { Router } from "express";
import { authenticate } from "../middleware/user.middleware.js";
import { getMyMentions, markMentionsAsRead, getUnreadMentionCount } from "../controller/mention.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get("/:organizationId/mentions", getMyMentions);
router.get("/:organizationId/mentions/unread-count", getUnreadMentionCount);
router.post("/:organizationId/mentions/read", markMentionsAsRead);

export default router;