type RequestError = { status?: number; data?: { message?: string } };

/** The HTTP status of a failed request. Undefined when the backend did not answer. */
export function getErrorStatus(error: unknown) {
  return (error as RequestError | undefined)?.status;
}

/**
 * The text to show when a request fails. The backend writes a clear message when it refuses
 * a request (4xx) or when a service is off (503). For other errors it shows the fallback.
 */
export function getErrorMessage(error: unknown, fallback: string) {
  const { status = 0, data } = (error ?? {}) as RequestError;
  const isClear = (status >= 400 && status < 500) || status === 503;
  return (isClear && data?.message) || fallback;
}
