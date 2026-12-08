import { NextResponse } from "next/server";
import { AI_MODELS } from "@/data/models";
import { ChatApiContent, ChatApiContentPart } from "@/types/chat";

type ChatRole = "assistant" | "user" | "system";

interface SanitizedMessage {
  role: ChatRole;
  content: ChatApiContent;
}

const ALLOWED_ROLES = new Set<string>(["assistant", "user", "system"]);
const ALLOWED_MODELS = new Set<string>(AI_MODELS.map((m) => m.model));
const DATA_IMAGE_URL_REGEX = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const DATA_PDF_URL_REGEX = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/;
const MAX_TEXT_PART_CHARS = 100_000;
const MAX_IMAGE_DATA_URL_CHARS = 1_500_000;
const MAX_PDF_DATA_URL_CHARS = 2_850_000;
const MAX_FILENAME_CHARS = 255;
const MAX_IMAGES_PER_MESSAGE = 4;
const MAX_TOTAL_IMAGES_IN_REQUEST = 8;
const MAX_PDFS_PER_MESSAGE = 1;
const MAX_TOTAL_PDFS_IN_REQUEST = 1;
const MAX_TOTAL_IMAGE_CHARS_IN_REQUEST = 5_000_000;
const ALLOWED_REASONING_EFFORTS = new Set([
  "none",
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
]);

function extractReasoningDelta(
  delta: Record<string, unknown> | undefined
): string {
  if (typeof delta?.reasoning === "string") return delta.reasoning;
  if (typeof delta?.reasoning_content === "string") return delta.reasoning_content;

  if (Array.isArray(delta?.reasoning_details)) {
    return delta.reasoning_details
      .map((item) => {
        if (typeof item !== "object" || item === null) return "";
        const record = item as Record<string, unknown>;
        if (typeof record.text === "string") return record.text;
        if (typeof record.summary === "string") return record.summary;
        return "";
      })
      .join("");
  }

  return "";
}

function sanitizeReasoning(
  value: unknown
): { effort: string } | { max_tokens: number } | { enabled: boolean } | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const candidate = value as Record<string, unknown>;

  if (typeof candidate.enabled === "boolean") {
    return { enabled: candidate.enabled };
  }

  if (
    typeof candidate.effort === "string" &&
    ALLOWED_REASONING_EFFORTS.has(candidate.effort)
  ) {
    return { effort: candidate.effort };
  }

  if (
    typeof candidate.max_tokens === "number" &&
    Number.isFinite(candidate.max_tokens) &&
    candidate.max_tokens > 0
  ) {
    return { max_tokens: Math.floor(candidate.max_tokens) };
  }

  return undefined;
}

function sanitizeContentPart(
  part: unknown
): { part?: ChatApiContentPart; imageChars?: number; pdfChars?: number; error?: string } {
  if (typeof part !== "object" || part === null) {
    return { error: "Message content part must be an object." };
  }

  const candidate = part as Record<string, unknown>;
  if (candidate.type === "text") {
    if (typeof candidate.text !== "string" || candidate.text.length > MAX_TEXT_PART_CHARS) {
      return { error: "Text content part must be a valid string within length limits." };
    }
    return { part: { type: "text", text: candidate.text } };
  }

  if (candidate.type === "image_url") {
    if (typeof candidate.image_url !== "object" || candidate.image_url === null) {
      return { error: "image_url part must include an image_url object." };
    }
    const imageUrlObj = candidate.image_url as Record<string, unknown>;
    if (typeof imageUrlObj.url !== "string" || !DATA_IMAGE_URL_REGEX.test(imageUrlObj.url)) {
      return { error: "Image URL must be a valid base64 image data URL (PNG, JPEG, WebP, or GIF)." };
    }
    if (imageUrlObj.url.length > MAX_IMAGE_DATA_URL_CHARS) {
      return { error: "Individual image payload exceeds size limit." };
    }
    return {
      part: { type: "image_url", image_url: { url: imageUrlObj.url } },
      imageChars: imageUrlObj.url.length,
    };
  }

  if (candidate.type === "file") {
    if (typeof candidate.file !== "object" || candidate.file === null) {
      return { error: "file part must include a file object." };
    }
    const fileObj = candidate.file as Record<string, unknown>;
    if (
      typeof fileObj.filename !== "string" ||
      fileObj.filename.trim().length === 0 ||
      fileObj.filename.length > MAX_FILENAME_CHARS
    ) {
      return { error: "PDF filename must be a non-empty string within length limits." };
    }
    if (typeof fileObj.file_data !== "string" || !DATA_PDF_URL_REGEX.test(fileObj.file_data)) {
      return { error: "PDF file_data must be a valid base64 PDF data URL." };
    }
    if (fileObj.file_data.length > MAX_PDF_DATA_URL_CHARS) {
      return { error: "PDF payload exceeds 2 MB size limit." };
    }
    return {
      part: {
        type: "file",
        file: {
          filename: fileObj.filename.trim(),
          file_data: fileObj.file_data,
        },
      },
      pdfChars: fileObj.file_data.length,
    };
  }

  return { error: "Unsupported message content part type." };
}

