
import { z } from "zod";








// Create organization
export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(100),
});




// Update organization
export const updateOrganizationSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
  }),
});



// Invite organization member
export const inviteMemberSchema = z.object({
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    role: z.enum(["OWNER", "ADMIN", "MANAGER", "MEMBER"]).default("MEMBER"),
  }),
});




// Accept invitation
export const acceptInvitationSchema = z.object({
  body: z.object({
    token: z.string().min(32),
  }),
});




// Change member role
export const updateMemberRoleSchema = z.object({
  body: z.object({
    role: z.enum(["OWNER", "ADMIN", "MANAGER", "MEMBER"]),
  }),
});







// Organization ID parameter
export const organizationIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),
  }),
});




// Member ID parameter
export const memberIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),
    userId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),
  }),


});



// Invitation ID parameter
export const invitationIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),
    invitationId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid invitation ID"),
  }),
});
