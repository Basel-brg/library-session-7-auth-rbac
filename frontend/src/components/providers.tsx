"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/modules/auth/auth.context";
import { BooksProvider } from "@/modules/books/books.context";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <BooksProvider>{children}</BooksProvider>
    </AuthProvider>
  );
}
