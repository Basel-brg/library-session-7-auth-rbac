import { rateLimit } from "express-rate-limit";

const shouldSkipRateLimit = () =>
    process.env.NODE_ENV === "test" && process.env.ENABLE_RATE_LIMIT_IN_TEST !== "true";

export const apiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: shouldSkipRateLimit,
    message: {
        error: "Too many requests, please try again later",
    },
});

export const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: shouldSkipRateLimit,
    message: {
        error: "Too many login attempts, please try again later",
    },
});
