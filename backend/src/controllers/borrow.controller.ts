import type { Request, Response } from "express";
import { HttpError } from "../errors/http-error.js";
import { borrowIdParamSchema, createBorrowSchema } from "../schemas/borrow.schema.js";
import {
    borrowBook,
    getBorrowById,
    listBorrows,
    returnBorrowedBook,
} from "../services/borrow.service.js";

function getAuthUser(request: Request) {
    if (!request.user) {
        throw new HttpError(401, "Authentication required");
    }
    return request.user;
}

export async function getBorrows(request: Request, response: Response): Promise<void> {
    const user = getAuthUser(request);
    const { borrows, cacheStatus } = await listBorrows(user);
    response.setHeader("X-Cache", cacheStatus);
    response.json({ borrows });
}

export async function getBorrow(request: Request, response: Response): Promise<void> {
    const user = getAuthUser(request);
    const { id } = borrowIdParamSchema.parse(request.params);
    const borrow = await getBorrowById(user, id);
    response.json({ borrow });
}

export async function postBorrow(request: Request, response: Response): Promise<void> {
    const user = getAuthUser(request);
    const { bookId } = createBorrowSchema.parse(request.body);
    const borrow = await borrowBook(user.id, bookId);
    response.status(201).json({ borrow });
}

export async function returnBorrow(request: Request, response: Response): Promise<void> {
    const user = getAuthUser(request);
    const { id } = borrowIdParamSchema.parse(request.params);
    const borrow = await returnBorrowedBook(user, id);
    response.json({ borrow });
}
