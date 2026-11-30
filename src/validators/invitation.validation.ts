import { z } from 'zod';

/// crate invitation
export const createInvitationSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Invalid email adress")
        .toLowerCase(),

    role: z
        .enum(["Owner", "Admin", "Manager", "Member"])
        .transform((v) => v.toUpperCase())
        .default("Member")
})

/// accepts invatation
export const acceptInvatationSchema = z.object({
    params: z.object({
        token: z.string().min(32, "Invalid Invation token")
    })
})

//rejects invation 
export const rejectInvatationSchema = z.object({
    params: z.object({
        token: z.string().min(32,"Invalid Invitation token")
    })
})

/// cancel invation
export const cancelInvalitionSchema = z.object({
    params: z.object({
        organationId : z
            .string()
           .regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),

        invitationId : z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "Invalid invitation ID"),
    })
})

/// resend invitation 
export const resendInvationSchema = z.object({
    params: z.object({
        organationId : z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),
    }),
    invitationId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid invitation ID"),
})

/////Get invitations
export const getInvitationsSchema = z.object({
  params: z.object({
    organizationId: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid organization ID"),
  }),
});
