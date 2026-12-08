"use client";

import {
  Conversation,
  ImageAttachment,
  Message,
  PdfAttachment,
  PendingImageAttachment,
  PendingPdfAttachment,
  StreamChunk,
} from "@/types/chat";
import { useEffect, useRef, useState } from "react";
import { ChatInput } from "./ChatInput";
import { ChatMessages } from "./ChatMessages";

import { DEFAULT_MODEL_ID } from "@/data/models";
import { buildApiMessages } from "@/lib/chatPayload";
import { getImageRecords, saveImageRecord } from "@/lib/imageStorage";
import { RootState } from "@/redux/store";
import { callOpenRouter } from "@/utils/callOpenRouter";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import {
  addMessage,
  appendMessageContent,
  appendMessageReasoning,
  finalizeMessageReasoning,
  selectConversation,
  truncateMessagesFrom,
} from "@/redux/features/chatSlice";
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

async function hydrateMessageMedia(message: Message): Promise<{
  images: PendingImageAttachment[];
  pdfs: PendingPdfAttachment[];
}> {
  const mediaIds = [
    ...(message.images?.map((img) => img.id) ?? []),
    ...(message.pdfs?.map((pdf) => pdf.id) ?? []),
  ];
  if (mediaIds.length === 0) {
    return { images: [], pdfs: [] };
  }

  const records = await getImageRecords(mediaIds);
  const images: PendingImageAttachment[] = [];
  for (const img of message.images ?? []) {
    const rec = records[img.id];
    if (rec?.blob) {
      images.push({ ...img, blob: rec.blob, previewUrl: "" });
    }
  }
  const pdfs: PendingPdfAttachment[] = [];
  for (const pdf of message.pdfs ?? []) {
    const rec = records[pdf.id];
    if (rec?.blob) {
      pdfs.push({ ...pdf, blob: rec.blob });
    }
  }
  return { images, pdfs };
}

