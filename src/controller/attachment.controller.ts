import { type Request, type Response, type NextFunction } from "express";
import { AttachmentService } from "../service/attachment.service.js";
import fs from "fs";

const attachmentService = new AttachmentService();

export const uploadAttachment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { entityType, entityId } = req.body;

    const canAccess = await attachmentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    if (!req.file) return res.status(400).json({ success: false, message: "No file provided" });

    const attachment = await attachmentService.uploadFile(req.file, userId, organizationId, entityType, entityId);
    res.status(201).json({ success: true, data: attachment });
  } catch (error) {
    next(error);
  }
};

export const getAttachments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { entityType, entityId } = req.query;

    const canAccess = await attachmentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const attachments = await attachmentService.getAttachments({
      organization: organizationId,
      entityType: entityType as string,
      entityId: entityId as string,
    });
    res.status(200).json({ success: true, data: attachments });
  } catch (error) {
    next(error);
  }
};

export const getAttachmentById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, attachmentId } = req.params as any;
    const userId = (req as any).user?.userId;

    const canAccess = await attachmentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const attachment = await attachmentService.getAttachmentById(attachmentId);
    if (!attachment) return res.status(404).json({ success: false, message: "Attachment not found" });
    res.status(200).json({ success: true, data: attachment });
  } catch (error) {
    next(error);
  }
};

export const downloadAttachment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { filename } = req.params as any;
    
    const attachment = await AttachmentService.prototype.getAttachmentById.call(new AttachmentService(), filename);
    if (!attachment) return res.status(404).json({ success: false, message: "Attachment not found" });
    
    const filePath = attachmentService.getFilePath(attachment);
    const contentType = attachmentService.getContentType(attachment);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "File not found" });
    }
    
    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${attachment.originalName}"`);
    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

export const deleteAttachment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, attachmentId } = req.params as any;
    const userId = (req as any).user?.userId;

    const canAccess = await attachmentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const result = await attachmentService.deleteAttachment(attachmentId, userId);
    if (result === null) return res.status(404).json({ success: false, message: "Attachment not found" });
    if (result === false) return res.status(403).json({ success: false, message: "Not authorized" });
    res.status(200).json({ success: true, message: "Attachment deleted" });
  } catch (error) {
    next(error);
  }
};