import { BookMarked } from "lucide-react";
import { BooksWorkspace } from "@/modules/books/components/books-workspace";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-2 border-b border-border pb-6">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-primary p-2.5 text-primary-foreground">
            <BookMarked className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              مكتبة الكتب
            </h1>
            <p className="text-sm text-muted-foreground">
              إدارة الكتب المتاحة والمستعارة عبر واجهة REST API
            </p>
          </div>
        </div>
      </header>

      <BooksWorkspace />
    </main>
  );
}
