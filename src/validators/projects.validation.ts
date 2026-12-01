import { z } from "zod";

/// create schema
export const createProjectSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(100),

    description: z.string().trim().max(2000).optional(),

    status: z.enum(["pending", "active", "archived"]).optional(),
  }),
});

/// update schema
export const updateProjectSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(100).optional(),

    description: z.string().trim().max(2000).optional(),

    status: z.enum(["pending", "active", "archived"]).optional(),
  }).strict().refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  ),
});
