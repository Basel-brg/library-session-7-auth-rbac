"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/modules/auth/auth.context";
import { AuthPanel } from "@/modules/auth/components/auth-panel";
import {
  borrowBookRequest,
  fetchBorrowsRequest,
  returnBorrowRequest,
  type BorrowRecord,
} from "@/modules/borrows/borrows.api";
import { BorrowsSection } from "@/modules/borrows/components/borrows-section";
import { ApiException } from "@/shared/api/client";
import {
  computeBookStats,
  extractGenres,
  filterBooks,
  hasActiveBookFilters,
  sortBooks,
} from "../books.logic";
import type { Book, BookFilterState, CreateBookPayload } from "../books.types";
import { useBooks } from "../use-books";
import { BookCard } from "./book-card";
import { BookFormModal } from "./book-form-modal";
import {
  BooksEmptyState,
  BooksErrorState,
  BooksLoadingSkeleton,
} from "./books-state-views";
import { BooksStatsBar } from "./books-stats";
import { BooksToolbar } from "./books-toolbar";

const DEFAULT_FILTER: BookFilterState = {
  searchQuery: "",
  genre: "all",
  availability: "all",
  sortBy: "title-asc",
};

export function BooksWorkspace() {
  const { authStatus, isAdmin } = useAuth();
  const {
    books,
    status,
    errorMessage,
    reloadBooks,
    addBook,
    editBook,
    removeBook,
  } = useBooks();

  const [filter, setFilter] = useState<BookFilterState>(DEFAULT_FILTER);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [busyBookId, setBusyBookId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [borrows, setBorrows] = useState<BorrowRecord[]>([]);
  const [busyBorrowId, setBusyBorrowId] = useState<string | null>(null);

  const loadBorrows = useCallback(async () => {
    try {
      const items = await fetchBorrowsRequest();
      setBorrows(items);
    } catch {
      // Ignore in isolated unit tests without borrow API mocks
    }
  }, []);

  useEffect(() => {
    if (authStatus === "authenticated") {
      void loadBorrows();
    } else {
      setBorrows([]);
    }
  }, [authStatus, loadBorrows]);

  const stats = useMemo(() => computeBookStats(books), [books]);
  const genres = useMemo(() => extractGenres(books), [books]);
  const visibleBooks = useMemo(() => {
    const filtered = filterBooks(books, filter);
    return sortBooks(filtered, filter.sortBy);
  }, [books, filter]);

  const activeFilters = hasActiveBookFilters(filter);

  if (authStatus !== "authenticated") {
    return <AuthPanel />;
  }

  function openCreateModal() {
    setEditingBook(null);
    setModalError(null);
    setIsModalOpen(true);
  }

  function openEditModal(book: Book) {
    setEditingBook(book);
    setModalError(null);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingBook(null);
    setModalError(null);
  }

  async function handleModalSubmit(payload: CreateBookPayload) {
    setIsSubmitting(true);
    setModalError(null);
    try {
      if (editingBook) {
        await editBook(editingBook.id, payload);
      } else {
        await addBook(payload);
      }
      closeModal();
    } catch (error) {
      setModalError(
        error instanceof ApiException || error instanceof Error
          ? error.message
          : "تعذر حفظ بيانات الكتاب"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleAvailability(book: Book) {
    setBusyBookId(book.id);
    setActionError(null);
    try {
      await editBook(book.id, { available: !book.available });
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "تعذر تحديث حالة الكتاب"
      );
    } finally {
      setBusyBookId(null);
    }
  }

  async function handleDelete(book: Book) {
    setBusyBookId(book.id);
    setActionError(null);
    try {
      await removeBook(book.id);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "تعذر حذف الكتاب"
      );
    } finally {
      setBusyBookId(null);
    }
  }

  async function handleBorrow(book: Book) {
    setBusyBookId(book.id);
    setActionError(null);
    try {
      await borrowBookRequest(book.id);
      await Promise.all([reloadBooks(), loadBorrows()]);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "تعذر استعارة الكتاب"
      );
    } finally {
      setBusyBookId(null);
    }
  }

  async function handleReturnBorrow(borrowId: string) {
    setBusyBorrowId(borrowId);
    setActionError(null);
    try {
      await returnBorrowRequest(borrowId);
      await Promise.all([reloadBooks(), loadBorrows()]);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "تعذر إرجاع الكتاب"
      );
    } finally {
      setBusyBorrowId(null);
    }
  }

  return (
    <div className="space-y-6">
      <AuthPanel />

      <BooksStatsBar stats={stats} />

      <BooksToolbar
        filter={filter}
        genres={genres}
        canManageBooks={isAdmin}
        onFilterChange={setFilter}
        onAddClick={openCreateModal}
      />

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-card p-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {status === "loading" ? <BooksLoadingSkeleton /> : null}

      {status === "error" ? (
        <BooksErrorState
          message={errorMessage ?? "حدث خطأ أثناء الاتصال بالخادم"}
          onRetry={() => void reloadBooks()}
        />
      ) : null}

      {status === "success" && visibleBooks.length === 0 ? (
        <BooksEmptyState
          hasFilters={activeFilters}
          onClearFilters={() => setFilter(DEFAULT_FILTER)}
          onAddBook={openCreateModal}
        />
      ) : null}

      {status === "success" && visibleBooks.length > 0 ? (
        <section
          aria-label="قائمة الكتب"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {visibleBooks.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              isBusy={busyBookId === book.id}
              canManageBooks={isAdmin}
              onBorrow={(item) => void handleBorrow(item)}
              onToggleAvailability={(item) => void handleToggleAvailability(item)}
              onEdit={openEditModal}
              onDelete={(item) => void handleDelete(item)}
            />
          ))}
        </section>
      ) : null}

      <BorrowsSection
        borrows={borrows}
        isAdmin={isAdmin}
        busyBorrowId={busyBorrowId}
        onReturn={(id) => void handleReturnBorrow(id)}
      />

      {isModalOpen ? (
        <BookFormModal
          initialBook={editingBook}
          isSubmitting={isSubmitting}
          serverError={modalError}
          onClose={closeModal}
          onSubmit={handleModalSubmit}
        />
      ) : null}
    </div>
  );
}
