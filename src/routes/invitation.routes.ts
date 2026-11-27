
import { Router } from "express";
import { authenticate } from "../middleware/user.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createInvitationController } from "../controller/invitation.controller.js";
import { createInvitationSchema } from "../validators/invitation.validation.js";

const router = Router();

router.post(
  "/organizations/:organizationId/invitations",
  authenticate,
  validate(createInvitationSchema),
  createInvitationController
);

export default router;
