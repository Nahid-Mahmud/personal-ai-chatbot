import { baseApi } from "@/redux/baseApi";

/** Matches backend `ContextRead` schema (`app/schemas/context.py`). */
export type ChatContext = {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

/** Matches backend `ContextCreate` schema (`app/schemas/context.py`). */
export type CreateContextPayload = {
  title: string;
  content: string;
};

/** Matches backend `ContextUpdate` schema (`app/schemas/context.py`). */
export type UpdateContextPayload = {
  id: string;
  title?: string | null;
  content?: string | null;
};

/**
 * Chat context endpoints backed by `/api/v1/contexts` (`app/api/routes/contexts.py`).
 * Responses are returned directly without an `ApiResponse` wrapper.
 */
export const contextApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getContexts: builder.query<ChatContext[], void>({
      query: () => ({
        url: "/contexts",
        method: "GET",
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "Context" as const, id })),
              { type: "Context" as const, id: "LIST" },
            ]
          : [{ type: "Context" as const, id: "LIST" }],
    }),

    getContext: builder.query<ChatContext, string>({
      query: (id) => ({
        url: `/contexts/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Context", id }],
    }),

    createContext: builder.mutation<ChatContext, CreateContextPayload>({
      query: (data) => ({
        url: "/contexts",
        method: "POST",
        data,
      }),
      invalidatesTags: [{ type: "Context", id: "LIST" }],
    }),

    updateContext: builder.mutation<ChatContext, UpdateContextPayload>({
      query: ({ id, ...data }) => ({
        url: `/contexts/${id}`,
        method: "PATCH",
        data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Context", id },
        { type: "Context", id: "LIST" },
      ],
    }),

    deleteContext: builder.mutation<void, string>({
      query: (id) => ({
        url: `/contexts/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: "Context", id },
        { type: "Context", id: "LIST" },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetContextsQuery,
  useLazyGetContextsQuery,
  useGetContextQuery,
  useLazyGetContextQuery,
  useCreateContextMutation,
  useUpdateContextMutation,
  useDeleteContextMutation,
} = contextApi;
