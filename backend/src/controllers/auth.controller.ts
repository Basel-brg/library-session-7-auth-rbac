import type { Request, Response } from "express";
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

export async function register(request: Request, response: Response): Promise<void> {
    const input = registerSchema.parse(request.body);
    const result = await registerUser(input);
    response.status(201).json(result);
}

export async function login(request: Request, response: Response): Promise<void> {
    const input = loginSchema.parse(request.body);
    const result = await loginUser(input);
    response.json(result);
}

export async function refresh(request: Request, response: Response): Promise<void> {
    const { refreshToken } = refreshTokenSchema.parse(request.body);
    const tokens = await refreshSession(refreshToken);
    response.json(tokens);
}

export async function logout(request: Request, response: Response): Promise<void> {
    const { refreshToken } = refreshTokenSchema.parse(request.body);
    await logoutUser(refreshToken);
    response.json({ loggedOut: true });
}

export async function me(request: Request, response: Response): Promise<void> {
    if (!request.user) {
        throw new HttpError(401, "Authentication required");
    }
    const user = await getCurrentUser(request.user.id);
    response.json({ user });
}
