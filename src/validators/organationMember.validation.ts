
import { z } from "zod";





// MongoDB ObjectId validation
const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");





// Get all organization members
export const getOrganizationMembersSchema = z.object({
  params: z.object({
    organizationId: objectIdSchema,
  }),
});






// Get a specific member
export const getOrganizationMemberSchema = z.object({
  params: z.object({
    organizationId: objectIdSchema,
    memberId: objectIdSchema,
  }),
});






// Update member role
export const updateMemberRoleSchema = z.object({
  params: z.object({
    organizationId: objectIdSchema,
    memberId: objectIdSchema,
  }),

  body: z.object({
    role: z.enum(["ADMIN", "MEMBER"], {
      message: "Role must be ADMIN or MEMBER",
    }),
  }),
});






// Remove a member
export const removeOrganizationMemberSchema = z.object({
  params: z.object({
    organizationId: objectIdSchema,
    memberId: objectIdSchema,
  }),
});






// Leave organization
export const leaveOrganizationSchema = z.object({
  params: z.object({
    organizationId: objectIdSchema,
  }),
});
