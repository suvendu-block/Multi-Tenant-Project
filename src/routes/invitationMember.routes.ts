import { Router } from "express";
import { getOrganizationMembersController } from "../controller/invitationMember.controller.js";
import { authenticate } from "../middleware/user.middleware.js";

const router = Router();

router.get(
  "/:organizationId/members",
  authenticate,
  getOrganizationMembersController
);

export default router;
