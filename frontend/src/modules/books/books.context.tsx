"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/modules/auth/auth.context";
import { ApiException } from "@/shared/api/client";
import {
  createBookRequest,
  deleteBookRequest,
  fetchBooks,
  updateBookRequest,
} from "./books.api";
import type {
  Book,
  BooksLoadStatus,
  CreateBookPayload,
  UpdateBookPayload,
} from "./books.types";

export interface BooksContextValue {
  books: Book[];
  status: BooksLoadStatus;
  errorMessage: string | null;
  reloadBooks: () => Promise<void>;
  addBook: (payload: CreateBookPayload) => Promise<Book>;
  editBook: (id: string, payload: UpdateBookPayload) => Promise<Book>;
  removeBook: (id: string) => Promise<void>;
}

export const BooksContext = createContext<BooksContextValue | null>(null);

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiException) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "حدث خطأ غير متوقع أثناء تحميل الكتب";
}

export function BooksProvider({ children }: { children: ReactNode }) {
  const { authStatus } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [status, setStatus] = useState<BooksLoadStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reloadBooks = useCallback(async () => {
    setStatus("loading");
    setErrorMessage(null);
    console.info("[BOOKS_UI] FETCH_BOOKS_START");
    try {
      const loadedBooks = await fetchBooks();
      setBooks(loadedBooks);
      setStatus("success");
      console.info(`[BOOKS_UI] FETCH_BOOKS_SUCCESS count=${loadedBooks.length}`);
    } catch (error) {
      const message = getErrorMessage(error);
      console.error(`[BOOKS_UI] FETCH_BOOKS_ERROR message="${message}"`);
      setErrorMessage(message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (authStatus === "authenticated") {
      void reloadBooks();
    } else if (authStatus === "unauthenticated") {
      setBooks([]);
      setErrorMessage(null);
      setStatus("success");
    }
  }, [authStatus, reloadBooks]);

  const addBook = useCallback(async (payload: CreateBookPayload) => {
    console.info(`[BOOKS_UI] CREATE_BOOK_START title="${payload.title}"`);
    try {
      const created = await createBookRequest(payload);
      setBooks((previous) => [...previous, created]);
      console.info(`[BOOKS_UI] CREATE_BOOK_SUCCESS id=${created.id}`);
      return created;
    } catch (error) {
      console.error(`[BOOKS_UI] CREATE_BOOK_ERROR message="${getErrorMessage(error)}"`);
      throw error;
    }
  }, []);

  const editBook = useCallback(async (id: string, payload: UpdateBookPayload) => {
    console.info(`[BOOKS_UI] UPDATE_BOOK_START id=${id} fields=${Object.keys(payload).join(",")}`);
    try {
      const updated = await updateBookRequest(id, payload);
      setBooks((previous) =>
        previous.map((book) => (book.id === id ? updated : book))
      );
      console.info(`[BOOKS_UI] UPDATE_BOOK_SUCCESS id=${updated.id}`);
      return updated;
    } catch (error) {
      console.error(`[BOOKS_UI] UPDATE_BOOK_ERROR id=${id} message="${getErrorMessage(error)}"`);
      throw error;
    }
  }, []);

  const removeBook = useCallback(async (id: string) => {
    console.info(`[BOOKS_UI] DELETE_BOOK_START id=${id}`);
    try {
      await deleteBookRequest(id);
      setBooks((previous) => previous.filter((book) => book.id !== id));
      console.info(`[BOOKS_UI] DELETE_BOOK_SUCCESS id=${id}`);
    } catch (error) {
      console.error(`[BOOKS_UI] DELETE_BOOK_ERROR id=${id} message="${getErrorMessage(error)}"`);
      throw error;
    }
  }, []);

  const value = useMemo<BooksContextValue>(
    () => ({
      books,
      status,
      errorMessage,
      reloadBooks,
      addBook,
      editBook,
      removeBook,
    }),
    [books, status, errorMessage, reloadBooks, addBook, editBook, removeBook]
  );

  return <BooksContext.Provider value={value}>{children}</BooksContext.Provider>;
}
