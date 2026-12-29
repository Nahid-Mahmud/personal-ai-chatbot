"use client";

import { DEFAULT_MODEL_ID } from "@/data/models";
import { buildApiMessages } from "@/lib/chatPayload";
import { hydrateMessageMedia } from "@/lib/hydrateMessageMedia";
import { persistAttachments } from "@/lib/persistAttachments";
import {
  useGenerateChatTitleMutation,
  useSendChatMessageMutation,
} from "@/redux/features/chat/chat.api";
import { selectSelectedContext } from "@/redux/features/chatContextSlice";
import { useGetContextsQuery } from "@/redux/features/context/context.api";
import {
  addMessage,
  createConversation,
  renameConversation,
  selectActiveConversation,
  selectActiveConversationId,
  selectConversation,
  selectConversations,
  truncateMessagesFrom,
} from "@/redux/features/chatSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import type {
  ImageAttachment,
  Message,
  PdfAttachment,
  PendingImageAttachment,
  PendingPdfAttachment,
} from "@/types/chat";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

const EMPTY_MESSAGES: Message[] = [];

export function useChatSession(conversationId?: string) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [sendChatMessage, { isLoading: isSending }] = useSendChatMessageMutation();
  const [generateChatTitle] = useGenerateChatTitleMutation();
  const [isHydrating, setIsHydrating] = useState(false);
  const activeRequestRef = useRef<{ abort: () => void; reset: () => void } | null>(null);
  const requestSeqRef = useRef(0);
  const syncedConversationIdRef = useRef<string | undefined>(undefined);
  const isTyping = isSending || isHydrating;

  const reasoningEnabled = useAppSelector((state) => state.model?.reasoningEnabled ?? false);

  const conversations = useAppSelector(selectConversations);
  const activeConversationId = useAppSelector(selectActiveConversationId);
  const activeConversation = useAppSelector(selectActiveConversation(conversationId));
  const messages = activeConversation?.messages ?? EMPTY_MESSAGES;

  const { data: contexts = [] } = useGetContextsQuery();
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
      requestSeqRef.current += 1;
      activeRequestRef.current?.abort();
      activeRequestRef.current = null;
      setIsHydrating(false);
    };
  }, [activeConversationId]);

  const stop = () => {
    requestSeqRef.current += 1;
    activeRequestRef.current?.abort();
  };

  const syncUrlToConversation = (id?: string) => {
    if (!conversationId && id && typeof window !== "undefined" && window.location.pathname === "/chat") {
      // Update the URL without triggering a Next.js route transition that would unmount ChatInterface and abort the stream.
      window.history.replaceState(null, "", `/chat/${id}`);
    }
  };

  const runModelRequest = async (params: {
    targetConversationId?: string;
    historyMessages: Message[];
    newContent: string;
    newImages: PendingImageAttachment[];
    newPdfs: PendingPdfAttachment[];
  }) => {
    const { targetConversationId, historyMessages, newContent, newImages, newPdfs } = params;
    const seq = ++requestSeqRef.current;
    setIsHydrating(true);

    const targetConversation = targetConversationId
      ? conversations.find((c) => c.id === targetConversationId)
      : activeConversation;
    const resolvedConversationId = targetConversation?.id ?? targetConversationId;
    const shouldGenerateTitle =
      Boolean(resolvedConversationId) &&
      historyMessages.length === 0 &&
      targetConversation?.titleSource !== "auto" &&
      targetConversation?.titleSource !== "manual";

    try {
      const contextData = selectedContext ? contexts.find((ctx) => ctx.id === selectedContext) : undefined;

      const apiMessages = await buildApiMessages({
        historyMessages,
        newContent,
        newImages,
        newPdfs,
      });

      if (requestSeqRef.current !== seq) {
        return;
      }

      const request = sendChatMessage({
        model: DEFAULT_MODEL_ID,
        messages: apiMessages,
        reasoning: { enabled: reasoningEnabled },
        ...(contextData?.id ? { context_id: contextData.id } : {}),
      });
      activeRequestRef.current = request;
      setIsHydrating(false);

      try {
        const result = await request.unwrap();
        if (shouldGenerateTitle && resolvedConversationId && result.content.trim()) {
          void generateChatTitle({
            model: DEFAULT_MODEL_ID,
            user_message: newContent.slice(0, 1500),
            assistant_message: result.content.slice(0, 1000),
            attachment_names: [
              ...newImages.map((img) => img.name),
              ...newPdfs.map((pdf) => pdf.name),
            ],
          })
            .unwrap()
            .then(({ title }) => {
              dispatch(
                renameConversation({
                  id: resolvedConversationId,
                  title,
                  source: "auto",
                  onlyIfAutoEligible: true,
                })
              );
            })
            .catch(() => {
              // Non-critical: keep the existing fallback title.
            });
        }
      } catch {
        // Error formatting and stream.fail() are handled inside chatApi.sendChatMessage queryFn.
      } finally {
        if (activeRequestRef.current === request) {
          activeRequestRef.current = null;
        }
        request.reset();
      }
    } finally {
      if (requestSeqRef.current === seq) {
        setIsHydrating(false);
      }
    }
  };

  const submitUserMessage = async (
    userMessage: Message,
    historyMessages: Message[],
    pendingImages: PendingImageAttachment[],
    pendingPdfs: PendingPdfAttachment[],
  ) => {
    const targetConversationId = activeConversation?.id ?? activeConversationId;
    dispatch(addMessage(userMessage));
    syncUrlToConversation(targetConversationId);

    await runModelRequest({
      targetConversationId,
      historyMessages,
      newContent: userMessage.content,
      newImages: pendingImages,
      newPdfs: pendingPdfs,
    });
  };

  const sendMessage = async (
    content: string,
    pendingImages: PendingImageAttachment[] = [],
    pendingPdfs: PendingPdfAttachment[] = [],
  ) => {
    if (
      (!content.trim() && pendingImages.length === 0 && pendingPdfs.length === 0) ||
      isTyping ||
      activeRequestRef.current
    ) {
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
    if (isTyping || activeRequestRef.current || !activeConversation) return;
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

    setIsHydrating(true);
    dispatch(
      truncateMessagesFrom({
        conversationId: activeConversation.id,
        messageId: assistantMessageId,
        inclusive: true,
      }),
    );

    let images: PendingImageAttachment[] = [];
    let pdfs: PendingPdfAttachment[] = [];
    try {
      const hydrated = await hydrateMessageMedia(precedingUser);
      images = hydrated.images;
      pdfs = hydrated.pdfs;
    } catch (error) {
      setIsHydrating(false);
      toast.error("Failed to load message attachments for regeneration.");
      console.warn("Failed to hydrate message media:", error);
      return;
    }

    // Slice from the pre-truncate messages array because the Redux state update is not reflected in this closure's snapshot.
    await runModelRequest({
      targetConversationId: activeConversation.id,
      historyMessages: messages.slice(0, userIndex),
      newContent: precedingUser.content,
      newImages: images,
      newPdfs: pdfs,
    });
  };

  const editAndResend = async (userMessageId: string, nextContent: string) => {
    if (isTyping || activeRequestRef.current || !activeConversation) return;
    const userIndex = messages.findIndex((m) => m.id === userMessageId);
    if (userIndex < 0) return;

    const targetMessage = messages[userIndex];
    if (!nextContent.trim() && !targetMessage.images?.length && !targetMessage.pdfs?.length) {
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
      }),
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
