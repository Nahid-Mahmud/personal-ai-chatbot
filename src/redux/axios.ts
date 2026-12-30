import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export const axiosInstance = axios.create({
  baseURL: BACKEND_URL,
  withCredentials: true,
});

/** The refresh that is running now. Requests that fail at the same time share it. */
let refreshing: Promise<unknown> | null = null;

const SKIP_REFRESH_PATHS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/google",
  "/auth/refresh",
  "/auth/logout",
]);

function shouldSkipRefresh(url?: string): boolean {
  if (!url) return false;
  const path = url.split(/[?#]/, 1)[0];
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return SKIP_REFRESH_PATHS.has(normalizedPath);
}

/** Refreshes auth cookies once at a time; concurrent callers share the in-flight request. */
export function refreshSession(): Promise<unknown> {
  refreshing ??= axiosInstance.post("/auth/refresh").finally(() => {
    refreshing = null;
  });
  return refreshing;
}

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    // Skip refresh for credential/session endpoints (e.g. login, register, refresh, logout).
    // Protected auth routes like /auth/me and /auth/logout-all still need refresh on 401.
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      shouldSkipRefresh(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      await refreshSession();
    } catch {
      // Guests also end up here, because they have no session to refresh.
      return Promise.reject(error);
    }

    return axiosInstance(originalRequest);
  },
);
