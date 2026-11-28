import axios from "axios";
import type { User } from "./types";

export const API_URL: string = (import.meta.env.VITE_API_URL as string) || "http://localhost:5000";

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token expired or the account was deactivated, log out
api.interceptors.response.use(
  (r) => r,
  (err) => {
    const code = err?.response?.status;
    if ((code === 401 || code === 403) && localStorage.getItem("token") && /token|deactivated|no longer/i.test(err?.response?.data?.msg || "")) {
      clearSession();
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export default api;

// ── helpers ───────────────────────────────────────────
export function errMsg(e: unknown, fallback = "Something went wrong"): string {
  const ax = e as { response?: { data?: { msg?: string } }; message?: string };
  if (ax?.response?.data?.msg) return ax.response.data.msg;
  if (ax?.message === "Network Error") return "Cannot reach the server. Is the backend running?";
  return ax?.message || fallback;
}

export function imgUrl(src?: string): string {
  if (!src) return "";
  if (src.startsWith("http")) return src;
  return API_URL + src;
}

export function getUser(): User | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: User) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function updateStoredUser(user: User) {
  localStorage.setItem("user", JSON.stringify(user));
  window.dispatchEvent(new Event("user-updated"));
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

export function homeFor(role?: string): string {
  if (role === "Admin") return "/admin";
  if (role === "Doctor") return "/doctor/dashboard";
  if (role === "Patient") return "/patient/dashboard";
  return "/";
}

export function formatDate(d?: string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
