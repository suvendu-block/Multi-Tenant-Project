import type { Request, Response, NextFunction } from "express";
import JWT from "jsonwebtoken";

// Extend Express Request so middlewares/routes can access the authenticated user
declare module "express" {
  interface Request {
    user?: { userId: string; role?: string };
  }
}



// authenticate
export const authenticate = (
    req: Request,
    res: Response,
    next: NextFunction
) => {


    try {
        
        const authHeader = req.headers.authorization;


        // if no auth header
        if (!authHeader?.startsWith("Bearer")) {
            return res.status(401).json({
                message: "Authentication required",
            })
        }


        // token 

        const token = authHeader.split(" ")[1];

        // if no token
        if (!token) {
            return res.status(401).json({
                message: "Authentication required",
            });
        }


        // decode token 
        const decode = JWT.verify(
            token,
            process.env.JWT_SECRET!
        )


        // invalid token
        if (typeof decode === "string" || !("userId" in decode)) {
            return res.status(401).json({
                message: "Invalid token payload",
            })
        }


        const decoded = decode as unknown as { userId: string; role?: string };

        req.user = {
          userId: String(decoded.userId),
          ...(decoded.role ? { role: decoded.role } : {}),
        };


        // next middleware
        next();
    } catch (error: any) {
        return res.status(401).json({
            message: "Invalid or expired token",
            error
        })
    }
}