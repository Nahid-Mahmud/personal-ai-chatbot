import { NextResponse } from "next/server";
import { AI_MODELS } from "@/data/models";

type ChatRole = "assistant" | "user" | "system";

interface ChatMessageInput {
  role: ChatRole;
  content: string;
}

const ALLOWED_ROLES = new Set<string>(["assistant", "user", "system"]);
const ALLOWED_MODELS = new Set<string>(AI_MODELS.map((m) => m.model));

function isValidMessage(value: unknown): value is ChatMessageInput {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.role === "string" &&
    ALLOWED_ROLES.has(candidate.role) &&
    typeof candidate.content === "string"
  );
}

/**
 * Proxies chat completion requests to OpenRouter using the server-only OPENROUTER_API_KEY.
 */
export async function POST(request: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server OpenRouter API key is not configured (OPENROUTER_API_KEY)." },
      { status: 500 }
    );
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0 || !body.messages.every(isValidMessage)) {
    return NextResponse.json({ error: "Request body must include a non-empty messages array." }, { status: 400 });
  }

  if (typeof body.model !== "string" || !ALLOWED_MODELS.has(body.model)) {
    return NextResponse.json({ error: "Selected model is not supported." }, { status: 400 });
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || request.headers.get("origin") || "http://localhost:3000",
        "X-Title": "Personal Chatbot",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: body.model,
        messages: body.messages,
        stream: true,
      }),
      signal: request.signal,
    });

    if (!response.ok) {
      const errorData = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      return NextResponse.json(
        { error: errorData?.error?.message || `OpenRouter request failed with status ${response.status}` },
        { status: response.status }
      );
    }

    if (!response.body) {
      return NextResponse.json({ error: "OpenRouter returned an empty response stream." }, { status: 502 });
    }

    const upstreamBody = response.body;
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const reader = upstreamBody.getReader();
        let buffer = "";

        const processLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data: ")) return;
          const payload = trimmed.slice(6);
          if (payload === "[DONE]") return;

          try {
            const parsed = JSON.parse(payload) as {
              choices?: Array<{ delta?: { content?: unknown } }>;
            };
            const token = parsed.choices?.[0]?.delta?.content;
            if (typeof token === "string" && token.length > 0) {
              controller.enqueue(encoder.encode(token));
            }
          } catch {
            // Ignore incomplete or malformed SSE JSON frames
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

          controller.close();
        } catch (err) {
          if (request.signal.aborted) {
            controller.close();
          } else {
            controller.error(err);
          }
        } finally {
          reader.releaseLock();
        }
      },
      cancel() {
        upstreamBody.cancel().catch(() => {});
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to reach OpenRouter." },
      { status: 502 }
    );
  }
}
