export interface ImageAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
}

export interface PendingImageAttachment extends ImageAttachment {
  blob: Blob;
  previewUrl: string;
}

export interface PdfAttachment {
  id: string;
  name: string;
  mimeType: "application/pdf";
  size: number;
}

export interface PendingPdfAttachment extends PdfAttachment {
  blob: Blob;
}

export type ChatApiContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file: { filename: string; file_data: string } };

export type ChatApiContent = string | ChatApiContentPart[];

export interface ChatApiMessage {
  role: "assistant" | "user" | "system";
  content: ChatApiContent;
}

export type StreamChunk =
  | { type: "reasoning"; text: string }
  | { type: "content"; text: string };

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  isError?: boolean;
  images?: ImageAttachment[];
  pdfs?: PdfAttachment[];
  reasoning?: string;
  reasoningDurationMs?: number;
  isReasoningStreaming?: boolean;
}

export type ConversationTitleSource = "default" | "fallback" | "auto" | "manual";

export interface Conversation {
  id: string;
  title: string;
  titleSource?: ConversationTitleSource;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface Context {
  id: string;
  title: string;
  content: string;
}

export interface AIModel {
  id: string;
  name: string;
  description?: string;
}
