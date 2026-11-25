import {
    type Request,
    type Response,
    type NextFunction


} from 'express'



// not found 
export const notFound = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    return res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`
    })

    // next middleware
    next();
}

