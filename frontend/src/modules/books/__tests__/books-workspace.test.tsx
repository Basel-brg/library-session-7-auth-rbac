import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BooksProvider } from "../books.context";
import { BooksWorkspace } from "../components/books-workspace";
import * as booksApi from "../books.api";
import type { Book } from "../books.types";

vi.mock("../books.api");

const MOCK_BOOKS: Book[] = [
  {
    id: "book-1",
    title: "Clean Code",
    author: "Robert C. Martin",
    genre: "Software Engineering",
    available: true,
  },
];

function renderWorkspace() {
  return render(
    <BooksProvider>
      <BooksWorkspace />
    </BooksProvider>
  );
}

describe("BooksWorkspace", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("must render loading skeleton while fetching books", () => {
    vi.mocked(booksApi.fetchBooks).mockReturnValue(new Promise(() => {}));
    renderWorkspace();

    expect(
      screen.getByLabelText("جاري تحميل الكتب")
    ).toBeInTheDocument();
  });

  it("must render error state with retry button and reload when retried", async () => {
    const user = userEvent.setup();
    vi.mocked(booksApi.fetchBooks)
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce(MOCK_BOOKS);

    renderWorkspace();

    expect(await screen.findByRole("alert")).toHaveTextContent("Network error");

    await user.click(screen.getByRole("button", { name: "إعادة المحاولة" }));

    expect(await screen.findByText("Clean Code")).toBeInTheDocument();
  });

  it("must distinguish between empty library and no matching filter results", async () => {
    const user = userEvent.setup();
    vi.mocked(booksApi.fetchBooks).mockResolvedValueOnce([]);

    const { unmount } = renderWorkspace();
    expect(
      await screen.findByText("لا توجد كتب في المكتبة بعد")
    ).toBeInTheDocument();
    unmount();

    vi.mocked(booksApi.fetchBooks).mockResolvedValueOnce(MOCK_BOOKS);
    renderWorkspace();
    expect(await screen.findByText("Clean Code")).toBeInTheDocument();

    await user.type(screen.getByLabelText("بحث"), "non-existent-book");

    expect(
      screen.getByText("لا توجد كتب تطابق البحث أو الفلتر")
    ).toBeInTheDocument();
  });

  it("must allow creating a new book through the declarative modal", async () => {
    const user = userEvent.setup();
    const createdBook: Book = {
      id: "book-2",
      title: "Refactoring",
      author: "Martin Fowler",
      genre: "Software Engineering",
      available: true,
    };

    vi.mocked(booksApi.fetchBooks).mockResolvedValueOnce(MOCK_BOOKS);
    vi.mocked(booksApi.createBookRequest).mockResolvedValueOnce(createdBook);

    renderWorkspace();
    expect(await screen.findByText("Clean Code")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "إضافة كتاب" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText("عنوان الكتاب"), "Refactoring");
    await user.type(within(dialog).getByLabelText("المؤلف"), "Martin Fowler");
    await user.type(within(dialog).getByLabelText("التصنيف"), "Software Engineering");

    await user.click(within(dialog).getByRole("button", { name: "إضافة الكتاب" }));

    await waitFor(() => {
      expect(screen.getByText("Refactoring")).toBeInTheDocument();
    });
  });
});
