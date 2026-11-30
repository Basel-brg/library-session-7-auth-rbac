"use client";

import { Plus, Search } from "lucide-react";
import type {
  AvailabilityFilter,
  BookFilterState,
  BookSortOption,
} from "../books.types";

interface BooksToolbarProps {
  filter: BookFilterState;
  genres: string[];
  canManageBooks?: boolean;
  onFilterChange: (next: BookFilterState) => void;
  onAddClick: () => void;
}

export function BooksToolbar({
  filter,
  genres,
  canManageBooks = true,
  onFilterChange,
  onAddClick,
}: BooksToolbarProps) {
  return (
    <section
      aria-label="أدوات البحث والتصفية"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-end lg:justify-between"
    >
      <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="book-search"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            بحث
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="book-search"
              type="search"
              value={filter.searchQuery}
              onChange={(event) =>
                onFilterChange({ ...filter, searchQuery: event.target.value })
              }
              placeholder="ابحث بالعنوان أو المؤلف..."
              className="w-full rounded-lg border border-border bg-background py-2 pr-9 pl-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="book-genre-filter"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            التصنيف
          </label>
          <select
            id="book-genre-filter"
            value={filter.genre}
            onChange={(event) =>
              onFilterChange({ ...filter, genre: event.target.value })
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            <option value="all">جميع التصنيفات</option>
            {genres.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="book-availability-filter"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            الحالة
          </label>
          <select
            id="book-availability-filter"
            value={filter.availability}
            onChange={(event) =>
              onFilterChange({
                ...filter,
                availability: event.target.value as AvailabilityFilter,
              })
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            <option value="all">الكل</option>
            <option value="available">متاح</option>
            <option value="unavailable">غير متاح</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="book-sort"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            الترتيب
          </label>
          <select
            id="book-sort"
            value={filter.sortBy}
            onChange={(event) =>
              onFilterChange({
                ...filter,
                sortBy: event.target.value as BookSortOption,
              })
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            <option value="title-asc">العنوان (أ - ي)</option>
            <option value="title-desc">العنوان (ي - أ)</option>
            <option value="author-asc">المؤلف (أ - ي)</option>
          </select>
        </div>
      </div>

      {canManageBooks ? (
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>إضافة كتاب</span>
        </button>
      ) : null}
    </section>
  );
}
