type Message = {
  role: "assistant" | "user" | "system";
  content: string;
};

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
 * Sends chat messages to the server-side /api/chat proxy and returns the assistant content.
 */
export async function callOpenRouter(messages: Message[], model: string): Promise<string> {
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
    });

    const data = (await response.json().catch(() => null)) as { content?: unknown; error?: string } | null;

    if (!response.ok) {
      throw new OpenRouterError(data?.error || `Request failed with status ${response.status}`, response.status);
    }

    if (typeof data?.content !== "string" || data.content.length === 0) {
      throw new OpenRouterError("Received an empty response from /api/chat.");
    }

    return data.content;
  } catch (error) {
    console.error("Error calling OpenRouter:", error);
    throw error;
  }
}
