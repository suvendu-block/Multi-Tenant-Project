
import { Router } from "express";

import {
  register,
  login,
  getProfile,
  deleteUser,
  resetPassword,
} from "../controller/user.controller.js";

import { authenticate } from "../middleware/user.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { authLimiting as loginLimiter } from "../middleware/rateLimiting.middleware.js";

import {
  registerSchema,
  loginSchema,
  resetPasswordSchema,
} from "../validators/user.validators.js";

const router = Router();

// Public routes (no authentication needed)
// These are stateless entry points: no cookie session exists yet, so CSRF cannot apply here.
router.post("/register", validate(registerSchema), register);

router.post("/login", loginLimiter, validate(loginSchema), login);

// Protected routes (require JWT in Authorization: Bearer <token> header)
// The JWT is sent by the client in a custom header, not auto-sent by the browser,
// so these endpoints are NOT vulnerable to CSRF. No CSRF middleware is needed.
router.get("/profile", authenticate, getProfile);

// Reset password (authenticated user changes their own password)
router.post(
  "/reset-password",
  authenticate,
  validate(resetPasswordSchema),
  resetPassword
);

/// delete user  (admin only)
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  deleteUser
);

// Admin only (duplicate of delete above — same JWT auth, same CSRF reasoning)
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  deleteUser
);

export default router;
