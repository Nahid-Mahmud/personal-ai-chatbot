// send request to Ollama , local ai

import { ChatApiMessage, StreamChunk } from "@/types/chat";
import type { StreamResult } from "@/utils/callOpenRouter";

export async function callOllama(
  messages: ChatApiMessage[],
  model: string = "qwen2.5-coder:7b",
  context?: string, // optional system-level context
  onChunk?: (chunk: StreamChunk) => void,
  signal?: AbortSignal
): Promise<StreamResult> {
  try {
    // If there's a system context, add it as a system message at the beginning
    const formattedMessages = messages.map((message) => ({
      role: message.role,
      content:
        typeof message.content === "string"
          ? message.content
          : message.content
              .filter((part): part is { type: "text"; text: string } => part.type === "text")
              .map((part) => part.text)
              .join("\n"),
      ...(message.images && message.images.length > 0 ? { images: message.images } : {}),
    }));

    const response = await fetch("http://localhost:11434/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: formattedMessages,
        stream: true,
        context,
        // keep_alive: "20m",
      }),
      signal,
    });

    if (!response.ok) {
      const errorData = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errorData?.error || "Failed to get response from Ollama");
    }

    if (!response.body) {
      throw new Error("Ollama returned an empty response stream");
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
        const parsed = JSON.parse(trimmed) as {
          message?: { content?: unknown; thinking?: unknown };
        };
        const thinking = parsed?.message?.thinking;
        if (typeof thinking === "string" && thinking.length > 0) {
          fullReasoning += thinking;
          onChunk?.({ type: "reasoning", text: thinking });
        }

        const token = parsed?.message?.content;
        if (typeof token === "string" && token.length > 0) {
          fullContent += token;
          onChunk?.({ type: "content", text: token });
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

    return { content: fullContent, reasoning: fullReasoning };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    console.warn("Ollama request failed:", error);
    throw error;
  }
}

// The capitalizeRole function is no longer needed since we're using the messages array directly
