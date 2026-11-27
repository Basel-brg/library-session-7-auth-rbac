import { z } from "zod";
import type {
  Book,
  BookFilterState,
  BookFormErrors,
  BookSortOption,
  BooksStats,
  CreateBookPayload,
} from "./books.types";

export const bookFormSchema = z.object({
  title: z.string().trim().min(1, "عنوان الكتاب مطلوب"),
  author: z.string().trim().min(1, "اسم المؤلف مطلوب"),
  genre: z.string().trim().min(1, "التصنيف مطلوب"),
  available: z.boolean(),
});

export function filterBooks(
  books: readonly Book[],
  filter: BookFilterState
): Book[] {
  const query = filter.searchQuery.trim().toLowerCase();

  return books.filter((book) => {
    const matchesQuery =
      query.length === 0 ||
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query) ||
      book.genre.toLowerCase().includes(query);

    const matchesGenre =
      filter.genre === "all" || book.genre === filter.genre;

    const matchesAvailability =
      filter.availability === "all" ||
      (filter.availability === "available" && book.available) ||
      (filter.availability === "unavailable" && !book.available);

    return matchesQuery && matchesGenre && matchesAvailability;
  });
}

export function sortBooks(
  books: readonly Book[],
  sortBy: BookSortOption
): Book[] {
  return [...books].sort((first, second) => {
    switch (sortBy) {
      case "title-asc":
        return first.title.localeCompare(second.title);
      case "title-desc":
        return second.title.localeCompare(first.title);
      case "author-asc":
        return first.author.localeCompare(second.author);
    }
  });
}

export function extractGenres(books: readonly Book[]): string[] {
  const uniqueGenres = new Set(books.map((book) => book.genre));
  return [...uniqueGenres].sort((first, second) => first.localeCompare(second));
}

export function computeBookStats(books: readonly Book[]): BooksStats {
  const availableCount = books.filter((book) => book.available).length;
  return {
    total: books.length,
    availableCount,
    unavailableCount: books.length - availableCount,
  };
}

export function validateBookForm(input: CreateBookPayload): BookFormErrors {
  const result = bookFormSchema.safeParse(input);
  if (result.success) {
    return {};
  }

  const errors: BookFormErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === "title" && !errors.title) {
      errors.title = issue.message;
    } else if (field === "author" && !errors.author) {
      errors.author = issue.message;
    } else if (field === "genre" && !errors.genre) {
      errors.genre = issue.message;
    }
  }

  return errors;
}

export function hasActiveBookFilters(filter: BookFilterState): boolean {
  return (
    filter.searchQuery.trim().length > 0 ||
    filter.genre !== "all" ||
    filter.availability !== "all"
  );
}
