import { HttpError } from "../errors/http-error.js";
import { type CacheStatus, getCache, invalidateCacheByPrefix, setCache } from "../lib/cache.js";
import type { AuthenticatedUser } from "../middleware/auth.middleware.js";
import { prisma } from "../lib/prisma.js";

const borrowSelect = {
    id: true,
    userId: true,
    bookId: true,
    status: true,
    borrowedAt: true,
    returnedAt: true,
    book: {
        select: {
            id: true,
            title: true,
            author: true,
            available: true,
        },
    },
} as const;

function getBorrowsCacheKey(user: AuthenticatedUser): string {
    return user.role === "ADMIN" ? "borrows:list:admin" : `borrows:list:user:${user.id}`;
}

export async function listBorrows(user: AuthenticatedUser): Promise<{
    borrows: Awaited<ReturnType<typeof prisma.borrowRecord.findMany>>;
    cacheStatus: CacheStatus;
}> {
    const cacheKey = getBorrowsCacheKey(user);
    const cached = getCache<Awaited<ReturnType<typeof prisma.borrowRecord.findMany>>>(cacheKey);
    if (cached !== undefined) {
        return { borrows: cached, cacheStatus: "HIT" };
    }

    const where = user.role === "ADMIN" ? {} : { userId: user.id };
    const borrows = await prisma.borrowRecord.findMany({
        where,
        select: borrowSelect,
        orderBy: { borrowedAt: "desc" },
    });

    setCache(cacheKey, borrows);
    return { borrows, cacheStatus: "MISS" };
}

export async function getBorrowById(user: AuthenticatedUser, id: string) {
    const record = await prisma.borrowRecord.findUnique({
        where: { id },
        select: borrowSelect,
    });

    if (!record) {
        throw new HttpError(404, "Borrow record not found");
    }

    if (user.role !== "ADMIN" && record.userId !== user.id) {
        throw new HttpError(403, "Forbidden: you can only access your own borrow records");
    }

    return record;
}

export async function borrowBook(userId: string, bookId: string) {
    const created = await prisma.$transaction(async (tx) => {
        const book = await tx.book.findUnique({ where: { id: bookId } });
        if (!book) {
            throw new HttpError(404, "Book not found");
        }
        if (!book.available) {
            throw new HttpError(409, "Book is currently borrowed");
        }

        await tx.book.update({
            where: { id: bookId },
            data: { available: false },
        });

        return tx.borrowRecord.create({
            data: {
                userId,
                bookId,
                status: "BORROWED",
            },
            select: borrowSelect,
        });
    });

    invalidateCacheByPrefix("borrows:");
    invalidateCacheByPrefix("books:");
    return created;
}

export async function returnBorrowedBook(user: AuthenticatedUser, id: string) {
    const updated = await prisma.$transaction(async (tx) => {
        const record = await tx.borrowRecord.findUnique({ where: { id } });
        if (!record) {
            throw new HttpError(404, "Borrow record not found");
        }

        if (user.role !== "ADMIN" && record.userId !== user.id) {
            throw new HttpError(403, "Forbidden: you can only return your own borrow records");
        }

        if (record.status === "RETURNED") {
            throw new HttpError(409, "Book has already been returned");
        }

        const res = await tx.borrowRecord.update({
            where: { id },
            data: {
                status: "RETURNED",
                returnedAt: new Date(),
            },
            select: borrowSelect,
        });

        await tx.book.update({
            where: { id: record.bookId },
            data: { available: true },
        });

        return res;
    });

    invalidateCacheByPrefix("borrows:");
    invalidateCacheByPrefix("books:");
    return updated;
}
