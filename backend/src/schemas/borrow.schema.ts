import { z } from "zod";

export const createBorrowSchema = z.object({
    bookId: z.string().uuid("Invalid book ID format"),
});

export const borrowIdParamSchema = z.object({
    id: z.string().uuid("Invalid borrow record ID format"),
});
