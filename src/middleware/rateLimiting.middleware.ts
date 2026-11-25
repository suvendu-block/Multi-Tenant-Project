import rateLimit from "express-rate-limit";







/// global rate limiting for avo
export const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requet , try again later.",

    },
});



// auth rateLimiting
export const authLimiting = rateLimit({
    windowMs: 15* 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login atemps, try again latters"
    }

});