import { Router } from "express";
import { createOrganization } from "../controller/organation.controller.js";
import { authenticate } from "../middleware/user.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createOrganizationSchema } from "../validators/organation.validators.js";

const router = Router();

router.post(
  "/",
  authenticate,
  validate(createOrganizationSchema),
  createOrganization
);

export default router;
