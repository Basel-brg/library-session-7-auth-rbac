import crypto from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import type { Role } from "../generated/prisma/enums.js";

export type AccessTokenPayload = {
    sub: string;
    email: string;
    role: Role;
    type: "access";
};

export type RefreshTokenPayload = {
    sub: string;
    jti: string;
    type: "refresh";
};

function getRequiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

export function signAccessToken(payload: Omit<AccessTokenPayload, "type">): string {
    const secret = getRequiredEnv("JWT_ACCESS_SECRET");
    const expiresIn = (process.env.JWT_ACCESS_EXPIRES_IN ?? "15m") as SignOptions["expiresIn"];
    return jwt.sign({ ...payload, type: "access" }, secret, { expiresIn });
}

export function signRefreshToken(userId: string): { token: string; expiresAt: Date } {
    const secret = getRequiredEnv("JWT_REFRESH_SECRET");
    const expiresIn = (process.env.JWT_REFRESH_EXPIRES_IN ?? "7d") as SignOptions["expiresIn"];
    const jti = crypto.randomUUID();
    const token = jwt.sign({ sub: userId, jti, type: "refresh" }, secret, { expiresIn });

    const decoded = jwt.decode(token) as { exp?: number } | null;
    const expiresAt = decoded?.exp
        ? new Date(decoded.exp * 1000)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    return { token, expiresAt };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
    const secret = getRequiredEnv("JWT_ACCESS_SECRET");
    const decoded = jwt.verify(token, secret) as AccessTokenPayload;
    if (decoded.type !== "access" || !decoded.sub || !decoded.role) {
        throw new Error("Invalid access token payload");
    }
    return decoded;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
    const secret = getRequiredEnv("JWT_REFRESH_SECRET");
    const decoded = jwt.verify(token, secret) as RefreshTokenPayload;
    if (decoded.type !== "refresh" || !decoded.sub || !decoded.jti) {
        throw new Error("Invalid refresh token payload");
    }
    return decoded;
}

export function hashToken(token: string): string {
    return crypto.createHash("sha256").update(token).digest("hex");
}
