"use client";

import { useChatSession } from "@/hooks/useChatSession";
import { ChatInput } from "./ChatInput";
import { ChatMessages } from "./ChatMessages";

export function ChatInterface({ conversationId }: { conversationId?: string } = {}) {
  const { messages, isTyping, sendMessage, regenerate, editAndResend, stop } =
    useChatSession(conversationId);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ChatMessages
        messages={messages}
        isTyping={isTyping}
        onSelectPrompt={sendMessage}
        onRegenerate={regenerate}
        onEditAndResend={editAndResend}
      />
      <ChatInput onSendMessage={sendMessage} onStopGenerating={stop} isTyping={isTyping} />
    </div>
  );
}