export function ChatInterface({ conversationId }: { conversationId?: string } = {}) {
  const dispatch = useDispatch();
  const router = useRouter();
  const [isTyping, setIsTyping] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const syncedConversationIdRef = useRef<string | undefined>(undefined);

  const useLocalAi = useSelector((state: RootState) => state.localAi.localAi);
  const localAiModel = useSelector((state: RootState) => state.localAi.localAiModel);
  const reasoningEnabled = useSelector((state: RootState) => state.model?.reasoningEnabled ?? false);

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

  const runModelRequest = async (params: {
    historyMessages: Message[];
    newContent: string;
    newImages: PendingImageAttachment[];
    newPdfs: PendingPdfAttachment[];
  }) => {
    const { historyMessages, newContent, newImages, newPdfs } = params;
    setIsTyping(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const assistantId = (Date.now() + 1).toString();
    let hasCreatedAssistantMessage = false;
    let pendingReasoning = "";
    let pendingContent = "";
    let flushRafId: number | null = null;
    let reasoningStartedAt: number | null = null;
    let reasoningFinalized = false;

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

    const flushPendingChunks = () => {
      if (flushRafId !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(flushRafId);
        flushRafId = null;
      }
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
            role: "system",
            content: toContent,
            reasoning: toReasoning || undefined,
            isReasoningStreaming: Boolean(toReasoning && !toContent),
            timestamp: createTimestamp(),
          })
        );
      } else {
        if (toReasoning) {
          dispatch(appendMessageReasoning({ id: assistantId, chunk: toReasoning }));
        }
        if (toContent) {
          finalizeReasoningIfNeeded();
          dispatch(appendMessageContent({ id: assistantId, chunk: toContent }));
        }
      }
    };

    const handleChunk = (chunk: StreamChunk) => {
      if (!chunk.text) return;
      if (chunk.type === "reasoning") {
        reasoningStartedAt ??= Date.now();
        pendingReasoning += chunk.text;
      } else {
        pendingContent += chunk.text;
      }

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
        historyMessages,
        newContent,
        newImages,
        newPdfs,
        systemContext: contextData?.content,
        useLocalAi,
      });

      if (abortController.signal.aborted) {
        return;
      }

      let responseResult: { content: string; reasoning: string } = {
        content: "",
        reasoning: "",
      };

      if (useLocalAi) {
        if (localAiModel === "") {
          toast.error("Please select a local model");
          return;
        }
        responseResult = await callOllama(
          apiMessages,
          localAiModel,
          selectedContextFromReduxStore,
          handleChunk,
          abortController.signal
        );
      } else {
        responseResult = await callOpenRouter(
          apiMessages,
          DEFAULT_MODEL_ID,
          handleChunk,
          abortController.signal,
          { reasoning: { enabled: reasoningEnabled } }
        );
      }

      flushPendingChunks();
      finalizeReasoningIfNeeded();

      if (!hasCreatedAssistantMessage && (responseResult.content || responseResult.reasoning)) {
        dispatch(
          addMessage({
            id: assistantId,
            role: "system",
            content: responseResult.content,
            reasoning: responseResult.reasoning || undefined,
            isReasoningStreaming: false,
            timestamp: createTimestamp(),
          })
        );
      }
    } catch (error) {
      flushPendingChunks();
      finalizeReasoningIfNeeded();

      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      const hasAttachments =
        newImages.length > 0 ||
        newPdfs.length > 0 ||
        historyMessages.some((m: Message) => (m.images?.length ?? 0) > 0 || (m.pdfs?.length ?? 0) > 0);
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
      flushPendingChunks();
      finalizeReasoningIfNeeded();
      if (flushRafId !== null && typeof window !== "undefined") {
        window.cancelAnimationFrame(flushRafId);
        flushRafId = null;
      }
      abortControllerRef.current = null;
      setIsTyping(false);
    }
  };

  const sendWithHistory = async (
    historyMessages: Message[],
    content: string,
    pendingImages: PendingImageAttachment[] = [],
    pendingPdfs: PendingPdfAttachment[] = [],
    options?: {
      persistMedia?: boolean;
      existingImages?: ImageAttachment[];
      existingPdfs?: PdfAttachment[];
    }
  ) => {
    const shouldPersistMedia = options?.persistMedia ?? true;
    if ((!content.trim() && pendingImages.length === 0 && pendingPdfs.length === 0 && !options?.existingImages?.length && !options?.existingPdfs?.length) || isTyping) {
      return;
    }

    if (useLocalAi && localAiModel === "") {
      toast.error("Please select a local model");
      return;
    }

    const totalPdfCount = pendingPdfs.length || options?.existingPdfs?.length || 0;
    if (useLocalAi && totalPdfCount > 0) {
      toast.error("PDF attachments are only supported with cloud models. Please disable Local AI to send a PDF.");
      return;
    }

    if (shouldPersistMedia && (pendingImages.length > 0 || pendingPdfs.length > 0)) {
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

    const attachments: ImageAttachment[] =
      options?.existingImages ??
      pendingImages.map((img) => ({
        id: img.id,
        name: img.name,
        mimeType: img.mimeType,
        size: img.size,
        width: img.width,
        height: img.height,
      }));

    const pdfAttachments: PdfAttachment[] =
      options?.existingPdfs ??
      pendingPdfs.map((pdf) => ({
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

    await runModelRequest({
      historyMessages,
      newContent: content,
      newImages: pendingImages,
      newPdfs: pendingPdfs,
    });
  };

  const handleSendMessage = async (
    content: string,
    pendingImages: PendingImageAttachment[] = [],
    pendingPdfs: PendingPdfAttachment[] = []
  ) => {
    await sendWithHistory(messages, content, pendingImages, pendingPdfs);
  };

  const handleRegenerate = async (assistantMessageId: string) => {
    if (isTyping || !activeConversation) return;
    const assistantIndex = messages.findIndex((m) => m.id === assistantMessageId);
    if (assistantIndex < 0) return;

    let userIndex = -1;
    for (let i = assistantIndex - 1; i >= 0; i -= 1) {
      if (messages[i].role === "user") {
        userIndex = i;
        break;
      }
    }
    if (userIndex < 0) return;

    if (useLocalAi && localAiModel === "") {
      toast.error("Please select a local model");
      return;
    }

    const precedingUser = messages[userIndex];
    if (useLocalAi && (precedingUser.pdfs?.length ?? 0) > 0) {
      toast.error("PDF attachments are only supported with cloud models. Please disable Local AI to send a PDF.");
      return;
    }

    setIsTyping(true);
    dispatch(
      truncateMessagesFrom({
        conversationId: activeConversation.id,
        messageId: assistantMessageId,
        inclusive: true,
      })
    );

    let images: PendingImageAttachment[] = [];
    let pdfs: PendingPdfAttachment[] = [];
    try {
      const hydrated = await hydrateMessageMedia(precedingUser);
      images = hydrated.images;
      pdfs = hydrated.pdfs;
    } catch (error) {
      setIsTyping(false);
      toast.error("Failed to load message attachments for regeneration.");
      console.warn("Failed to hydrate message media:", error);
      return;
    }

    await runModelRequest({
      historyMessages: messages.slice(0, userIndex),
      newContent: precedingUser.content,
      newImages: images,
      newPdfs: pdfs,
    });
  };

  const handleEditAndResend = async (userMessageId: string, nextContent: string) => {
    if (isTyping || !activeConversation) return;
    const userIndex = messages.findIndex((m) => m.id === userMessageId);
    if (userIndex < 0) return;

    const targetMessage = messages[userIndex];
    const { images, pdfs } = await hydrateMessageMedia(targetMessage);
    dispatch(
      truncateMessagesFrom({
        conversationId: activeConversation.id,
        messageId: userMessageId,
        inclusive: true,
      })
    );

    await sendWithHistory(messages.slice(0, userIndex), nextContent, images, pdfs, {
      persistMedia: false,
      existingImages: targetMessage.images,
      existingPdfs: targetMessage.pdfs,
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ChatMessages
        messages={messages}
        isTyping={isTyping}
        onSelectPrompt={handleSendMessage}
        onRegenerate={handleRegenerate}
        onEditAndResend={handleEditAndResend}
      />
      <ChatInput onSendMessage={handleSendMessage} onStopGenerating={handleStopGenerating} isTyping={isTyping} />
    </div>
  );
}
