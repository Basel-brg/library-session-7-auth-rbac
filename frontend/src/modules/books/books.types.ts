export interface Book {
  id: string;
  title: string;
  author: string;
  genre: string;
  available: boolean;
}

export interface CreateBookPayload {
  title: string;
  author: string;
  genre: string;
  available: boolean;
}

export interface UpdateBookPayload {
  title?: string;
  author?: string;
  genre?: string;
  available?: boolean;
}

export type AvailabilityFilter = "all" | "available" | "unavailable";
export type BookSortOption = "title-asc" | "title-desc" | "author-asc";

export interface BookFilterState {
  searchQuery: string;
  genre: string;
  availability: AvailabilityFilter;
  sortBy: BookSortOption;
}

export interface BooksStats {
  total: number;
  availableCount: number;
  unavailableCount: number;
}

export type BooksLoadStatus = "loading" | "error" | "success";

export interface BookFormErrors {
  title?: string;
  author?: string;
  genre?: string;
}
