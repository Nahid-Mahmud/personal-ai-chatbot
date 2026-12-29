import { axiosInstance } from "@/redux/axios";
import { ChatApiMessage, StreamChunk } from "@/types/chat";

export interface StreamResult {
  content: string;
  reasoning: string;
}

export interface OpenRouterRequestOptions {
  reasoning?: { enabled: boolean };
  contextId?: string;
}

/**
 * Error thrown by callOpenRouter with an optional HTTP status code from the chat endpoint.
 */
export class OpenRouterError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "OpenRouterError";
    this.status = status;
  }
}

function getChatEndpointUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new OpenRouterError("NEXT_PUBLIC_BACKEND_URL is not configured.");
  }
  return `${baseUrl}/chat`;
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
  const endpointUrl = getChatEndpointUrl();
  const payload = JSON.stringify({
    model,
    messages,
    ...(options?.reasoning ? { reasoning: options.reasoning } : {}),
    ...(options?.contextId ? { context_id: options.contextId } : {}),
  });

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
        await axiosInstance.post("/auth/refresh");
        response = await doFetch();
      } catch {
        // Leave original 401 response to surface below.
      }
    }

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new OpenRouterError(data?.error || `Request failed with status ${response.status}`, response.status);
    }

    if (!response.body) {
      throw new OpenRouterError("Received an empty response stream from the chat endpoint.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let fullContent = "";
    let fullReasoning = "";

    const processLine = (line: string) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      try {
        const parsed = JSON.parse(trimmed) as Partial<StreamChunk>;
        if ((parsed.type === "reasoning" || parsed.type === "content") && typeof parsed.text === "string") {
          const chunk: StreamChunk = { type: parsed.type, text: parsed.text };
          if (chunk.type === "reasoning") {
            fullReasoning += chunk.text;
          } else {
            fullContent += chunk.text;
          }
          onChunk?.(chunk);
        }
      } catch {
        // Ignore incomplete NDJSON lines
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
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        processLine(buffer);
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
