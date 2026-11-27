import {z} from 'zod';


/// organationMemberSchmea 

export const createOrganationMemberSchema = z.object({
    body: z.object({
        user: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid user ID"),


        organation: z.string().regex( 
            /^[0-9a-fA-F]{24}$/,
            "Invalid organization ID"
        
        ),


        role: z.enum(["Owner","Admin", "Member"]).default("Member")
    })
})




/// update organation 
export const updateOrgantionMemberRoleSchema = z.object({
    body: z.object({
        role: z.enum(["Admin", "Member"])
    }),
})