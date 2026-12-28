import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export const axiosInstance = axios.create({
  baseURL: BACKEND_URL,
  withCredentials: true,
});

/** The refresh that is running now. Requests that fail at the same time share it. */
let refreshing: Promise<unknown> | null = null;

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    // A 401 from /auth means a wrong password or an ended session, so a refresh cannot help.
    // Without this check, a failed refresh would also wait for itself forever.
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.startsWith("/auth/")
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    refreshing ??= axiosInstance.post("/auth/refresh-token").finally(() => {
      refreshing = null;
    });

    try {
      await refreshing;
    } catch {
      // Guests also end up here, because they have no session to refresh.
      return Promise.reject(error);
    }

    return axiosInstance(originalRequest);
  }
);
