import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler } from "./middleware/error-handler.js";
import { requestLogger } from "./middleware/logger.js";
import { authRouter } from "./routes/auth.routes.js";
import { booksRouter } from "./routes/books.routes.js";
import { healthRouter } from "./routes/health.routes.js";

export const app = express();

// Security & core middlewares
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Routes
app.use("/", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/books", booksRouter);

// Centralized error handler
app.use(errorHandler);
