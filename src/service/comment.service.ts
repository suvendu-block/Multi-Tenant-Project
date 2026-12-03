import Comment, { type IComment } from "../model/comment.model.js";
import { OrganationMember } from "../model/organation-member.model.js";
import User from "../model/user.model.js";
import { MentionService } from "./mention.service.js";
import { ActivityService } from "./activity.service.js";
import { NotificationService } from "./notification.service.js";

function extractMentions(text: string): string[] {
  const mentions = text.match(/@(\w+)/g);
  return mentions ? mentions.map(m => m.slice(1)) : [];
}

interface CreateCommentInput {
  content: string;
  author: string;
  taskId?: string;
  projectId?: string;
  organization: string;
  parentCommentId?: string;
  mentions?: string[];
}

interface UpdateCommentInput {
  content: string;
}

export class CommentService {
  private mentionService = new MentionService();
  private activityService = new ActivityService();
  private notificationService = new NotificationService();

  async getComments(filters: { taskId?: string; projectId?: string; organization: string }) {
    const query: any = { organization: filters.organization };
    if (filters.taskId) query.task = filters.taskId;
    if (filters.projectId) query.project = filters.projectId;
    const q = Comment.find(query).sort({ createdAt: 1 });
    q.populate("author", "name email");
    q.populate("mentions", "name email");
    return await q.exec();
  }

  async getCommentById(id: string) {
    const q = Comment.findById(id);
    q.populate("author", "name email");
    q.populate("mentions", "name email");
    return await q.exec();
  }

  async createComment(data: CreateCommentInput) {
    let mentionUserIds: string[] = [];
    if (data.mentions && data.mentions.length > 0) {
      const users = await User.find({ name: { $in: data.mentions } }).select("_id").exec();
      mentionUserIds = users.map((u: any) => u._id.toString());
    }

    const commentData: any = {
      content: data.content,
      author: data.author,
      organization: data.organization,
      mentions: mentionUserIds,
    };
    if (data.taskId) commentData.task = data.taskId;
    if (data.projectId) commentData.project = data.projectId;
    if (data.parentCommentId) commentData.parentComment = data.parentCommentId;

    const comment = await Comment.create(commentData);

    if (data.mentions && data.mentions.length > 0) {
      await this.mentionService.createMentions({
        commentId: comment._id.toString(),
        organizationId: data.organization,
        mentionedUsernames: data.mentions,
      });

      const mentionedUsers = await User.find({ name: { $in: data.mentions } }).select("_id").exec();
      for (const mentionedUser of mentionedUsers) {
        if (mentionedUser._id.toString() !== data.author) {
          await this.notificationService.createNotification({
            userId: mentionedUser._id.toString(),
            organizationId: data.organization,
            type: "comment_mention",
            title: "You were mentioned",
            message: `You were mentioned in a comment`,
            data: { commentId: comment._id.toString(), taskId: data.taskId, projectId: data.projectId },
          });
        }
      }
    }

    if (data.parentCommentId) {
      const parentComment = await Comment.findById(data.parentCommentId);
      if (parentComment && parentComment.author.toString() !== data.author) {
        await this.notificationService.createNotification({
          userId: parentComment.author.toString(),
          organizationId: data.organization,
          type: "comment_reply",
          title: "New reply to your comment",
          message: `Someone replied to your comment`,
          data: { commentId: comment._id.toString(), parentCommentId: data.parentCommentId },
        });
      }
    }

    if (data.taskId) {
      const task = await (await import("../model/task.model.js")).Task.findById(data.taskId);
      if (task && task.assignee && task.assignee.toString() !== data.author) {
        await this.notificationService.createNotification({
          userId: task.assignee.toString(),
          organizationId: data.organization,
          type: "comment_created",
          title: "New comment on your task",
          message: `New comment on task "${task.title}"`,
          data: { commentId: comment._id.toString(), taskId: data.taskId },
        });
      }
    }

    await this.activityService.logActivity({
      action: "comment_created",
      actor: data.author,
      organization: data.organization,
      targetType: "comment",
      targetId: comment._id.toString(),
      metadata: { taskId: data.taskId, projectId: data.projectId, parentCommentId: data.parentCommentId },
    });

    const q = Comment.findById(comment._id);
    q.populate("author", "name email");
    q.populate("mentions", "name email");
    return await q.exec();
  }

  async updateComment(id: string, userId: string, data: UpdateCommentInput) {
    const comment = await Comment.findById(id);
    if (!comment) return null;
    if (comment.author.toString() !== userId) throw new Error("NOT_AUTHORIZED");
    
    const mentions = extractMentions(data.content);
    if (mentions.length > 0) {
      const users = await User.find({ name: { $in: mentions } }).select("_id").exec();
      comment.mentions = users.map((u: any) => u._id.toString());
      
      await this.mentionService.createMentions({
        commentId: comment._id.toString(),
        organizationId: comment.organization.toString(),
        mentionedUsernames: mentions,
      });

      for (const mentionedUser of users) {
        if (mentionedUser._id.toString() !== userId) {
          await this.notificationService.createNotification({
            userId: mentionedUser._id.toString(),
            organizationId: comment.organization.toString(),
            type: "comment_mention",
            title: "You were mentioned",
            message: `You were mentioned in an updated comment`,
            data: { commentId: comment._id.toString() },
          });
        }
      }
    }

    comment.content = data.content;
    comment.isEdited = true;
    comment.editedAt = new Date();
    await comment.save();

    await this.activityService.logActivity({
      action: "comment_updated",
      actor: userId,
      organization: comment.organization.toString(),
      targetType: "comment",
      targetId: comment._id.toString(),
    });

    const q = Comment.findById(comment._id);
    q.populate("author", "name email");
    q.populate("mentions", "name email");
    return await q.exec();
  }

  async deleteComment(id: string, userId: string) {
    const comment = await Comment.findById(id);
    if (!comment) return false;
    if (comment.author.toString() !== userId) return false;
    const orgId = comment.organization.toString();
    await Comment.findByIdAndDelete(id);

    await this.activityService.logActivity({
      action: "comment_deleted",
      actor: userId,
      organization: orgId,
      targetType: "comment",
      targetId: id,
    });
    return true;
  }

  async getReplies(parentCommentId: string) {
    const q = Comment.find({ parentComment: parentCommentId }).sort({ createdAt: 1 });
    q.populate("author", "name email");
    q.populate("mentions", "name email");
    return await q.exec();
  }

  async checkOrgAccess(userId: string, organizationId: string): Promise<boolean> {
    const member = await OrganationMember.findOne({ organation: organizationId, user: userId });
    return !!member;
  }
}