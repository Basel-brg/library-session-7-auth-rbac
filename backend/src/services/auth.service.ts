import bcrypt from "bcryptjs";
import { HttpError } from "../errors/http-error.js";
import type { Role } from "../generated/prisma/enums.js";
import { prisma } from "../lib/prisma.js";
import type { LoginInput, RegisterInput } from "../schemas/auth.schema.js";
import {
    hashToken,
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken,
} from "../utils/jwt.js";

export type SafeUser = {
    id: string;
    name: string;
    email: string;
    role: Role;
    createdAt: Date;
};

export type AuthTokensResult = {
    user: SafeUser;
    accessToken: string;
    refreshToken: string;
};

const safeUserSelect = {
    id: true,
    name: true,
    email: true,
    role: true,
    createdAt: true,
} as const;

async function issueTokensForUser(user: SafeUser): Promise<AuthTokensResult> {
    const accessToken = signAccessToken({
        sub: user.id,
        email: user.email,
        role: user.role,
    });
    const { token: refreshToken, expiresAt } = signRefreshToken(user.id);

    await prisma.refreshToken.create({
        data: {
            tokenHash: hashToken(refreshToken),
            userId: user.id,
            expiresAt,
        },
    });

    return { user, accessToken, refreshToken };
}

export async function registerUser(input: RegisterInput): Promise<AuthTokensResult> {
    const existing = await prisma.user.findUnique({
        where: { email: input.email },
        select: { id: true },
    });

    if (existing) {
        throw new HttpError(409, "Email already registered");
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.create({
        data: {
            name: input.name,
            email: input.email,
            passwordHash,
            role: "USER",
        },
        select: safeUserSelect,
    });

    return issueTokensForUser(user);
}

export async function loginUser(input: LoginInput): Promise<AuthTokensResult> {
    const user = await prisma.user.findUnique({
        where: { email: input.email },
        select: {
            ...safeUserSelect,
            passwordHash: true,
        },
    });

    if (!user) {
        throw new HttpError(401, "Invalid email or password");
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
        throw new HttpError(401, "Invalid email or password");
    }

    const { passwordHash: _ignored, ...safeUser } = user;
    return issueTokensForUser(safeUser);
}

export async function refreshSession(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    let payload: { sub: string };
    try {
        payload = verifyRefreshToken(refreshToken);
    } catch {
        throw new HttpError(401, "Invalid or expired refresh token");
    }

    const tokenHash = hashToken(refreshToken);
    const storedToken = await prisma.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: { select: safeUserSelect } },
    });

    if (!storedToken || storedToken.revokedAt !== null || storedToken.expiresAt <= new Date()) {
        throw new HttpError(401, "Invalid or expired refresh token");
    }

    if (storedToken.userId !== payload.sub) {
        throw new HttpError(401, "Invalid or expired refresh token");
    }

    // Rotate refresh token: revoke the old one and issue a fresh pair
    await prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date() },
    });

    const tokens = await issueTokensForUser(storedToken.user);
    return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
    };
}

export async function logoutUser(refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken);
    await prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
    });
}

export async function getCurrentUser(userId: string): Promise<SafeUser> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: safeUserSelect,
    });
    if (!user) {
        throw new HttpError(404, "User not found");
    }
    return user;
}
