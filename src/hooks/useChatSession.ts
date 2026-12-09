"use client";

import { DEFAULT_MODEL_ID } from "@/data/models";
import { buildApiMessages } from "@/lib/chatPayload";
import { createAssistantStream } from "@/lib/createAssistantStream";
import { hydrateMessageMedia } from "@/lib/hydrateMessageMedia";
import { persistAttachments } from "@/lib/persistAttachments";
import { selectContexts, selectSelectedContext } from "@/redux/features/chatContextSlice";
import {
  addMessage,
  createConversation,
  selectActiveConversation,
  selectActiveConversationId,
  selectConversation,
  selectConversations,
  truncateMessagesFrom,
} from "@/redux/features/chatSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import type {
  ChatApiMessage,
  ImageAttachment,
  Message,
  PdfAttachment,
  PendingImageAttachment,
  PendingPdfAttachment,
  StreamChunk,
} from "@/types/chat";
import { callOllama } from "@/utils/callOllamaLocalAI";
import { callOpenRouter } from "@/utils/callOpenRouter";
import { getFriendlyErrorMessage } from "@/utils/getFriendlyErrorMessage";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

const EMPTY_MESSAGES: Message[] = [];

export function useChatSession(conversationId?: string) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [isTyping, setIsTyping] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const syncedConversationIdRef = useRef<string | undefined>(undefined);

  const useLocalAi = useAppSelector((state) => state.localAi.localAi);
  const localAiModel = useAppSelector((state) => state.localAi.localAiModel);
  const reasoningEnabled = useAppSelector((state) => state.model?.reasoningEnabled ?? false);

  const conversations = useAppSelector(selectConversations);
  const activeConversationId = useAppSelector(selectActiveConversationId);
  const activeConversation = useAppSelector(selectActiveConversation(conversationId));
  const messages = activeConversation?.messages ?? EMPTY_MESSAGES;

  const contexts = useAppSelector(selectContexts);
  const selectedContext = useAppSelector(selectSelectedContext);

  useEffect(() => {
    if (!conversationId) {
      syncedConversationIdRef.current = undefined;
      if (
        typeof window !== "undefined" &&
        window.location.pathname === "/chat" &&
        activeConversation?.messages.some((m) => m.role === "user")
      ) {
        dispatch(createConversation());
      }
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
  }, [conversationId, conversations, activeConversationId, activeConversation, dispatch, router]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setIsTyping(false);
    };
  }, [activeConversationId]);

  const stop = () => {
    abortControllerRef.current?.abort();
  };

  const syncUrlToConversation = (id?: string) => {
    if (
      !conversationId &&
      id &&
      typeof window !== "undefined" &&
      window.location.pathname === "/chat"
    ) {
      // Update the URL without triggering a Next.js route transition that would unmount ChatInterface and abort the stream.
      window.history.replaceState(null, "", `/chat/${id}`);
    }
  };

  const validateSend = (pdfCount: number): boolean => {
    if (useLocalAi && localAiModel === "") {
      toast.error("Please select a local model");
      return false;
    }
    if (useLocalAi && pdfCount > 0) {
      toast.error("PDF attachments are only supported with cloud models. Please disable Local AI to send a PDF.");
      return false;
    }
    return true;
  };

  const callProvider = (
    apiMessages: ChatApiMessage[],
    onChunk: (chunk: StreamChunk) => void,
    signal: AbortSignal
  ) => {
    if (useLocalAi) {
      return callOllama(apiMessages, localAiModel, selectedContext ?? undefined, onChunk, signal);
    }
    return callOpenRouter(apiMessages, DEFAULT_MODEL_ID, onChunk, signal, {
      reasoning: { enabled: reasoningEnabled },
    });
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
    const stream = createAssistantStream(dispatch);

    try {
      const contextData = selectedContext
        ? contexts.find((ctx) => ctx.id === selectedContext)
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

      const responseResult = await callProvider(apiMessages, stream.push, abortController.signal);
      stream.finish(responseResult);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        stream.finish();
        return;
      }

      const hasAttachments =
        newImages.length > 0 ||
        newPdfs.length > 0 ||
        historyMessages.some((m) => (m.images?.length ?? 0) > 0 || (m.pdfs?.length ?? 0) > 0);
      const errorText = getFriendlyErrorMessage(error, useLocalAi, hasAttachments);
      stream.fail(errorText);
      console.warn("Chat request failed:", error);
    } finally {
      stream.finish();
      abortControllerRef.current = null;
      setIsTyping(false);
    }
  };

  const submitUserMessage = async (
    userMessage: Message,
    historyMessages: Message[],
    pendingImages: PendingImageAttachment[],
    pendingPdfs: PendingPdfAttachment[]
  ) => {
    dispatch(addMessage(userMessage));
    syncUrlToConversation(activeConversation?.id ?? activeConversationId);

    await runModelRequest({
      historyMessages,
      newContent: userMessage.content,
      newImages: pendingImages,
      newPdfs: pendingPdfs,
    });
  };

  const sendMessage = async (
    content: string,
    pendingImages: PendingImageAttachment[] = [],
    pendingPdfs: PendingPdfAttachment[] = []
  ) => {
    if (
      (!content.trim() && pendingImages.length === 0 && pendingPdfs.length === 0) ||
      isTyping ||
      abortControllerRef.current
    ) {
      return;
    }

    if (!validateSend(pendingPdfs.length)) {
      return;
    }

    const persisted = await persistAttachments(pendingImages, pendingPdfs);
    if (!persisted) {
      toast.warn("Attachment storage is unavailable in this browser session; files may not survive page reload.");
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
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: Date.now(),
      ...(attachments.length > 0 ? { images: attachments } : {}),
      ...(pdfAttachments.length > 0 ? { pdfs: pdfAttachments } : {}),
    };

    await submitUserMessage(userMessage, messages, pendingImages, pendingPdfs);
  };

  const regenerate = async (assistantMessageId: string) => {
    if (isTyping || abortControllerRef.current || !activeConversation) return;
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

    const precedingUser = messages[userIndex];
    if (!validateSend(precedingUser.pdfs?.length ?? 0)) {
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

    // Slice from the pre-truncate messages array because the Redux state update is not reflected in this closure's snapshot.
    await runModelRequest({
      historyMessages: messages.slice(0, userIndex),
      newContent: precedingUser.content,
      newImages: images,
      newPdfs: pdfs,
    });
  };

  const editAndResend = async (userMessageId: string, nextContent: string) => {
    if (isTyping || abortControllerRef.current || !activeConversation) return;
    const userIndex = messages.findIndex((m) => m.id === userMessageId);
    if (userIndex < 0) return;

    const targetMessage = messages[userIndex];
    if (!nextContent.trim() && !targetMessage.images?.length && !targetMessage.pdfs?.length) {
      return;
    }

    if (!validateSend(targetMessage.pdfs?.length ?? 0)) {
      return;
    }

    let images: PendingImageAttachment[] = [];
    let pdfs: PendingPdfAttachment[] = [];
    try {
      const hydrated = await hydrateMessageMedia(targetMessage);
      images = hydrated.images;
      pdfs = hydrated.pdfs;
    } catch (error) {
      toast.error("Failed to load message attachments for resending.");
      console.warn("Failed to hydrate message media:", error);
      return;
    }

    dispatch(
      truncateMessagesFrom({
        conversationId: activeConversation.id,
        messageId: userMessageId,
        inclusive: true,
      })
    );

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: nextContent,
      timestamp: Date.now(),
      ...(targetMessage.images?.length ? { images: targetMessage.images } : {}),
      ...(targetMessage.pdfs?.length ? { pdfs: targetMessage.pdfs } : {}),
    };

    // Slice from the pre-truncate messages array because the Redux state update is not reflected in this closure's snapshot.
    await submitUserMessage(userMessage, messages.slice(0, userIndex), images, pdfs);
  };

  return {
    messages,
    isTyping,
    sendMessage,
    regenerate,
    editAndResend,
    stop,
  };
}
