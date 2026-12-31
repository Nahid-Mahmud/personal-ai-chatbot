import { refreshSession } from "@/redux/axios";
import { ChatApiMessage, StreamChunk } from "@/types/chat";
import type { Citation } from "@/types/notebook";

export interface StreamResult {
  content: string;
  reasoning: string;
}

export interface OpenRouterRequestOptions {
  reasoning?: { enabled: boolean };
  contextId?: string;
}

interface StreamChatEndpointOptions {
  path: string;
  body: Record<string, unknown>;
  onChunk?: (chunk: StreamChunk) => void;
  onSources?: (sources: Citation[]) => void;
  signal?: AbortSignal;
}

/**
 * Error thrown by the streaming chat endpoints with an optional HTTP status code.
 * `detail` is set only when the backend rejected the request with a FastAPI `detail` string.
 */
export class OpenRouterError extends Error {
  readonly status?: number;
  readonly detail?: string;

  constructor(message: string, status?: number, detail?: string) {
    super(message);
    this.name = "OpenRouterError";
    this.status = status;
    this.detail = detail;
  }
}

export function getEndpointUrl(path: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new OpenRouterError("NEXT_PUBLIC_BACKEND_URL is not configured.");
  }
  return `${baseUrl}${path}`;
}

/**
 * Sends chat messages to the backend /chat proxy and streams typed chunks.
 */
export async function callOpenRouter(
  messages: Array<Pick<ChatApiMessage, "role" | "content">>,
  model: string,
  onChunk?: (chunk: StreamChunk) => void,
  signal?: AbortSignal,
  options?: OpenRouterRequestOptions,
): Promise<StreamResult> {
  return streamChatEndpoint({
    path: "/chat",
    body: {
      model,
      messages,
      ...(options?.reasoning ? { reasoning: options.reasoning } : {}),
      ...(options?.contextId ? { context_id: options.contextId } : {}),
    },
    onChunk,
    signal,
  });
}

/**
 * Posts to a backend endpoint that answers with the NDJSON chat stream and returns the full text.
 */
export async function streamChatEndpoint({
  path,
  body,
  onChunk,
  onSources,
  signal,
}: StreamChatEndpointOptions): Promise<StreamResult> {
  const endpointUrl = getEndpointUrl(path);
  const payload = JSON.stringify(body);

  const doFetch = () =>
    fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: payload,
      signal,
    });

  try {
    let response = await doFetch();

    // Match axiosInstance behavior: try a single cookie refresh on 401.
    if (response.status === 401 && !signal?.aborted) {
      try {
        await refreshSession();
        response = await doFetch();
      } catch {
        // Leave original 401 response to surface below.
      }
    }

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string; detail?: unknown } | null;
      const detail = typeof data?.detail === "string" ? data.detail : undefined;
      throw new OpenRouterError(
        data?.error || detail || `Request failed with status ${response.status}`,
        response.status,
        detail,
      );
    }

    if (!response.body) {
      throw new OpenRouterError("Received an empty response stream from the chat endpoint.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let fullContent = "";
    let fullReasoning = "";

    let streamError: OpenRouterError | null = null;

    const processLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(trimmed) as Record<string, unknown>;
      } catch {
        // Ignore incomplete NDJSON lines
        return;
      }

      if (parsed.type === "error") {
        const message =
          typeof parsed.error === "string" && parsed.error
            ? parsed.error
            : "The AI provider aborted the response.";
        const status = typeof parsed.status === "number" ? parsed.status : 502;
        streamError = new OpenRouterError(message, status);
        return;
      }

      if (parsed.type === "sources" && Array.isArray(parsed.sources)) {
        onSources?.(parsed.sources as Citation[]);
        return;
      }

      if ((parsed.type === "reasoning" || parsed.type === "content") && typeof parsed.text === "string") {
        const chunk: StreamChunk = { type: parsed.type, text: parsed.text };
        if (chunk.type === "reasoning") {
          fullReasoning += chunk.text;
        } else {
          fullContent += chunk.text;
        }
        onChunk?.(chunk);
      }
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          processLine(line);
          if (streamError) {
            throw streamError;
          }
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        processLine(buffer);
        if (streamError) {
          throw streamError;
        }
      }
    } finally {
      reader.releaseLock();
    }

    if (fullContent.length === 0 && fullReasoning.length === 0) {
      throw new OpenRouterError("Received an empty response from the chat endpoint.");
    }

    return { content: fullContent, reasoning: fullReasoning };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    console.warn("OpenRouter request failed:", error);
    throw error;
  }
}
