import type { NotebookMessage } from "@/types/notebook";

/** Limits from the backend's `app/core/ai_models.py`. */
export const MAX_SOURCES_PER_NOTEBOOK = 20;
export const MAX_SOURCES_PER_QUESTION = 10;
const MAX_HISTORY_MESSAGES = 10;

export type NotebookChatTurn = Pick<NotebookMessage, "role" | "content">;

/** Builds the text-only messages for a notebook question, ending with the question itself. */
export function buildNotebookMessages(history: NotebookMessage[], question: string): NotebookChatTurn[] {
  const turns = history
    .filter((message) => !message.isError && message.content.trim())
    .map(({ role, content }) => ({ role, content }));
  return [...turns, { role: "user" as const, content: question.trim() }].slice(-MAX_HISTORY_MESSAGES);
}
