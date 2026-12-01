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
      }),
    });

    if (!response.ok) {
      const errorData = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      return NextResponse.json(
        { error: errorData?.error?.message || `OpenRouter request failed with status ${response.status}` },
        { status: response.status }
      );
    }

    const data = (await response.json().catch(() => null)) as {
      model?: string;
      choices?: Array<{ message?: { content?: unknown } }>;
    } | null;

    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content) {
      return NextResponse.json({ error: "OpenRouter returned an empty or unexpected response." }, { status: 502 });
    }

    return NextResponse.json({ content, model: data?.model ?? body.model }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to reach OpenRouter." },
      { status: 502 }
    );
  }
}
