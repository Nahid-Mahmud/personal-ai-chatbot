"use client";

import {
  Conversation,
  ImageAttachment,
  Message,
  PdfAttachment,
  PendingImageAttachment,
  PendingPdfAttachment,
} from "@/types/chat";
import { useEffect, useRef, useState } from "react";
import { ChatInput } from "./ChatInput";
import { ChatMessages } from "./ChatMessages";

import { DEFAULT_MODEL_ID } from "@/data/models";
import { buildApiMessages } from "@/lib/chatPayload";
import { saveImageRecord } from "@/lib/imageStorage";
import { RootState } from "@/redux/store";
import { callOpenRouter } from "@/utils/callOpenRouter";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { addMessage, appendMessageContent, selectConversation } from "@/redux/features/chatSlice";
import { callOllama } from "@/utils/callOllamaLocalAI";
import { getFriendlyErrorMessage } from "@/utils/getFriendlyErrorMessage";
import { toast } from "react-toastify";

function createTimestamp(): string {
  return new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

const EMPTY_MESSAGES: Message[] = [];
const EMPTY_CONVERSATIONS: Conversation[] = [];

export function ChatInterface({ conversationId }: { conversationId?: string } = {}) {
  const dispatch = useDispatch();
  const router = useRouter();
  const [isTyping, setIsTyping] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const syncedConversationIdRef = useRef<string | undefined>(undefined);

  const useLocalAi = useSelector((state: RootState) => state.localAi.localAi);
  const localAiModel = useSelector((state: RootState) => state.localAi.localAiModel);

  // Get active conversation messages from Redux store
  const conversations: Conversation[] = useSelector(
    (state: RootState) => state.chat?.conversations ?? EMPTY_CONVERSATIONS
  );
  const activeConversationId: string | undefined = useSelector(
    (state: RootState) => state.chat?.activeConversationId
  );
  const activeConversation: Conversation | undefined = useSelector((state: RootState) => {
    const list: Conversation[] | undefined = state.chat?.conversations;
    if (!list || list.length === 0) return undefined;
    const targetId = conversationId ?? state.chat?.activeConversationId;
    return list.find((c) => c.id === targetId) ?? list[0];
  });
  const messages = activeConversation?.messages ?? EMPTY_MESSAGES;
  const contextsFormReduxStore = useSelector((state: RootState) => state?.context?.contexts);
  const selectedContextFromReduxStore = useSelector((state: RootState) => state?.context?.selectedContext);

  useEffect(() => {
    if (!conversationId) {
      syncedConversationIdRef.current = undefined;
      return;
    }
    const exists = conversations.some((c) => c.id === conversationId);
    if (exists) {
      if (syncedConversationIdRef.current !== conversationId) {
        syncedConversationIdRef.current = conversationId;
        if (activeConversationId !== conversationId) {
          dispatch(selectConversation({ id: conversationId }));
        }
      }
    } else if (conversations.length > 0) {
      router.replace("/chat");
    }
  }, [conversationId, conversations, activeConversationId, dispatch, router]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setIsTyping(false);
    };
  }, [activeConversationId]);

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
  };

  const handleSendMessage = async (
    content: string,
    pendingImages: PendingImageAttachment[] = [],
    pendingPdfs: PendingPdfAttachment[] = []
  ) => {
    if ((!content.trim() && pendingImages.length === 0 && pendingPdfs.length === 0) || isTyping) return;

    if (useLocalAi && localAiModel === "") {
      toast.error("Please select a local model");
      return;
    }

    if (useLocalAi && pendingPdfs.length > 0) {
      toast.error("PDF attachments are only supported with cloud models. Please disable Local AI to send a PDF.");
      return;
    }

    if (pendingImages.length > 0 || pendingPdfs.length > 0) {
      const createdAt = Date.now();
      const saveResults = await Promise.all([
        ...pendingImages.map((img) =>
          saveImageRecord({
            id: img.id,
            blob: img.blob,
            mimeType: img.mimeType,
            name: img.name,
            size: img.size,
            width: img.width,
            height: img.height,
            createdAt,
          })
        ),
        ...pendingPdfs.map((pdf) =>
          saveImageRecord({
            id: pdf.id,
            blob: pdf.blob,
            mimeType: pdf.mimeType,
            name: pdf.name,
            size: pdf.size,
            createdAt,
          })
        ),
      ]);
      if (saveResults.some((result) => !result.persisted)) {
        toast.warn("Attachment storage is unavailable in this browser session; files may not survive page reload.");
      }
    }

    const attachments: ImageAttachment[] = pendingImages.map((img) => ({
      id: img.id,
      name: img.name,
      mimeType: img.mimeType,
      size: img.size,
      width: img.width,
      height: img.height,
    }));

    const pdfAttachments: PdfAttachment[] = pendingPdfs.map((pdf) => ({
      id: pdf.id,
      name: pdf.name,
      mimeType: pdf.mimeType,
      size: pdf.size,
    }));

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: createTimestamp(),
      ...(attachments.length > 0 ? { images: attachments } : {}),
      ...(pdfAttachments.length > 0 ? { pdfs: pdfAttachments } : {}),
    };

    dispatch(addMessage(userMessage));
    const targetConversationId = activeConversation?.id ?? activeConversationId;
    if (
      !conversationId &&
      targetConversationId &&
      typeof window !== "undefined" &&
      window.location.pathname === "/chat"
    ) {
      // Update the URL without triggering a Next.js route transition that would unmount ChatInterface and abort the stream.
      window.history.replaceState(null, "", `/chat/${targetConversationId}`);
    }
    setIsTyping(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const assistantId = (Date.now() + 1).toString();
    let hasCreatedAssistantMessage = false;
    let pendingChunk = "";
    let flushRafId: number | null = null;

    const flushPendingChunks = () => {
      if (flushRafId !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(flushRafId);
        flushRafId = null;
      }
      if (!pendingChunk) return;

      const toFlush = pendingChunk;
      pendingChunk = "";

      if (!hasCreatedAssistantMessage) {
        hasCreatedAssistantMessage = true;
        dispatch(
          addMessage({
            id: assistantId,
            role: "system",
            content: toFlush,
            timestamp: createTimestamp(),
          })
        );
      } else {
        dispatch(appendMessageContent({ id: assistantId, chunk: toFlush }));
      }
    };

    const handleChunk = (chunk: string) => {
      if (!chunk) return;
      pendingChunk += chunk;
      if (typeof window === "undefined") {
        flushPendingChunks();
        return;
      }
      if (flushRafId === null) {
        flushRafId = window.requestAnimationFrame(() => {
          flushRafId = null;
          flushPendingChunks();
        });
      }
    };

    try {
      const contextData = selectedContextFromReduxStore
        ? contextsFormReduxStore.find(
            (ctx: { id: string; title: string; content: string }) => ctx.id === selectedContextFromReduxStore
          )
        : undefined;

      const apiMessages = await buildApiMessages({
        historyMessages: messages,
        newContent: content,
        newImages: pendingImages,
        newPdfs: pendingPdfs,
        systemContext: contextData?.content,
        useLocalAi,
      });

      if (abortController.signal.aborted) {
        return;
      }

      // Call API
      let responseContent = "";

      if (useLocalAi) {
        if (localAiModel === "") {
          toast.error("Please select a local model");
          return;
        }
        responseContent = await callOllama(
          apiMessages,
          localAiModel,
          selectedContextFromReduxStore,
          handleChunk,
          abortController.signal
        );
      } else {
        responseContent = await callOpenRouter(
          apiMessages,
          DEFAULT_MODEL_ID,
          handleChunk,
          abortController.signal
        );
      }

      flushPendingChunks();

      if (!hasCreatedAssistantMessage && responseContent) {
        dispatch(
          addMessage({
            id: assistantId,
            role: "system",
            content: responseContent,
            timestamp: createTimestamp(),
          })
        );
      }
    } catch (error) {
      flushPendingChunks();

      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      const hasAttachments =
        pendingImages.length > 0 ||
        pendingPdfs.length > 0 ||
        messages.some((m: Message) => (m.images?.length ?? 0) > 0 || (m.pdfs?.length ?? 0) > 0);
      const errorText = getFriendlyErrorMessage(error, useLocalAi, hasAttachments);

      if (hasCreatedAssistantMessage) {
        dispatch(appendMessageContent({ id: assistantId, chunk: `\n\n_${errorText}_` }));
      } else {
        const errorMessage: Message = {
          id: Date.now().toString(),
          role: "system",
          content: errorText,
          timestamp: createTimestamp(),
          isError: true,
        };
        dispatch(addMessage(errorMessage));
      }
      console.warn("Chat request failed:", error);
    } finally {
      if (flushRafId !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(flushRafId);
        flushRafId = null;
      }
      abortControllerRef.current = null;
      setIsTyping(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ChatMessages messages={messages} isTyping={isTyping} onSelectPrompt={handleSendMessage} />
      <ChatInput onSendMessage={handleSendMessage} onStopGenerating={handleStopGenerating} isTyping={isTyping} />
    </div>
  );
}
