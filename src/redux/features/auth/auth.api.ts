import { baseApi } from "@/redux/baseApi";

/** Matches backend `UserRead` schema (`app/schemas/auth.py`). */
export type AuthUser = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  is_active: boolean;
  role: "user" | "admin";
};

/** Matches backend `RegisterRequest` schema (`app/schemas/auth.py`). */
export type RegisterPayload = {
  email: string;
  password: string;
  full_name?: string | null;
};

/** Matches backend `LoginRequest` schema (`app/schemas/auth.py`). */
export type LoginPayload = {
  email: string;
  password: string;
};

/** Matches backend `GoogleLoginRequest` schema (`app/schemas/auth.py`). */
export type GoogleLoginPayload = {
  id_token: string;
};

/**
 * Auth endpoints backed by `/api/v1/auth/*` (`app/api/routes/auth.py`).
 * Tokens are stored in HttpOnly cookies set by the backend (`access_token`, `refresh_token`),
 * and `UserRead` is returned directly without an `ApiResponse` wrapper.
 */
export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<AuthUser, RegisterPayload>({
      query: (data) => ({
        url: "/auth/register",
        method: "POST",
        data,
      }),
      invalidatesTags: ["User"],
    }),

    login: builder.mutation<AuthUser, LoginPayload>({
      query: (data) => ({
        url: "/auth/login",
        method: "POST",
        data,
      }),
      invalidatesTags: ["User"],
    }),

    googleLogin: builder.mutation<AuthUser, GoogleLoginPayload>({
      query: (data) => ({
        url: "/auth/google",
        method: "POST",
        data,
      }),
      invalidatesTags: ["User"],
    }),

    getMe: builder.query<AuthUser, void>({
      query: () => ({
        url: "/auth/me",
        method: "GET",
      }),
      providesTags: ["User"],
    }),

    refreshToken: builder.mutation<void, void>({
      query: () => ({
        url: "/auth/refresh",
        method: "POST",
      }),
    }),

    logout: builder.mutation<void, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(baseApi.util.resetApiState());
        } catch {
          // Keep current state if the request itself fails.
        }
      },
    }),

    logoutAll: builder.mutation<void, void>({
      query: () => ({
        url: "/auth/logout-all",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(baseApi.util.resetApiState());
        } catch {
          // Keep current state if the request itself fails.
        }
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useGoogleLoginMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useRefreshTokenMutation,
  useLogoutMutation,
  useLogoutAllMutation,
} = authApi;
