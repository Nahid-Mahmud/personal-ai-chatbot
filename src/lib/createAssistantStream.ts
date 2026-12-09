import {
  addMessage,
  appendMessageContent,
  appendMessageReasoning,
  finalizeMessageReasoning,
} from "@/redux/features/chatSlice";
import type { AppDispatch } from "@/redux/store";
import type { StreamChunk } from "@/types/chat";

export interface AssistantStream {
  push: (chunk: StreamChunk) => void;
  finish: (result?: { content: string; reasoning: string }) => void;
  fail: (errorText: string) => void;
}

export function createAssistantStream(dispatch: AppDispatch): AssistantStream {
  const assistantId = crypto.randomUUID();
  let hasCreatedAssistantMessage = false;
  let pendingReasoning = "";
  let pendingContent = "";
  let flushRafId: number | null = null;
  let reasoningStartedAt: number | null = null;
  let reasoningFinalized = false;

  const cancelScheduledFlush = () => {
    if (flushRafId !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(flushRafId);
      flushRafId = null;
    }
  };

  const finalizeReasoningIfNeeded = () => {
    if (hasCreatedAssistantMessage && reasoningStartedAt !== null && !reasoningFinalized) {
      reasoningFinalized = true;
      dispatch(
        finalizeMessageReasoning({
          id: assistantId,
          durationMs: Date.now() - reasoningStartedAt,
        })
      );
    }
  };

  const flush = () => {
    cancelScheduledFlush();
    if (!pendingReasoning && !pendingContent) return;

    const toReasoning = pendingReasoning;
    const toContent = pendingContent;
    pendingReasoning = "";
    pendingContent = "";

    if (!hasCreatedAssistantMessage) {
      hasCreatedAssistantMessage = true;
      dispatch(
        addMessage({
          id: assistantId,
          role: "assistant",
          content: toContent,
          reasoning: toReasoning || undefined,
          isReasoningStreaming: Boolean(toReasoning && !toContent),
          timestamp: Date.now(),
        })
      );
      return;
    }

    if (toReasoning) {
      dispatch(appendMessageReasoning({ id: assistantId, chunk: toReasoning }));
    }
    if (toContent) {
      finalizeReasoningIfNeeded();
      dispatch(appendMessageContent({ id: assistantId, chunk: toContent }));
    }
  };

  const push = (chunk: StreamChunk) => {
    if (!chunk.text) return;
    if (chunk.type === "reasoning") {
      reasoningStartedAt ??= Date.now();
      pendingReasoning += chunk.text;
    } else {
      pendingContent += chunk.text;
    }

    if (typeof window === "undefined") {
      flush();
      return;
    }
    if (flushRafId === null) {
      flushRafId = window.requestAnimationFrame(() => {
        flushRafId = null;
        flush();
      });
    }
  };

  const finish = (result?: { content: string; reasoning: string }) => {
    flush();
    finalizeReasoningIfNeeded();

    if (!hasCreatedAssistantMessage && result && (result.content || result.reasoning)) {
      hasCreatedAssistantMessage = true;
      dispatch(
        addMessage({
          id: assistantId,
          role: "assistant",
          content: result.content,
          reasoning: result.reasoning || undefined,
          isReasoningStreaming: false,
          timestamp: Date.now(),
        })
      );
    }
  };

  const fail = (errorText: string) => {
    flush();
    finalizeReasoningIfNeeded();

    if (hasCreatedAssistantMessage) {
      dispatch(appendMessageContent({ id: assistantId, chunk: `\n\n_${errorText}_` }));
    } else {
      dispatch(
        addMessage({
          id: crypto.randomUUID(),
          role: "assistant",
          content: errorText,
          timestamp: Date.now(),
          isError: true,
        })
      );
    }
  };

  return { push, finish, fail };
}
