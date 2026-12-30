import { baseApi } from "@/redux/baseApi";

export type UserRole = "user" | "admin";

/** Matches backend `AdminUserRead` schema (`app/schemas/admin.py`). */
export type AdminUser = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  is_active: boolean;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

/** Matches backend `AdminUserListResponse` schema (`app/schemas/admin.py`). */
export type AdminUserListResponse = {
  items: AdminUser[];
  total: number;
  page: number;
  page_size: number;
};

export type AdminUsersQueryParams = {
  search?: string;
  role?: UserRole;
  is_active?: boolean;
  page?: number;
  page_size?: number;
};

export type UpdateAdminUserPayload = {
  id: string;
  is_active?: boolean;
  role?: UserRole;
};

/** Matches backend `FeatureFlagRead` schema (`app/schemas/admin.py`). */
export type FeatureFlag = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type CreateFlagPayload = {
  key: string;
  name: string;
  description?: string | null;
  enabled?: boolean;
};

export type UpdateFlagPayload = {
  id: string;
  name?: string;
  description?: string | null;
  enabled?: boolean;
};

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminUsers: builder.query<AdminUserListResponse, AdminUsersQueryParams | void>({
      query: (params) => ({
        url: "/admin/users",
        method: "GET",
        params: params || undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ id }) => ({ type: "AdminUser" as const, id })),
              { type: "AdminUser" as const, id: "LIST" },
            ]
          : [{ type: "AdminUser" as const, id: "LIST" }],
    }),

    updateAdminUser: builder.mutation<AdminUser, UpdateAdminUserPayload>({
      query: ({ id, ...data }) => ({
        url: `/admin/users/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "AdminUser", id },
        { type: "AdminUser", id: "LIST" },
      ],
    }),

    getAdminFlags: builder.query<FeatureFlag[], void>({
      query: () => ({
        url: "/admin/flags",
        method: "GET",
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "FeatureFlag" as const, id })),
              { type: "FeatureFlag" as const, id: "LIST" },
            ]
          : [{ type: "FeatureFlag" as const, id: "LIST" }],
    }),

    getPublicFlags: builder.query<Record<string, boolean>, void>({
      query: () => ({
        url: "/flags",
        method: "GET",
      }),
      providesTags: [{ type: "FeatureFlag", id: "MAP" }],
    }),

    createFlag: builder.mutation<FeatureFlag, CreateFlagPayload>({
      query: (data) => ({
        url: "/admin/flags",
        method: "POST",
        data,
      }),
      invalidatesTags: [
        { type: "FeatureFlag", id: "LIST" },
        { type: "FeatureFlag", id: "MAP" },
      ],
    }),

    updateFlag: builder.mutation<FeatureFlag, UpdateFlagPayload>({
      query: ({ id, ...data }) => ({
        url: `/admin/flags/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "FeatureFlag", id },
        { type: "FeatureFlag", id: "LIST" },
        { type: "FeatureFlag", id: "MAP" },
      ],
    }),

    deleteFlag: builder.mutation<void, string>({
      query: (id) => ({
        url: `/admin/flags/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "FeatureFlag", id },
        { type: "FeatureFlag", id: "LIST" },
        { type: "FeatureFlag", id: "MAP" },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetAdminUsersQuery,
  useUpdateAdminUserMutation,
  useGetAdminFlagsQuery,
  useGetPublicFlagsQuery,
  useCreateFlagMutation,
  useUpdateFlagMutation,
  useDeleteFlagMutation,
} = adminApi;
