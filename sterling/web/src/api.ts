// Thin fetch wrapper around the Sterling API.
// Base URL comes from VITE_API_URL (set in .env), defaulting to a same-origin
// "/api" path — which the Vite dev server proxies to the local backend.

const API_BASE: string = (import.meta as any).env?.VITE_API_URL || "/api";

export const TOKEN_KEY = "sterling-token";
export const USER_KEY = "sterling-user";

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function getStoredUser(): any | null {
  try { const r = localStorage.getItem(USER_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
}
function setSession(token: string, user: any) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function parse(res: Response) {
  let body: any = null;
  try { body = await res.json(); } catch { /* ignore */ }
  if (!res.ok) throw new Error(body?.error || `Request failed (${res.status})`);
  return body;
}

export async function register(email: string, password: string) {
  const body = await parse(await fetch(`${API_BASE}/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  }));
  setSession(body.token, body.user);
  return body.user;
}

export async function login(email: string, password: string) {
  const body = await parse(await fetch(`${API_BASE}/auth/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  }));
  setSession(body.token, body.user);
  return body.user;
}

export async function fetchRemoteData() {
  const token = getToken();
  if (!token) return undefined;
  const res = await fetch(`${API_BASE}/data`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) { clearSession(); return undefined; }
  const body = await parse(res);
  return body.data; // may be null if the account has no document yet
}

export async function pushRemoteData(data: unknown) {
  const token = getToken();
  if (!token) return;
  await fetch(`${API_BASE}/data`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ data }),
  });
}

export const apiBase = API_BASE;
