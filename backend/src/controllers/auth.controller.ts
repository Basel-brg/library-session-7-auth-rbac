import type { CookieOptions, Request, Response } from "express";
import { HttpError } from "../errors/http-error.js";
import {
    loginSchema,
    refreshTokenSchema,
    registerSchema,
} from "../schemas/auth.schema.js";
import {
    getCurrentUser,
    loginUser,
    logoutUser,
    refreshSession,
    registerUser,
} from "../services/auth.service.js";

const REFRESH_COOKIE_NAME = "refreshToken";

function getRefreshCookieOptions(): CookieOptions {
    const isProduction = process.env.NODE_ENV === "production";
    return {
        httpOnly: true,
        sameSite: isProduction ? "none" : "lax",
        secure: isProduction,
        path: "/api/auth",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    };
}

function setRefreshTokenCookie(response: Response, token: string): void {
    response.cookie(REFRESH_COOKIE_NAME, token, getRefreshCookieOptions());
}

function extractRefreshToken(request: Request): string {
    const cookieToken =
        typeof request.cookies?.[REFRESH_COOKIE_NAME] === "string"
            ? request.cookies[REFRESH_COOKIE_NAME]
            : undefined;
    const body = refreshTokenSchema.parse(request.body ?? {});
    const token = cookieToken || body.refreshToken;
    if (!token) {
        throw new HttpError(400, "Refresh token is required");
    }
    return token;
}

export async function register(request: Request, response: Response): Promise<void> {
    const input = registerSchema.parse(request.body);
    const result = await registerUser(input);
    setRefreshTokenCookie(response, result.refreshToken);
    response.status(201).json(result);
}

export async function login(request: Request, response: Response): Promise<void> {
    const input = loginSchema.parse(request.body);
    const result = await loginUser(input);
    setRefreshTokenCookie(response, result.refreshToken);
    response.json(result);
}

export async function refresh(request: Request, response: Response): Promise<void> {
    const refreshToken = extractRefreshToken(request);
    const tokens = await refreshSession(refreshToken);
    setRefreshTokenCookie(response, tokens.refreshToken);
    response.json(tokens);
}

export async function logout(request: Request, response: Response): Promise<void> {
    const refreshToken = extractRefreshToken(request);
    await logoutUser(refreshToken);
    response.clearCookie(REFRESH_COOKIE_NAME, {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/auth",
    });
    response.json({ loggedOut: true });
}

export async function me(request: Request, response: Response): Promise<void> {
    if (!request.user) {
        throw new HttpError(401, "Authentication required");
    }
    const user = await getCurrentUser(request.user.id);
    response.json({ user });
}
