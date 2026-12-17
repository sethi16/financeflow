import axios from "axios";

// Default "/api" works with the Vite dev server (it forwards to Django).
// If you host the frontend elsewhere, set VITE_API_URL in frontend/.env,
// e.g. VITE_API_URL=http://127.0.0.1:8000/api
export const API_BASE = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({ baseURL: API_BASE, timeout: 15000 });

export const tokens = {
  get access() { return localStorage.getItem("access"); },
  get refresh() { return localStorage.getItem("refresh"); },
  set({ access, refresh }) {
    if (access) localStorage.setItem("access", access);
    if (refresh) localStorage.setItem("refresh", refresh);
  },
  clear() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
  },
};

// These endpoints are public, so an old token must not be sent to them.
const PUBLIC = ["/auth/login", "/auth/register", "/auth/refresh", "/health"];

api.interceptors.request.use((config) => {
  const isPublic = PUBLIC.some((path) => config.url?.includes(path));
  if (tokens.access && !isPublic) config.headers.Authorization = `Bearer ${tokens.access}`;
  return config;
});

// If the access token expired, get a new one with the refresh token and retry once.
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const expired = error.response?.status === 401 && original && !original._retried && tokens.refresh;
    const isAuthCall = original?.url?.includes("/auth/login") || original?.url?.includes("/auth/refresh");
    if (expired && !isAuthCall) {
      original._retried = true;
      try {
        const { data } = await axios.post(`${API_BASE}/auth/refresh/`, { refresh: tokens.refresh });
        tokens.set({ access: data.access });
        original.headers.Authorization = `Bearer ${data.access}`;
        return api(original);
      } catch {
        tokens.clear();
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// Turns any API failure into one readable message.
export function errorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (!err?.response) {
    return "Cannot reach the server. Start Django with: python manage.py runserver (port 8000).";
  }
  const { status, data } = err.response;
  if (status === 429) return "Too many attempts. Please wait a minute and try again.";
  if (status >= 500) {
    return "The server hit an error (" + status + "). Check the Django terminal. Did you run migrate?";
  }
  if (!data || typeof data === "string") return fallback;
  if (data.detail) return data.detail;
  const first = Object.values(data)[0];
  return Array.isArray(first) ? first[0] : typeof first === "string" ? first : fallback;
}

export default api;
