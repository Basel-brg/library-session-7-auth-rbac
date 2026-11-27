import type { NextFunction, Request, Response } from "express";

export function requestLogger(request: Request, response: Response, next: NextFunction): void {
    const startTime = Date.now();
    response.on("finish", () => {
        const durationMs = Date.now() - startTime;
        console.log(
            `[${new Date().toISOString()}] ${request.method} ${request.originalUrl} ${response.statusCode} - ${durationMs}ms`
        );
    });
    next();
}
