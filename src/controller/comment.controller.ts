import { type Request, type Response, type NextFunction } from "express";
import { Comment } from "../model/comment.model.js";
import { CommentService } from "../service/comment.service.js";

const commentService = new CommentService();

export const createComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { content, taskId, projectId, parentCommentId } = req.body;

    const canAccess = await commentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const mentions = extractMentions(content);
    const comment = await commentService.createComment({
      content,
      author: userId,
      taskId,
      projectId,
      organization: organizationId,
      parentCommentId,
      mentions,
    });
    res.status(201).json({ success: true, data: comment });
  } catch (error) {
    next(error);
  }
};

export const getComments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { taskId, projectId } = req.query;

    const canAccess = await commentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const comments = await commentService.getComments({
      organization: organizationId,
      taskId: taskId as string,
      projectId: projectId as string,
    });
    res.status(200).json({ success: true, data: comments });
  } catch (error) {
    next(error);
  }
};

export const getCommentById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, commentId } = req.params as any;
    const userId = (req as any).user?.userId;

    const canAccess = await commentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const comment = await commentService.getCommentById(commentId);
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found" });
    res.status(200).json({ success: true, data: comment });
  } catch (error) {
    next(error);
  }
};

export const updateComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, commentId } = req.params as any;
    const userId = (req as any).user?.userId;
    const { content } = req.body;

    const canAccess = await commentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const mentions = extractMentions(content);
    const comment = await Comment.findByIdAndUpdate(
      commentId,
      { content, isEdited: true, editedAt: new Date(), mentions },
      { new: true, runValidators: true }
    ).populate("author", "name email").populate("mentions", "name email");
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found" });
    const authorId = typeof comment.author === "object" ? comment.author._id.toString() : comment.author.toString();
    if (authorId !== userId) return res.status(403).json({ success: false, message: "Not authorized" });
    res.status(200).json({ success: true, data: comment });
  } catch (error) {
    next(error);
  }
};

export const deleteComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, commentId } = req.params as any;
    const userId = (req as any).user?.userId;

    const canAccess = await commentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found" });
    const authorId2 = typeof comment.author === "object" ? comment.author._id.toString() : comment.author.toString();
    if (authorId2 !== userId) return res.status(403).json({ success: false, message: "Not authorized" });

    await Comment.findByIdAndDelete(commentId);
    res.status(200).json({ success: true, message: "Comment deleted" });
  } catch (error) {
    next(error);
  }
};

export const getReplies = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { organizationId, commentId } = req.params as any;
    const userId = (req as any).user?.userId;

    const canAccess = await commentService.checkOrgAccess(userId, organizationId);
    if (!canAccess) return res.status(403).json({ success: false, message: "Not a member of this organization" });

    const replies = await commentService.getReplies(commentId);
    res.status(200).json({ success: true, data: replies });
  } catch (error) {
    next(error);
  }
};

function extractMentions(text: string): string[] {
  const mentions = text.match(/@(\w+)/g);
  return mentions ? mentions.map(m => m.slice(1)) : [];
}