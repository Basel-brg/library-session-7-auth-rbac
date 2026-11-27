import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { HttpError } from "../errors/http-error.js";

export function errorHandler(
    error: unknown,
    _request: Request,
    response: Response,
    _next: NextFunction
): void {
    if (error instanceof HttpError) {
        console.warn(`[${new Date().toISOString()}] [ERROR_HANDLER] status=${error.statusCode} message="${error.message}"`);
        response.status(error.statusCode).json({
            error: error.message,
        });
        return;
    }

    if (error instanceof z.ZodError) {
        console.warn(`[${new Date().toISOString()}] [ERROR_HANDLER] status=400 message="Validation failed" issues=${error.issues.length}`);
        response.status(400).json({
            error: "Validation failed",
            issues: error.issues,
        });
        return;
    }

    if (error instanceof SyntaxError && "body" in error) {
        console.warn(`[${new Date().toISOString()}] [ERROR_HANDLER] status=400 message="Invalid JSON payload"`);
        response.status(400).json({
            error: "Invalid JSON payload",
        });
        return;
    }

    console.error(`[${new Date().toISOString()}] [ERROR_HANDLER] status=500 Unhandled error:`, error);
    response.status(500).json({
        error: "Internal server error",
    });
}
