import { BookCheck, BookOpen, BookX } from "lucide-react";
import type { BooksStats } from "../books.types";

interface BooksStatsProps {
  stats: BooksStats;
}

export function BooksStatsBar({ stats }: BooksStatsProps) {
  return (
    <section
      aria-label="إحصائيات الكتب"
      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
    >
      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
        <div>
          <p className="text-sm text-muted-foreground">إجمالي الكتب</p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {stats.total}
          </p>
        </div>
        <span className="rounded-lg bg-warm-stone p-2.5 text-warm-stone-foreground">
          <BookOpen className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
        <div>
          <p className="text-sm text-muted-foreground">الكتب المتاحة</p>
          <p className="mt-1 text-2xl font-bold text-success">
            {stats.availableCount}
          </p>
        </div>
        <span className="rounded-lg bg-success-soft p-2.5 text-success">
          <BookCheck className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
        <div>
          <p className="text-sm text-muted-foreground">غير متاحة</p>
          <p className="mt-1 text-2xl font-bold text-muted-foreground">
            {stats.unavailableCount}
          </p>
        </div>
        <span className="rounded-lg bg-muted p-2.5 text-muted-foreground">
          <BookX className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </section>
  );
}