function sanitizeMessages(
  rawMessages: unknown[]
): { messages?: SanitizedMessage[]; error?: string; status?: number } {
  const sanitized: SanitizedMessage[] = [];
  let totalImages = 0;
  let totalPdfs = 0;
  let totalMediaChars = 0;

  for (const raw of rawMessages) {
    if (typeof raw !== "object" || raw === null) {
      return { error: "Each message must be an object.", status: 400 };
    }

    const candidate = raw as Record<string, unknown>;
    if (typeof candidate.role !== "string" || !ALLOWED_ROLES.has(candidate.role)) {
      return { error: "Invalid message role.", status: 400 };
    }

    const role = candidate.role as ChatRole;

    if (typeof candidate.content === "string") {
      if (candidate.content.length > MAX_TEXT_PART_CHARS) {
        return { error: "Message content exceeds maximum length.", status: 400 };
      }
      sanitized.push({ role, content: candidate.content });
      continue;
    }

    if (Array.isArray(candidate.content) && candidate.content.length > 0 && role === "user") {
      const parts: ChatApiContentPart[] = [];
      let messageImages = 0;
      let messagePdfs = 0;

      for (const rawPart of candidate.content) {
        const result = sanitizeContentPart(rawPart);
        if (result.error || !result.part) {
          return { error: result.error ?? "Invalid message content part.", status: 400 };
        }
        if (result.imageChars !== undefined) {
          messageImages += 1;
          totalImages += 1;
          totalMediaChars += result.imageChars;

          if (messageImages > MAX_IMAGES_PER_MESSAGE) {
            return { error: `At most ${MAX_IMAGES_PER_MESSAGE} images are allowed per message.`, status: 400 };
          }
          if (totalImages > MAX_TOTAL_IMAGES_IN_REQUEST) {
            return { error: "Too many images in request.", status: 400 };
          }
          if (totalMediaChars > MAX_TOTAL_IMAGE_CHARS_IN_REQUEST) {
            return { error: "Total attachment payload exceeds limit.", status: 413 };
          }
        }
        if (result.pdfChars !== undefined) {
          messagePdfs += 1;
          totalPdfs += 1;
          totalMediaChars += result.pdfChars;

          if (messagePdfs > MAX_PDFS_PER_MESSAGE) {
            return { error: `At most ${MAX_PDFS_PER_MESSAGE} PDF is allowed per message.`, status: 400 };
          }
          if (totalPdfs > MAX_TOTAL_PDFS_IN_REQUEST) {
            return { error: "At most 1 PDF is allowed per request.", status: 400 };
          }
          if (totalMediaChars > MAX_TOTAL_IMAGE_CHARS_IN_REQUEST) {
            return { error: "Total attachment payload exceeds limit.", status: 413 };
          }
        }
        parts.push(result.part);
      }

      sanitized.push({ role, content: parts });
      continue;
    }

    return { error: "Request body must include valid message content.", status: 400 };
  }

  return { messages: sanitized };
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
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: "Request body must include a non-empty messages array." }, { status: 400 });
  }

  const sanitized = sanitizeMessages(body.messages);
  if (!sanitized.messages) {
    return NextResponse.json(
      { error: sanitized.error ?? "Invalid messages payload." },
      { status: sanitized.status ?? 400 }
    );
  }

  if (typeof body.model !== "string" || !ALLOWED_MODELS.has(body.model)) {
    return NextResponse.json({ error: "Selected model is not supported." }, { status: 400 });
  }

  try {
    const reasoning = sanitizeReasoning(body.reasoning) ?? { enabled: false };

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
        messages: sanitized.messages,
        stream: true,
        reasoning,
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
              choices?: Array<{ delta?: Record<string, unknown> }>;
            };
            const delta = parsed.choices?.[0]?.delta;
            const reasoningText = extractReasoningDelta(delta);
            const contentText =
              typeof delta?.content === "string" ? delta.content : "";

            if (reasoningText.length > 0) {
              controller.enqueue(
                encoder.encode(
                  JSON.stringify({ type: "reasoning", text: reasoningText }) + "\n"
                )
              );
            }

            if (contentText.length > 0) {
              controller.enqueue(
                encoder.encode(
                  JSON.stringify({ type: "content", text: contentText }) + "\n"
                )
              );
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
        "Content-Type": "application/x-ndjson; charset=utf-8",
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
