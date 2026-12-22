export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[]>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const TOKEN_KEY = "vss_admin_token";

export const authStorage = {
  getToken: (): string | null => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  setToken: (token: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* ignore storage failures (private browsing, etc.) */
    }
  },
  clearToken: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

let onSessionEnded: (() => void) | null = null;

/** Called when the API no longer accepts the saved session, so the app can return to sign-in. */
export function setSessionEndedHandler(handler: (() => void) | null) {
  onSessionEnded = handler;
}

/** What to tell the admin about a failed request. */
export function errorText(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  return error.fieldErrors ? Object.values(error.fieldErrors).flat().join(" ") : error.message;
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const { auth, headers, ...rest } = options;

  const finalHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  if (auth) {
    const token = authStorage.getToken();
    if (token) {
      finalHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(path, {
    ...rest,
    headers: finalHeaders,
  });

  // Only this answer means the session is over; a network error or a busy server does not.
  if (auth && response.status === 401) {
    authStorage.clearToken();
    onSessionEnded?.();
  }
  if (response.ok) return response;

  // Includes "application/problem+json", which the API uses for validation errors.
  const isJson = response.headers.get("content-type")?.includes("json");
  const data = isJson ? await response.json().catch(() => null) : null;

  if (response.status === 400 && data?.errors) {
    throw new ApiError("Please correct the errors below.", 400, data.errors);
  }
  throw new ApiError(data?.message || data?.title || "Something went wrong. Please try again.", response.status);
}

async function request<T>(path: string, options: RequestOptions): Promise<T> {
  const response = await send(path, options);
  const isJson = response.headers.get("content-type")?.includes("json");
  return (isJson ? await response.json() : undefined) as T;
}

/** Signs out here and ends the session on the server. Nobody has to wait for that, or for a server that does not answer. */
export function endSession() {
  const token = authStorage.getToken();
  authStorage.clearToken();
  if (!token) return;
  const headers = { Authorization: `Bearer ${token}` };
  void fetch("/api/auth/logout", { method: "POST", headers, keepalive: true }).catch(() => undefined);
}

export const api = {
  get: <T>(path: string, auth = false, options: RequestInit = {}) => request<T>(path, { ...options, method: "GET", auth }),
  post: <T>(path: string, body?: unknown, auth = false, options: RequestInit = {}) =>
    request<T>(path, { ...options, method: "POST", body: body ? JSON.stringify(body) : undefined, auth }),
  put: <T>(path: string, body: unknown, auth = false) => request<T>(path, { method: "PUT", body: JSON.stringify(body), auth }),
  patch: <T>(path: string, body?: unknown, auth = false) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined, auth }),
  /** A file for the signed-in admin. Fails like the others, so an error is never saved as the file. */
  download: async (path: string) => (await send(path, { method: "GET", auth: true })).blob(),
};
