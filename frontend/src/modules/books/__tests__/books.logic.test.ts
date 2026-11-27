import { describe, expect, it } from "vitest";
import {
  computeBookStats,
  extractGenres,
  filterBooks,
  sortBooks,
  validateBookForm,
} from "../books.logic";
import type { Book } from "../books.types";

const SAMPLE_BOOKS: Book[] = [
  {
    id: "1",
    title: "Designing Data-Intensive Applications",
    author: "Martin Kleppmann",
    genre: "Distributed Systems",
    available: true,
  },
  {
    id: "2",
    title: "Clean Code",
    author: "Robert C. Martin",
    genre: "Software Engineering",
    available: false,
  },
  {
    id: "3",
    title: "Atomic Habits",
    author: "James Clear",
    genre: "Self Development",
    available: true,
  },
];

describe("books.logic", () => {
  it("sortBooks must return a new sorted array without mutating the original array", () => {
    const originalOrder = SAMPLE_BOOKS.map((book) => book.id);
    const sorted = sortBooks(SAMPLE_BOOKS, "title-asc");

    expect(sorted.map((book) => book.title)).toEqual([
      "Atomic Habits",
      "Clean Code",
      "Designing Data-Intensive Applications",
    ]);
    expect(SAMPLE_BOOKS.map((book) => book.id)).toEqual(originalOrder);
  });

  it("filterBooks must filter by search query, genre, and availability together", () => {
    const result = filterBooks(SAMPLE_BOOKS, {
      searchQuery: "clean",
      genre: "Software Engineering",
      availability: "unavailable",
      sortBy: "title-asc",
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("2");
  });

  it("computeBookStats must accurately count total, available, and unavailable books", () => {
    expect(computeBookStats(SAMPLE_BOOKS)).toEqual({
      total: 3,
      availableCount: 2,
      unavailableCount: 1,
    });
  });

  it("extractGenres must return unique genres sorted alphabetically", () => {
    expect(extractGenres(SAMPLE_BOOKS)).toEqual([
      "Distributed Systems",
      "Self Development",
      "Software Engineering",
    ]);
  });

  it("validateBookForm must return Arabic errors when required fields are blank", () => {
    const errors = validateBookForm({
      title: "   ",
      author: "",
      genre: " ",
      available: true,
    });

    expect(errors.title).toBeDefined();
    expect(errors.author).toBeDefined();
    expect(errors.genre).toBeDefined();
  });
});
