import { z } from "zod";

export const createCommentSchema = z.object({
  content: z.string().min(1).max(5000),
  taskId: z.string().optional(),
  projectId: z.string().optional(),
  parentCommentId: z.string().optional(),
});

export const updateCommentSchema = z.object({
  content: z.string().min(1).max(5000),
});