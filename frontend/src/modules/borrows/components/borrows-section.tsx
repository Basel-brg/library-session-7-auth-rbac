"use client";

import { RotateCcw } from "lucide-react";
import type { BorrowRecord } from "../borrows.api";

interface BorrowsSectionProps {
  borrows: BorrowRecord[];
  isAdmin: boolean;
  busyBorrowId: string | null;
  onReturn: (borrowId: string) => void;
}

export function BorrowsSection({
  borrows,
  isAdmin,
  busyBorrowId,
  onReturn,
}: BorrowsSectionProps) {
  return (
    <section
      aria-label="سجل الاستعارات"
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">
          {isAdmin ? "جميع الاستعارات (ADMIN)" : "استعاراتي (USER)"}
        </h2>
        <span className="text-xs text-muted-foreground">
          {borrows.length} سجل
        </span>
      </div>

      {borrows.length === 0 ? (
        <p className="text-sm text-muted-foreground">لا توجد استعارات مسجلة حالياً.</p>
      ) : (
        <div className="space-y-2.5">
          {borrows.map((borrow) => (
            <div
              key={borrow.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-3"
            >
              <div>
                <p className="text-sm font-bold text-foreground">
                  {borrow.book.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {borrow.book.author} •{" "}
                  {borrow.status === "BORROWED" ? "مستعار حالياً" : "تم الإرجاع"}
                </p>
              </div>

              {borrow.status === "BORROWED" ? (
                <button
                  type="button"
                  disabled={busyBorrowId === borrow.id}
                  onClick={() => onReturn(borrow.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-warm-stone disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>إرجاع الكتاب</span>
                </button>
              ) : (
                <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-medium text-success">
                  مُرجع
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
