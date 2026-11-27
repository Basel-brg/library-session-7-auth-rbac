import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../errors/http-error.js";
import type { Role } from "../generated/prisma/enums.js";
import { verifyAccessToken } from "../utils/jwt.js";

export type AuthenticatedUser = {
    id: string;
    email: string;
    role: Role;
};

declare global {
    namespace Express {
        interface Request {
            user?: AuthenticatedUser;
        }
    }
}

export function requireAuth(request: Request, _response: Response, next: NextFunction): void {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new HttpError(401, "Authentication required");
    }

    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
        throw new HttpError(401, "Authentication required");
    }

    try {
        const payload = verifyAccessToken(token);
        request.user = {
            id: payload.sub,
            email: payload.email,
            role: payload.role,
        };
        next();
    } catch {
        throw new HttpError(401, "Invalid or expired access token");
    }
}

export function requireRole(...allowedRoles: Role[]) {
    return (request: Request, _response: Response, next: NextFunction): void => {
        if (!request.user) {
            throw new HttpError(401, "Authentication required");
        }

        if (!allowedRoles.includes(request.user.role)) {
            throw new HttpError(403, "Forbidden: insufficient permissions");
        }

        next();
    };
}
