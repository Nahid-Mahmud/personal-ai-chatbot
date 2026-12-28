type FastApiValidationItem = { msg?: string };
type RequestError = {
  status?: number;
  data?: {
    message?: string;
    detail?: string | FastApiValidationItem[];
  };
};

/** The HTTP status of a failed request. Undefined when the backend did not answer. */
export function getErrorStatus(error: unknown) {
  return (error as RequestError | undefined)?.status;
}

/**
 * The text to show when a request fails. Reads FastAPI `detail` (string or 422 array)
 * and `message` on 4xx/503 responses; otherwise falls back to `fallback`.
 */
export function getErrorMessage(error: unknown, fallback: string) {
  const { status = 0, data } = (error ?? {}) as RequestError;
  const isClear = (status >= 400 && status < 500) || status === 503;
  if (!isClear || !data) return fallback;

  if (typeof data.detail === "string" && data.detail.trim()) {
    return data.detail;
  }
  if (Array.isArray(data.detail)) {
    const firstMsg = data.detail.find((item) => typeof item?.msg === "string" && item.msg.trim())?.msg;
    if (firstMsg) return firstMsg;
  }
  if (typeof data.message === "string" && data.message.trim()) {
    return data.message;
  }
  return fallback;
}
