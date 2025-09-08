export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000/api";

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("credence_token");
}

export async function apiRequest<T>(
  path: string,
  options: { method?: HttpMethod; body?: any; headers?: Record<string, string>; auth?: boolean } = {}
): Promise<T> {
  const { method = "GET", body, headers = {}, auth = true } = options;

  const url = `${API_BASE_URL}${path}`;

  const reqHeaders: HeadersInit = {
    "Content-Type": "application/json",
    ...headers,
  };

  if (auth) {
    const token = getAuthToken();
    if (token) reqHeaders["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method,
    headers: reqHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data && (data.message || data.error)) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export function setAuth(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("credence_token", token);
}

export function clearAuth() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("credence_token");
}


