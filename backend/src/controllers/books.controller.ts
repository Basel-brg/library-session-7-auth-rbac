import type { Request, Response } from "express";
import {
    bookIdParamSchema,
    createBookSchema,
    updateBookSchema,
} from "../schemas/book.schema.js";
import {
    createNewBook,
    getAllBooks,
    getBookById,
    removeBook,
    updateExistingBook,
} from "../services/books.service.js";

export async function getBooks(_request: Request, response: Response): Promise<void> {
    const { books, cacheStatus } = await getAllBooks();
    response.setHeader("X-Cache", cacheStatus);
    response.json({ books });
}

export async function getBook(request: Request, response: Response): Promise<void> {
    const { id } = bookIdParamSchema.parse(request.params);
    const book = await getBookById(id);
    response.json({ book });
}

export async function postBook(request: Request, response: Response): Promise<void> {
    const data = createBookSchema.parse(request.body);
    const book = await createNewBook(data);
    response.status(201).json({ book });
}

export async function patchBook(request: Request, response: Response): Promise<void> {
    const { id } = bookIdParamSchema.parse(request.params);
    const data = updateBookSchema.parse(request.body);
    const book = await updateExistingBook(id, data);
    response.json({ book });
}

export async function deleteBook(request: Request, response: Response): Promise<void> {
    const { id } = bookIdParamSchema.parse(request.params);
    await removeBook(id);
    response.json({ deleted: true, id });
}
