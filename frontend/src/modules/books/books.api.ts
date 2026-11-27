import { apiRequest } from "@/shared/api/client";
import type {
  Book,
  CreateBookPayload,
  UpdateBookPayload,
} from "./books.types";

interface BooksListResponse {
  books: Book[];
}

interface BookResponse {
  book: Book;
}

interface DeleteBookResponse {
  deleted: boolean;
  id: string;
}

export async function fetchBooks(): Promise<Book[]> {
  const data = await apiRequest<BooksListResponse>("/api/books");
  return data.books;
}

export async function createBookRequest(
  payload: CreateBookPayload
): Promise<Book> {
  const data = await apiRequest<BookResponse>("/api/books", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.book;
}

export async function updateBookRequest(
  id: string,
  payload: UpdateBookPayload
): Promise<Book> {
  const data = await apiRequest<BookResponse>(`/api/books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data.book;
}

export async function deleteBookRequest(id: string): Promise<DeleteBookResponse> {
  return apiRequest<DeleteBookResponse>(`/api/books/${id}`, {
    method: "DELETE",
  });
}
