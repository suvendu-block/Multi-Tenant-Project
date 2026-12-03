import { type Request, type Response, type NextFunction } from "express";
import { cacheService } from "../service/cache.service.js";

export function cacheMiddleware(ttlSeconds = 60, keyGenerator?: (req: Request) => string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== "GET") {
      return next();
    }

    const key = keyGenerator ? keyGenerator(req) : `cache:${req.originalUrl}:${JSON.stringify(req.query)}`;

    try {
      const cached = await cacheService.get(key);
      if (cached) {
        res.setHeader("X-Cache", "HIT");
        return res.status(200).json(cached);
      }
    } catch (error) {
      console.error("[Cache] Middleware error:", error);
    }

    const originalJson = res.json.bind(res);
    res.json = (body: any) => {
      if (res.statusCode === 200) {
        cacheService.set(key, body, ttlSeconds).catch((err) => {
          console.error("[Cache] Set error:", err);
        });
      }
      res.setHeader("X-Cache", "MISS");
      return originalJson(body);
    };

    next();
  };
}

export function invalidateCache(pattern: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await cacheService.delPattern(pattern);
    } catch (error) {
      console.error("[Cache] Invalidate error:", error);
    }
    next();
  };
}