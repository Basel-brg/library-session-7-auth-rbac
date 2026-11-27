import { z } from "zod";

export const bookIdParamSchema = z.object({
    id: z.string().uuid("Invalid book ID format"),
});

export const createBookSchema = z.object({
    title: z.string().trim().min(1, "Title is required"),
    author: z.string().trim().min(1, "Author is required"),
    genre: z.string().trim().min(1, "Genre is required"),
    available: z.boolean().default(true),
});

export const updateBookSchema = z
    .object({
        title: z.string().trim().min(1, "Title cannot be empty").optional(),
        author: z.string().trim().min(1, "Author cannot be empty").optional(),
        genre: z.string().trim().min(1, "Genre cannot be empty").optional(),
        available: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided for update",
    });

export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;

export type Book = {
    id: string;
    title: string;
    author: string;
    genre: string;
    available: boolean;
};
