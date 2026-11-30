import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { HttpError } from "./errors/http-error.js";
import { errorHandler } from "./middleware/error-handler.js";
import { requestLogger } from "./middleware/logger.js";
import { apiRateLimiter } from "./middleware/rate-limit.middleware.js";
import { authRouter } from "./routes/auth.routes.js";
import { booksRouter } from "./routes/books.routes.js";
import { borrowRouter } from "./routes/borrow.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { uploadRouter } from "./routes/upload.routes.js";

function getAllowedOrigins(): string[] {
    const defaults = [
        "http://localhost:3000",
        "http://localhost:3001",
        "https://library-books-basel.web.app",
        "https://library-books-basel.firebaseapp.com",
    ];
    const raw = process.env.CORS_ORIGINS ?? "";
    const configured = raw
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
    return Array.from(new Set([...defaults, ...configured]));
}

export const app = express();

// Trust reverse proxy (Render / Cloudflare) for rate limiting and secure cookies
app.set("trust proxy", 1);

// Security & core middlewares
app.disable("x-powered-by");
app.use(helmet());
app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) {
                return callback(null, true);
            }
            if (getAllowedOrigins().includes(origin)) {
                return callback(null, true);
            }
            callback(new HttpError(403, "Origin not allowed by CORS"));
        },
        credentials: true,
    })
);
app.use(cookieParser());
app.use(express.json({ limit: "16kb" }));
app.use(requestLogger);

// Routes
app.use("/", healthRouter);
app.use("/api", apiRateLimiter);
app.use("/api/auth", authRouter);
app.use("/api/books", booksRouter);
app.use("/api/borrows", borrowRouter);
app.use("/api/uploads", uploadRouter);

// Centralized error handler
app.use(errorHandler);
