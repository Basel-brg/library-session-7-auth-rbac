import { HttpError } from "../errors/http-error.js";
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

export async function listBorrows(user: AuthenticatedUser) {
    const where = user.role === "ADMIN" ? {} : { userId: user.id };
    return prisma.borrowRecord.findMany({
        where,
        select: borrowSelect,
        orderBy: { borrowedAt: "desc" },
    });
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
    return prisma.$transaction(async (tx) => {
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
}

export async function returnBorrowedBook(user: AuthenticatedUser, id: string) {
    return prisma.$transaction(async (tx) => {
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

        const updated = await tx.borrowRecord.update({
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

        return updated;
    });
}
