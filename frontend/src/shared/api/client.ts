export interface ApiErrorIssue {
  path?: Array<string | number>;
  message: string;
}

export class ApiException extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly issues?: ApiErrorIssue[]
  ) {
    super(message);
    this.name = "ApiException";
  }
}

interface ErrorResponseBody {
  error?: string;
  issues?: ApiErrorIssue[];
}

const ACCESS_TOKEN_KEY = "library_access_token";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  }
}

export function clearAccessToken(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseErrorBody(payload: unknown): ErrorResponseBody {
  if (!isRecord(payload)) {
    return {};
  }

  const error = typeof payload.error === "string" ? payload.error : undefined;
  const issues = Array.isArray(payload.issues)
    ? payload.issues.filter((item): item is ApiErrorIssue => {
        return isRecord(item) && typeof item.message === "string";
      })
    : undefined;

  return { error, issues };
}

let refreshPromise: Promise<string | null> | null = null;

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

function buildApiUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return `${API_BASE_URL}${path}`;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(buildApiUrl("/api/auth/refresh"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        clearAccessToken();
        return null;
      }
      const data = (await response.json()) as { accessToken?: string };
      if (data.accessToken) {
        setAccessToken(data.accessToken);
        return data.accessToken;
      }
      clearAccessToken();
      return null;
    } catch {
      clearAccessToken();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

const AUTH_NO_REFRESH_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
  "/api/auth/logout",
]);

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOnUnauthorized = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = getAccessToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(buildApiUrl(path), {
    ...options,
    credentials: "include",
    headers,
  });

  if (
    response.status === 401 &&
    retryOnUnauthorized &&
    !AUTH_NO_REFRESH_PATHS.has(path)
  ) {
    const newToken = await tryRefreshAccessToken();
    if (newToken) {
      const retryHeaders = new Headers(options.headers);
      if (options.body !== undefined && !retryHeaders.has("Content-Type")) {
        retryHeaders.set("Content-Type", "application/json");
      }
      retryHeaders.set("Authorization", `Bearer ${newToken}`);
      return apiRequest<T>(path, { ...options, headers: retryHeaders }, false);
    }
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload: unknown = isJson ? await response.json() : null;

  if (!response.ok) {
    const parsed = parseErrorBody(payload);
    throw new ApiException(
      response.status,
      parsed.error ?? `Request failed with status ${response.status}`,
      parsed.issues
    );
  }

  return payload as T;
}
