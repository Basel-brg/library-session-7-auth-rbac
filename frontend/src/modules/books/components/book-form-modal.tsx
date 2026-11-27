"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { validateBookForm } from "../books.logic";
import type { Book, BookFormErrors, CreateBookPayload } from "../books.types";

interface BookFormModalProps {
  initialBook: Book | null;
  isSubmitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (payload: CreateBookPayload) => Promise<void>;
}

export function BookFormModal({
  initialBook,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}: BookFormModalProps) {
  const [title, setTitle] = useState(initialBook?.title ?? "");
  const [author, setAuthor] = useState(initialBook?.author ?? "");
  const [genre, setGenre] = useState(initialBook?.genre ?? "");
  const [available, setAvailable] = useState(initialBook?.available ?? true);
  const [errors, setErrors] = useState<BookFormErrors>({});

  const isEditing = initialBook !== null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload: CreateBookPayload = { title, author, genre, available };
    const nextErrors = validateBookForm(payload);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    await onSubmit({
      title: title.trim(),
      author: author.trim(),
      genre: genre.trim(),
      available,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 id="book-modal-title" className="text-lg font-bold text-foreground">
            {isEditing ? "تعديل بيانات الكتاب" : "إضافة كتاب جديد"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-warm-stone hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {serverError ? (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-muted p-3 text-sm text-destructive"
            >
              {serverError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="book-title-input"
              className="mb-1 block text-sm font-medium text-foreground"
            >
              عنوان الكتاب
            </label>
            <input
              id="book-title-input"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.title ? (
              <p className="mt-1 text-xs text-destructive">{errors.title}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="book-author-input"
              className="mb-1 block text-sm font-medium text-foreground"
            >
              المؤلف
            </label>
            <input
              id="book-author-input"
              type="text"
              value={author}
              onChange={(event) => setAuthor(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.author ? (
              <p className="mt-1 text-xs text-destructive">{errors.author}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="book-genre-input"
              className="mb-1 block text-sm font-medium text-foreground"
            >
              التصنيف
            </label>
            <input
              id="book-genre-input"
              type="text"
              value={genre}
              onChange={(event) => setGenre(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
            {errors.genre ? (
              <p className="mt-1 text-xs text-destructive">{errors.genre}</p>
            ) : null}
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={available}
              onChange={(event) => setAvailable(event.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary"
            />
            <span>الكتاب متاح للاستعارة</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-warm-stone"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting
                ? "جاري الحفظ..."
                : isEditing
                  ? "حفظ التعديلات"
                  : "إضافة الكتاب"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
