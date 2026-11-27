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

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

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
