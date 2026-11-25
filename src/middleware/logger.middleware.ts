import { type Request, type Response,type  NextFunction } from "express";



// request logger 
export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.log({
    method: req.method,
    url: req.originalUrl,
    time: new Date().toISOString(),
  });


  /// next middleware
  next();
};