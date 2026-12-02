import { Router } from "express";
import { authenticate } from "../middleware/user.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createCommentSchema, updateCommentSchema } from "../validators/comment.validators.js";
import {
  createComment,
  getComments,
  getCommentById,
  updateComment,
  deleteComment,
  getReplies,
} from "../controller/comment.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);

router.post("/:organizationId/comments", createComment);
router.get("/:organizationId/comments", getComments);
router.get("/:organizationId/comments/:commentId", getCommentById);
router.put("/:organizationId/comments/:commentId", validate(updateCommentSchema), updateComment);
router.delete("/:organizationId/comments/:commentId", deleteComment);
router.get("/:organizationId/comments/:commentId/replies", getReplies);

export default router;