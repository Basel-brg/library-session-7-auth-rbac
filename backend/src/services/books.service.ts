import { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../errors/http-error.js";
import { type CacheStatus, getCache, invalidateCacheByPrefix, setCache } from "../lib/cache.js";
import { prisma } from "../lib/prisma.js";
import type { Book, CreateBookInput, UpdateBookInput } from "../schemas/book.schema.js";

const BOOKS_LIST_CACHE_KEY = "books:list";

const bookSelect = {
    id: true,
    title: true,
    author: true,
    genre: true,
    available: true,
} satisfies Prisma.BookSelect;

function isRecordNotFoundError(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}

export async function getAllBooks(): Promise<{ books: Book[]; cacheStatus: CacheStatus }> {
    const cached = getCache<Book[]>(BOOKS_LIST_CACHE_KEY);
    if (cached !== undefined) {
        console.log(`[${new Date().toISOString()}] [BOOKS_SERVICE] LIST_BOOKS cache=HIT count=${cached.length}`);
        return { books: cached, cacheStatus: "HIT" };
    }

    const books = await prisma.book.findMany({
        select: bookSelect,
        orderBy: { createdAt: "asc" },
    });
    setCache(BOOKS_LIST_CACHE_KEY, books);
    console.log(`[${new Date().toISOString()}] [BOOKS_SERVICE] LIST_BOOKS cache=MISS count=${books.length}`);
    return { books, cacheStatus: "MISS" };
}

export async function getBookById(id: string): Promise<Book> {
    const book = await prisma.book.findUnique({
        where: { id },
        select: bookSelect,
    });
    if (!book) {
        console.warn(`[${new Date().toISOString()}] [BOOKS_SERVICE] GET_BOOK_NOT_FOUND id=${id}`);
        throw new HttpError(404, "Book not found");
    }
    console.log(`[${new Date().toISOString()}] [BOOKS_SERVICE] GET_BOOK id=${book.id} title="${book.title}"`);
    return book;
}

export async function createNewBook(input: CreateBookInput): Promise<Book> {
    const created = await prisma.book.create({
        data: input,
        select: bookSelect,
    });
    invalidateCacheByPrefix("books:");
    console.log(
        `[${new Date().toISOString()}] [BOOKS_SERVICE] CREATE_BOOK id=${created.id} title="${created.title}" available=${created.available}`
    );
    return created;
}

export async function updateExistingBook(id: string, input: UpdateBookInput): Promise<Book> {
    try {
        const updated = await prisma.book.update({
            where: { id },
            data: input,
            select: bookSelect,
        });
        invalidateCacheByPrefix("books:");
        console.log(
            `[${new Date().toISOString()}] [BOOKS_SERVICE] UPDATE_BOOK id=${updated.id} fields=${Object.keys(input).join(",")}`
        );
        return updated;
    } catch (error) {
        if (isRecordNotFoundError(error)) {
            console.warn(`[${new Date().toISOString()}] [BOOKS_SERVICE] UPDATE_BOOK_NOT_FOUND id=${id}`);
            throw new HttpError(404, "Book not found");
        }
        throw error;
    }
}

export async function removeBook(id: string): Promise<void> {
    try {
        await prisma.book.delete({
            where: { id },
        });
        invalidateCacheByPrefix("books:");
        console.log(`[${new Date().toISOString()}] [BOOKS_SERVICE] DELETE_BOOK id=${id}`);
    } catch (error) {
        if (isRecordNotFoundError(error)) {
            console.warn(`[${new Date().toISOString()}] [BOOKS_SERVICE] DELETE_BOOK_NOT_FOUND id=${id}`);
            throw new HttpError(404, "Book not found");
        }
        throw error;
    }
}
