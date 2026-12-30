import { DEFAULT_MODEL_ID } from "@/data/models";
import { buildNotebookMessages } from "@/lib/notebookPayload";
import { useAskNotebookMutation } from "@/redux/features/notebook/notebook.api";
import {
  addNotebookMessage,
  clearNotebookChat,
  selectNotebookMessages,
} from "@/redux/features/notebookChatSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { useEffect, useRef } from "react";

export function useNotebookChat(notebookId: string) {
  const dispatch = useAppDispatch();
  const messages = useAppSelector(selectNotebookMessages(notebookId));
  const reasoningEnabled = useAppSelector((state) => state.model?.reasoningEnabled ?? false);
  const [askNotebook, { isLoading: isTyping }] = useAskNotebookMutation();
  const activeRequestRef = useRef<{ abort: () => void } | null>(null);

  useEffect(() => {
    return () => {
      activeRequestRef.current?.abort();
      activeRequestRef.current = null;
    };
  }, []);

  const ask = async (question: string, selectedIds: string[]) => {
    const content = question.trim();
    if (!content || activeRequestRef.current || selectedIds.length === 0) return;

    // Built before the question is added to the history, or it would be sent twice.
    const apiMessages = buildNotebookMessages(messages, content);
    dispatch(
      addNotebookMessage({
        notebookId,
        message: { id: crypto.randomUUID(), role: "user", content, timestamp: Date.now() },
      })
    );

    const request = askNotebook({
      notebookId,
      model: DEFAULT_MODEL_ID,
      source_ids: selectedIds,
      messages: apiMessages,
      reasoning: { enabled: reasoningEnabled },
    });
    activeRequestRef.current = request;
    await request;
    if (activeRequestRef.current === request) activeRequestRef.current = null;
  };

  const stop = () => activeRequestRef.current?.abort();

  const clear = () => dispatch(clearNotebookChat({ notebookId }));

  return { messages, isTyping, ask, stop, clear };
}
