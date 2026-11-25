
import { z } from "zod";



// Reusable validation fields
const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(50, "Name cannot exceed 50 characters");


/// email schema 
const emailSchema = z
  .string()
  .trim()
  .email("Invalid email address")
  .max(254, "Email is too long")
  .transform((email) => email.toLowerCase());


  /// password schema
const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password cannot exceed 128 characters");



// Register validation
export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();


  
// Login validation
export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(1, "Password is required")
      .max(128, "Invalid password"),
  })
  .strict();
