export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

/** The body of every successful backend response. */
export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  statusCode: number;
};

/** The same, for a list that comes in pages. */
export type PaginatedResponse<T> = ApiResponse<T[]> & { meta: PageMeta };
