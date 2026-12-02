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

export type ChatApiContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type ChatApiContent = string | ChatApiContentPart[];

export interface ChatApiMessage {
  role: "assistant" | "user" | "system";
  content: ChatApiContent;
  images?: string[];
}

export interface Message {
  id: string;
  role: "user" | "system";
  content: string;
  timestamp: string;
  isError?: boolean;
  images?: ImageAttachment[];
}

export interface Conversation {
  id: string;
  title: string;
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
