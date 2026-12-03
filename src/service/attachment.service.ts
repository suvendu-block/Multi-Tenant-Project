import { Attachment, type IAttachment } from "../model/attachment.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import fs from "fs";
import path from "path";

interface CreateAttachmentInput {
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  storagePath: string;
  uploadedBy: string;
  organization: string;
  entityType: "task" | "comment" | "project";
  entityId: string;
}

export class AttachmentService {
  private uploadDir = path.join(process.cwd(), "uploads");

  async uploadFile(file: Express.Multer.File, userId: string, organizationId: string, entityType: "task" | "comment" | "project", entityId: string) {
    const filename = `${Date.now()}-${file.originalname}`;
    const storagePath = path.join(this.uploadDir, filename);
    
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
    
    fs.writeFileSync(storagePath, file.buffer);
    
    const attachment = await Attachment.create({
      filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      url: `/api/attachments/${filename}/download`,
      storagePath,
      uploadedBy: userId,
      organization: organizationId,
      entityType,
      entityId,
    });

    return attachment;
  }

  async getAttachments(filters: { organization: string; entityType?: string; entityId?: string; uploadedBy?: string }) {
    const query: any = { organization: filters.organization };
    if (filters.entityType) query.entityType = filters.entityType;
    if (filters.entityId) query.entityId = filters.entityId;
    if (filters.uploadedBy) query.uploadedBy = filters.uploadedBy;
    
    return await Attachment.find(query).sort({ createdAt: -1 }).populate("uploadedBy", "name email").exec();
  }

  async getAttachmentById(id: string) {
    return await Attachment.findById(id).populate("uploadedBy", "name email").exec();
  }

  async deleteAttachment(id: string, userId: string) {
    const attachment = await Attachment.findById(id);
    if (!attachment) return null;
    if (attachment.uploadedBy.toString() !== userId) return false;
    
    try {
      fs.unlinkSync(attachment.storagePath);
    } catch (error) {
      console.error("Failed to delete file:", error);
    }
    
    await Attachment.findByIdAndDelete(id);
    return true;
  }

  async checkOrgAccess(userId: string, organizationId: string): Promise<boolean> {
    const member = await OrganationMember.findOne({ organation: organizationId, user: userId });
    return !!member;
  }

  getFilePath(attachment: IAttachment): string {
    return attachment.storagePath;
  }

  getContentType(attachment: IAttachment): string {
    return attachment.mimetype;
  }
}