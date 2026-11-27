"use client";

import type { ReactNode } from "react";
import { BooksProvider } from "@/modules/books/books.context";

export function Providers({ children }: { children: ReactNode }) {
  return <BooksProvider>{children}</BooksProvider>;
}
