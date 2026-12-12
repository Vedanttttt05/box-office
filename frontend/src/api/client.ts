/** The body of every error response the API sends, whatever its status (see CLAUDE.md). */
interface ErrorBody {
  error: { code: string; message: string };
}

/**
 * A failed API call. `code` is the backend's stable identifier (e.g. "EMAIL_TAKEN")
 * for the UI to branch on; `message` is the backend's human-readable text.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  /** Sent as JSON. */
  body?: unknown;
  /** Sent as `Authorization: Bearer <token>`. */
  token?: string | null;
}

function isErrorBody(value: unknown): value is ErrorBody {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const error = (value as { error?: unknown }).error;
  return (
    typeof error === "object" &&
    error !== null &&
    typeof (error as { code?: unknown }).code === "string" &&
    typeof (error as { message?: unknown }).message === "string"
  );
}

/**
 * Calls the backend API and returns the parsed JSON of a successful response
 * (undefined for 204 No Content).
 * @throws ApiError for every failure: the backend's own code and message when the
 *   body has the API's error shape, INTERNAL_ERROR when it does not, and
 *   NETWORK_ERROR (status 0) when no response arrived at all.
 */
export async function apiRequest<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token } = options;

  const headers = new Headers();
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    // An absolute URL: the same origin in the browser, and Node's fetch (used by tests) rejects relative ones.
    response = await fetch(new URL(path, window.location.origin), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Can't reach the server. Check your connection and try again.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload: unknown = await response.json().catch(() => undefined);
  if (response.ok) {
    return payload as T;
  }
  if (isErrorBody(payload)) {
    throw new ApiError(response.status, payload.error.code, payload.error.message);
  }
  throw new ApiError(response.status, "INTERNAL_ERROR", "Something went wrong");
}
