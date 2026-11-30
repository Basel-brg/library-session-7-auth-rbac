import "dotenv/config";
import type { NextFunction, Request, Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "../src/errors/http-error.js";
import { clearCache, getCache, invalidateCacheByPrefix, setCache } from "../src/lib/cache.js";
import { requireAuth, requireRole } from "../src/middleware/auth.middleware.js";
import { loginSchema, registerSchema } from "../src/schemas/auth.schema.js";
import { bookIdParamSchema, createBookSchema, updateBookSchema } from "../src/schemas/book.schema.js";
import {
    hashToken,
    signAccessToken,
    signRefreshToken,
    verifyAccessToken,
    verifyRefreshToken,
} from "../src/utils/jwt.js";

describe("Unit Tests — Individual Functions & Middlewares", () => {
    beforeEach(() => {
        clearCache();
    });

    describe("JWT utilities (src/utils/jwt.ts)", () => {
        it("signs and verifies access tokens with user claims", () => {
            const token = signAccessToken({
                sub: "11111111-1111-1111-1111-111111111111",
                email: "unit@library.local",
                role: "ADMIN",
            });
            const payload = verifyAccessToken(token);
            expect(payload.sub).toBe("11111111-1111-1111-1111-111111111111");
            expect(payload.email).toBe("unit@library.local");
            expect(payload.role).toBe("ADMIN");
            expect(payload.type).toBe("access");
        });

        it("signs and verifies refresh tokens with unique jti and deterministic SHA-256 hash", () => {
            const r1 = signRefreshToken("11111111-1111-1111-1111-111111111111");
            const r2 = signRefreshToken("11111111-1111-1111-1111-111111111111");
            expect(r1.token).not.toBe(r2.token);
            expect(r1.expiresAt.getTime()).toBeGreaterThan(Date.now());

            const verified = verifyRefreshToken(r1.token);
            expect(verified.sub).toBe("11111111-1111-1111-1111-111111111111");
            expect(verified.type).toBe("refresh");

            expect(hashToken(r1.token)).toBe(hashToken(r1.token));
            expect(hashToken(r1.token)).toHaveLength(64);
        });

        it("rejects tampered or wrong-type tokens", () => {
            const access = signAccessToken({
                sub: "11111111-1111-1111-1111-111111111111",
                email: "unit@library.local",
                role: "USER",
            });
            expect(() => verifyRefreshToken(access)).toThrow();
            expect(() => verifyAccessToken("invalid.token.value")).toThrow();
        });
    });

    describe("Zod validation schemas", () => {
        it("normalizes email and validates register/login schemas", () => {
            const reg = registerSchema.parse({
                name: "  Sara  ",
                email: "  SARA@Example.COM ",
                password: "Password123",
            });
            expect(reg.name).toBe("Sara");
            expect(reg.email).toBe("sara@example.com");

            expect(() =>
                loginSchema.parse({ email: "not-an-email", password: "" })
            ).toThrow();
        });

        it("validates book create, update, and UUID param schemas", () => {
            const created = createBookSchema.parse({
                title: "Clean Code",
                author: "Robert Martin",
                genre: "Software",
            });
            expect(created.available).toBe(true);

            expect(() => updateBookSchema.parse({})).toThrow();
            expect(() => bookIdParamSchema.parse({ id: "not-a-uuid" })).toThrow();
        });
    });

    describe("Cache helpers (src/lib/cache.ts)", () => {
        it("sets, gets, and invalidates keys by prefix", () => {
            setCache("books:list", [{ id: "1" }]);
            setCache("borrows:list:user:1", [{ id: "b1" }]);
            setCache("borrows:list:admin", [{ id: "b1" }]);

            expect(getCache("books:list")).toEqual([{ id: "1" }]);

            const deleted = invalidateCacheByPrefix("borrows:");
            expect(deleted).toBe(2);
            expect(getCache("borrows:list:user:1")).toBeUndefined();
            expect(getCache("borrows:list:admin")).toBeUndefined();
            expect(getCache("books:list")).toEqual([{ id: "1" }]);
        });
    });

    describe("Auth & RBAC middlewares (src/middleware/auth.middleware.ts)", () => {
        it("attaches user to request on valid Bearer token and rejects missing header", () => {
            const token = signAccessToken({
                sub: "22222222-2222-2222-2222-222222222222",
                email: "member@library.local",
                role: "USER",
            });

            const req = { headers: { authorization: `Bearer ${token}` } } as Request;
            const res = {} as Response;
            const next = vi.fn() as unknown as NextFunction;

            requireAuth(req, res, next);
            expect(req.user).toEqual({
                id: "22222222-2222-2222-2222-222222222222",
                email: "member@library.local",
                role: "USER",
            });
            expect(next).toHaveBeenCalledOnce();

            const guestReq = { headers: {} } as Request;
            expect(() => requireAuth(guestReq, res, next)).toThrow(HttpError);
        });

        it("enforces allowed roles in requireRole", () => {
            const adminOnly = requireRole("ADMIN");
            const res = {} as Response;
            const next = vi.fn() as unknown as NextFunction;

            const userReq = { user: { id: "1", email: "u@l.com", role: "USER" } } as Request;
            expect(() => adminOnly(userReq, res, next)).toThrow("Forbidden: insufficient permissions");

            const adminReq = { user: { id: "2", email: "a@l.com", role: "ADMIN" } } as Request;
            adminOnly(adminReq, res, next);
            expect(next).toHaveBeenCalledOnce();
        });
    });
});
