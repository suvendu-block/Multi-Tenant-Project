import { z } from "zod";
import type { Request, Response, NextFunction } from "express";




// zod validate
export const validate = (schema: z.ZodTypeAny) => {
    return (
        req: Request,
        Res: Response,
        next: NextFunction,
    ) => {
        const result = schema.safeParse(req.body);

        // no result 
        if (!result.success) {
            return Res.status(400).json({
                   success : false,
                   errors: result.error.issues
            })
        }


        // validate
        req.body = result.data;


        /// next middleware
        next();
    }
} 

