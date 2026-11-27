import { Router } from "express";
import {
    deleteBook,
    getBook,
    getBooks,
    patchBook,
    postBook,
} from "../controllers/books.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

export const booksRouter = Router();

// View Books & View Book Details: ADMIN and USER only (Guest is denied 401)
booksRouter.get("/", requireAuth, requireRole("ADMIN", "USER"), getBooks);
booksRouter.get("/:id", requireAuth, requireRole("ADMIN", "USER"), getBook);

// Add, Update, Delete Book: ADMIN only (USER is denied 403, Guest is denied 401)
booksRouter.post("/", requireAuth, requireRole("ADMIN"), postBook);
booksRouter.patch("/:id", requireAuth, requireRole("ADMIN"), patchBook);
booksRouter.delete("/:id", requireAuth, requireRole("ADMIN"), deleteBook);
