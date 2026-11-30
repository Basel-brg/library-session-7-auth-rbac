"use client";

import { BookOpen, Pencil, RefreshCw, Trash2 } from "lucide-react";
import type { Book } from "../books.types";

interface BookCardProps {
  book: Book;
  isBusy: boolean;
  canManageBooks?: boolean;
  onBorrow?: (book: Book) => void;
  onToggleAvailability: (book: Book) => void;
  onEdit: (book: Book) => void;
  onDelete: (book: Book) => void;
}

export function BookCard({
  book,
  isBusy,
  canManageBooks = true,
  onBorrow,
  onToggleAvailability,
  onEdit,
  onDelete,
}: BookCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40">
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="rounded-md bg-warm-stone px-2.5 py-1 text-xs font-medium text-warm-stone-foreground">
            {book.genre}
          </span>
          <span
            className={
              book.available
                ? "rounded-full bg-success-soft px-2.5 py-1 text-xs font-medium text-success"
                : "rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
            }
          >
            {book.available ? "متاح" : "غير متاح"}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-bold text-foreground">{book.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          المؤلف: {book.author}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
        {onBorrow && book.available ? (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onBorrow(book)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>استعارة الكتاب</span>
          </button>
        ) : null}

        {canManageBooks ? (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onToggleAvailability(book)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-warm-stone disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{book.available ? "تعيين كغير متاح" : "تعيين كمتاح"}</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => onEdit(book)}
              aria-label={`تعديل ${book.title}`}
              className="inline-flex items-center justify-center rounded-lg border border-border bg-background p-2 text-foreground transition-colors hover:bg-warm-stone disabled:opacity-50"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => onDelete(book)}
              aria-label={`حذف ${book.title}`}
              className="inline-flex items-center justify-center rounded-lg border border-border bg-background p-2 text-destructive transition-colors hover:bg-muted disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>
    </article>
  );
}
