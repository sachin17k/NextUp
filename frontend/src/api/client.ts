const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

const ACCESS_KEY = "tp-access-token";
const REFRESH_KEY = "tp-refresh-token";

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: Record<string, unknown>;

  constructor(message: string, status: number, data?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.data = data;
    if (data && typeof data.code === "string") {
      this.code = data.code;
    }
  }
}

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  setTokens: (access: string, refresh?: string) => {
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.detail === "string") return obj.detail;
    for (const [, val] of Object.entries(obj)) {
      if (Array.isArray(val) && val.length > 0 && typeof val[0] === "string") {
        return val[0];
      }
      if (typeof val === "string") return val;
    }
  }
  return fallback;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStorage.getRefresh();
  if (!refresh) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        });
        if (!res.ok) {
          tokenStorage.clear();
          return null;
        }
        const data = await res.json();
        if (data.access) {
          tokenStorage.setTokens(data.access, data.refresh);
          return data.access as string;
        }
        tokenStorage.clear();
        return null;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { auth = true, headers, body, ...rest } = options;
  const url = `${API_BASE}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const buildHeaders = (token?: string | null): HeadersInit => {
    const h: Record<string, string> = {
      "Content-Type": "application/json",
      ...(headers as Record<string, string> | undefined),
    };
    if (auth && token) {
      h.Authorization = `Bearer ${token}`;
    }
    return h;
  };

  let res = await fetch(url, {
    ...rest,
    headers: buildHeaders(tokenStorage.getAccess()),
    body,
  });

  if (res.status === 401 && auth && tokenStorage.getRefresh()) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      res = await fetch(url, {
        ...rest,
        headers: buildHeaders(newAccess),
        body,
      });
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const msg = extractErrorMessage(data, `Request failed (${res.status})`);
    throw new ApiError(msg, res.status, typeof data === "object" && data ? (data as Record<string, unknown>) : undefined);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, auth = true) => apiRequest<T>(path, { method: "GET", auth }),
  post: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, {
      method: "POST",
      auth,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, {
      method: "PATCH",
      auth,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, {
      method: "PUT",
      auth,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(path: string, auth = true) => apiRequest<T>(path, { method: "DELETE", auth }),
};
