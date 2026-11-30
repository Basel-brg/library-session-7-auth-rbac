"use client";

import { useState, type FormEvent } from "react";
import { LogIn, LogOut, ShieldCheck, UserPlus } from "lucide-react";
import { ApiException } from "@/shared/api/client";
import { useAuth } from "../auth.context";

export function AuthPanel() {
  const { user, authStatus, isAdmin, login, register, logout } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (authStatus === "loading") {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        جاري التحقق من الجلسة...
      </div>
    );
  }

  if (authStatus === "authenticated" && user) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-primary/10 p-2 text-primary">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground">{user.name}</span>
              <span
                className={
                  isAdmin
                    ? "rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground"
                    : "rounded-full bg-warm-stone px-2 py-0.5 text-xs font-medium text-warm-stone-foreground"
                }
              >
                {user.role}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-warm-stone"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === "login") {
        await login({ email, password });
      } else {
        await register({ name, email, password });
      }
    } catch (err) {
      setError(
        err instanceof ApiException || err instanceof Error
          ? err.message
          : "فشل تسجيل الدخول"
      );
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail: string, demoPassword: string) {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  }

  return (
    <section
      aria-label="تسجيل الدخول"
      className="mx-auto max-w-md rounded-xl border border-border bg-card p-6 shadow-sm"
    >
      <div className="mb-5 flex items-center justify-between border-b border-border pb-3">
        <h2 className="text-lg font-bold text-foreground">
          {mode === "login" ? "تسجيل الدخول" : "إنشاء حساب جديد"}
        </h2>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError(null);
          }}
          className="text-xs font-medium text-primary hover:underline"
        >
          {mode === "login" ? "حساب جديد؟ سجّل هنا" : "لديك حساب؟ سجّل الدخول"}
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-destructive/30 bg-muted p-3 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {mode === "register" ? (
          <div>
            <label htmlFor="auth-name" className="mb-1 block text-xs font-medium text-foreground">
              الاسم
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="الاسم الكامل"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        ) : null}

        <div>
          <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-foreground">
            البريد الإلكتروني
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@library.local"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-foreground">
            كلمة المرور
          </label>
          <input
            id="auth-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {mode === "login" ? (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          ) : (
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {submitting
              ? "جاري الإرسال..."
              : mode === "login"
                ? "دخول"
                : "إنشاء الحساب"}
          </span>
        </button>
      </form>

      <div className="mt-5 border-t border-border pt-4">
        <p className="mb-2 text-xs text-muted-foreground">حسابات تجريبية سريعة:</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fillDemo("admin@library.local", "Admin123!")}
            className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-warm-stone"
          >
            تعبئة ADMIN
          </button>
          <button
            type="button"
            onClick={() => fillDemo("user@library.local", "User123!")}
            className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-warm-stone"
          >
            تعبئة USER
          </button>
        </div>
      </div>
    </section>
  );
}
