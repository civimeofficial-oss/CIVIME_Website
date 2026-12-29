import { clearCivimeUser } from "../auth/session";

const configuredUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, "");

export const API_BASE_URL = configuredUrl || (import.meta.env.DEV ? "http://localhost:5000" : "");

export function apiUrl(path: string): string {
  if (!API_BASE_URL) {
    throw new Error("CIVIME API is not configured. Set VITE_API_URL to the backend URL and redeploy.");
  }
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const hasBearerToken = new Headers(init.headers).has("Authorization");
  const response = await fetch(apiUrl(path), init);
  if (response.status === 401 && hasBearerToken) {
    clearCivimeUser();
    window.dispatchEvent(new Event("civime-user-change"));
    if (!window.location.pathname.startsWith("/login")) window.location.assign("/login?expired=1");
  }
  return response;
}
