import { apiRequest } from "@/shared/api/client";

export interface BorrowRecord {
  id: string;
  userId: string;
  bookId: string;
  status: "BORROWED" | "RETURNED";
  borrowedAt: string;
  returnedAt: string | null;
  book: {
    id: string;
    title: string;
    author: string;
    available: boolean;
  };
}

export async function fetchBorrowsRequest(): Promise<BorrowRecord[]> {
  const data = await apiRequest<{ borrows: BorrowRecord[] }>("/api/borrows");
  return data.borrows;
}

export async function borrowBookRequest(bookId: string): Promise<BorrowRecord> {
  const data = await apiRequest<{ borrow: BorrowRecord }>("/api/borrows", {
    method: "POST",
    body: JSON.stringify({ bookId }),
  });
  return data.borrow;
}

export async function returnBorrowRequest(borrowId: string): Promise<BorrowRecord> {
  const data = await apiRequest<{ borrow: BorrowRecord }>(
    `/api/borrows/${borrowId}/return`,
    { method: "PATCH" }
  );
  return data.borrow;
}
