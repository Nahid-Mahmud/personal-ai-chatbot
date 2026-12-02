import { ChatApiMessage } from "@/types/chat";

/**
 * Error thrown by callOpenRouter with an optional HTTP status code from /api/chat.
 */
export class OpenRouterError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "OpenRouterError";
    this.status = status;
  }
}

/**
 * Sends chat messages to the server-side /api/chat proxy and streams the assistant content.
 */
export async function callOpenRouter(
  messages: Array<Pick<ChatApiMessage, "role" | "content">>,
  model: string,
  onChunk?: (chunk: string) => void,
  signal?: AbortSignal
): Promise<string> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
      }),
      signal,
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new OpenRouterError(data?.error || `Request failed with status ${response.status}`, response.status);
    }

    if (!response.body) {
      throw new OpenRouterError("Received an empty response stream from /api/chat.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullContent = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        if (chunk.length > 0) {
          fullContent += chunk;
          onChunk?.(chunk);
        }
      }

      const trailing = decoder.decode();
      if (trailing.length > 0) {
        fullContent += trailing;
        onChunk?.(trailing);
      }
    } finally {
      reader.releaseLock();
    }

    if (fullContent.length === 0) {
      throw new OpenRouterError("Received an empty response from /api/chat.");
    }

    return fullContent;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    console.warn("OpenRouter request failed:", error);
    throw error;
  }
}
