import { type Request, type Response, type NextFunction } from "express";



/// user and admin 
type role = "user" | "admin";




/// authorize

export const authorize = (...roles: role[]) => {
    return (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {

        // unauthorize user
        if (!req.user) {
            return res.status(401).json({
                message: "Unauthorized"
            });
        };



        if (!roles.includes(req.user.role as role)) {
            return res.status(403).json({
                message: "Permission denied"
            });
        };



        // auth middleware
        next();
        


    }
}