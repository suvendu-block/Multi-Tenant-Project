import { Router } from "express";
import multer from "multer";
import { authenticate } from "../middleware/user.middleware.js";
import {
  uploadAttachment,
  getAttachments,
  getAttachmentById,
  downloadAttachment,
  deleteAttachment,
} from "../controller/attachment.controller.js";

const router = Router({ mergeParams: true });

const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticate);

router.post("/:organizationId/attachments", upload.single("file"), uploadAttachment);
router.get("/:organizationId/attachments", getAttachments);
router.get("/:organizationId/attachments/:attachmentId", getAttachmentById);
router.get("/attachments/:filename/download", downloadAttachment);
router.delete("/:organizationId/attachments/:attachmentId", deleteAttachment);

export default router;