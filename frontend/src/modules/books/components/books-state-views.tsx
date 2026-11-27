import { AlertTriangle, BookOpen, RotateCcw } from "lucide-react";

export function BooksLoadingSkeleton() {
  return (
    <section
      aria-label="جاري تحميل الكتب"
      aria-busy="true"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
    >
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-xl border border-border bg-card p-5"
        >
          <div className="flex justify-between">
            <div className="h-6 w-24 rounded bg-warm-stone" />
            <div className="h-6 w-16 rounded-full bg-muted" />
          </div>
          <div className="mt-4 h-6 w-3/4 rounded bg-warm-stone" />
          <div className="mt-2 h-4 w-1/2 rounded bg-muted" />
          <div className="mt-6 h-9 w-full rounded-lg bg-warm-stone" />
        </div>
      ))}
    </section>
  );
}

interface BooksErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function BooksErrorState({ message, onRetry }: BooksErrorStateProps) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-card p-10 text-center"
    >
      <span className="rounded-full bg-muted p-3 text-destructive">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-foreground">
        تعذر تحميل الكتب
      </h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        <span>إعادة المحاولة</span>
      </button>
    </section>
  );
}

interface BooksEmptyStateProps {
  hasFilters: boolean;
  onClearFilters: () => void;
  onAddBook: () => void;
}

export function BooksEmptyState({
  hasFilters,
  onClearFilters,
  onAddBook,
}: BooksEmptyStateProps) {
  return (
    <section className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-10 text-center">
      <span className="rounded-full bg-warm-stone p-3 text-warm-stone-foreground">
        <BookOpen className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-foreground">
        {hasFilters
          ? "لا توجد كتب تطابق البحث أو الفلتر"
          : "لا توجد كتب في المكتبة بعد"}
      </h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {hasFilters
          ? "جرّب تغيير كلمات البحث أو مسح الفلاتر لعرض جميع الكتب."
          : "ابدأ بإضافة أول كتاب إلى القائمة لإدارته."}
      </p>
      {hasFilters ? (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-5 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-warm-stone"
        >
          مسح الفلاتر
        </button>
      ) : (
        <button
          type="button"
          onClick={onAddBook}
          className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          إضافة أول كتاب
        </button>
      )}
    </section>
  );
}
