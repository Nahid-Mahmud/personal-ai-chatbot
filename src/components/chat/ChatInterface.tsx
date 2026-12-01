"use client";

import { Conversation, Message } from "@/types/chat";
import { useEffect, useRef, useState } from "react";
import { ChatInput } from "./ChatInput";
import { ChatMessages } from "./ChatMessages";

import { DEFAULT_MODEL_ID } from "@/data/models";
import { RootState } from "@/redux/store";
import { callOpenRouter } from "@/utils/callOpenRouter";
import { useSelector, useDispatch } from "react-redux";
import { addMessage, appendMessageContent } from "@/redux/features/chatSlice";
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

export function ChatInterface() {
  const dispatch = useDispatch();
  const [isTyping, setIsTyping] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const useLocalAi = useSelector((state: RootState) => state.localAi.localAi);
  const localAiModel = useSelector((state: RootState) => state.localAi.localAiModel);

  // Get active conversation messages from Redux store
  const activeConversationId: string | undefined = useSelector(
    (state: RootState) => state.chat?.activeConversationId
  );
  const activeConversation: Conversation | undefined = useSelector((state: RootState) => {
    const conversations: Conversation[] | undefined = state.chat?.conversations;
    if (!conversations || conversations.length === 0) return undefined;
    return conversations.find((c) => c.id === state.chat?.activeConversationId) ?? conversations[0];
  });
  const messages = activeConversation?.messages ?? EMPTY_MESSAGES;
  const contextsFormReduxStore = useSelector((state: RootState) => state?.context?.contexts);
  const selectedContextFromReduxStore = useSelector((state: RootState) => state?.context?.selectedContext);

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

  const handleSendMessage = async (content: string) => {
    if (!content.trim() || isTyping) return;

    if (useLocalAi && localAiModel === "") {
      toast.error("Please select a local model");
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content,
      timestamp: createTimestamp(),
    };

    dispatch(addMessage(userMessage));
    setIsTyping(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const assistantId = (Date.now() + 1).toString();
    let hasCreatedAssistantMessage = false;

    const handleChunk = (chunk: string) => {
      if (!chunk) return;
      if (!hasCreatedAssistantMessage) {
        hasCreatedAssistantMessage = true;
        dispatch(
          addMessage({
            id: assistantId,
            role: "system",
            content: chunk,
            timestamp: createTimestamp(),
          })
        );
      } else {
        dispatch(appendMessageContent({ id: assistantId, chunk }));
      }
    };

    try {
      // Format messages for API call
      const apiMessages = messages
        .filter((message: Message) => message.role === "user")
        .map((message: Message) => ({
          role: message.role,
          content: message.content,
        }));

      // Add context if selected
      if (selectedContextFromReduxStore) {
        const contextData = contextsFormReduxStore.find(
          (ctx: { id: string; title: string; content: string }) => ctx.id === selectedContextFromReduxStore
        );
        if (contextData) {
          apiMessages.unshift({
            role: "system" as const,
            content: `Context information: ${contextData.content}`,
          });
        }
      }

      // Add the newest user message
      apiMessages.push({
        role: "user",
        content,
      });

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
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      const errorText = getFriendlyErrorMessage(error, useLocalAi);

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
      abortControllerRef.current = null;
      setIsTyping(false);

      if (!abortController.signal.aborted) {
        enableSound();
      }
    }
  };

  // Add somewhere in your component
  const enableSound = () => {
    const audio = new Audio("/notification.mp3");

    audio.volume = 1;
    audio
      .play()
      .then(() => {
        console.log("Audio enabled successfully");
      })
      .catch((err) => {
        console.error("Could not enable audio:", err);
      });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ChatMessages messages={messages} isTyping={isTyping} onSelectPrompt={handleSendMessage} />
      <ChatInput onSendMessage={handleSendMessage} onStopGenerating={handleStopGenerating} isTyping={isTyping} />
    </div>
  );
}
