"use client";

import { BrandMark } from "@/components/home/HomePageHeader";
import { deleteImageRecords } from "@/lib/imageStorage";
import { createConversation, deleteConversation, selectConversation } from "@/redux/features/chatSlice";
import { RootState } from "@/redux/store";
import { Conversation } from "@/types/chat";
import { MessageSquare, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import NavItem from "./NavItem";

interface SidebarProps {
  onNavigate?: () => void;
}

const EMPTY_CONVERSATIONS: Conversation[] = [];

export default function Sidebar({ onNavigate }: SidebarProps) {
  const dispatch = useDispatch();
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  const conversations: Conversation[] = useSelector(
    (state: RootState) => state.chat?.conversations ?? EMPTY_CONVERSATIONS
  );
  const activeConversationId: string | undefined = useSelector(
    (state: RootState) => state.chat?.activeConversationId
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const historyConversations = useMemo(() => {
    return conversations
      .filter((conv) => conv.messages.some((m) => m.role === "user"))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [conversations]);

  const handleNewChat = () => {
    dispatch(createConversation());
    if (pathname !== "/chat") {
      router.push("/chat");
    }
    onNavigate?.();
  };

  const handleSelectConversation = (id: string) => {
    const targetPath = `/chat/${id}`;
    if (pathname !== targetPath) {
      router.push(targetPath);
    } else if (activeConversationId !== id) {
      dispatch(selectConversation({ id }));
    }
    onNavigate?.();
  };

  return (
    <div className="flex h-full w-full flex-col bg-card text-card-foreground">
      <div className="flex flex-1 flex-col overflow-y-auto p-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="mb-6 flex items-center gap-2.5 px-2 py-1 font-semibold tracking-tight text-foreground"
        >
          <BrandMark />
          <span className="text-base">AIO Chat</span>
        </Link>

        <nav className="space-y-1" onClick={onNavigate}>
          <NavItem
            icon={<MessageSquare className="h-4 w-4" strokeWidth={1.75} />}
            label="Chat"
            url="/chat"
          />
          <NavItem
            icon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />}
            label="Contexts"
            url="/contexts"
          />
        </nav>

        <div className="mt-6 flex flex-col">
          <p className="mb-2 px-2 text-xs font-medium text-muted-foreground">History</p>
          {mounted && historyConversations.length > 0 ? (
            <div className="space-y-1">
              {historyConversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-sm transition-colors ${
                      isActive
                        ? "bg-accent font-medium text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectConversation(conv.id)}
                      title={conv.title}
                      className="min-w-0 flex-1 cursor-pointer truncate text-left"
                    >
                      {conv.title}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${conv.title}`}
                      title="Delete chat"
                      onClick={(e) => {
                        e.stopPropagation();
                        const mediaIds = conv.messages.flatMap((m) => [
                          ...(m.images?.map((img) => img.id) ?? []),
                          ...(m.pdfs?.map((pdf) => pdf.id) ?? []),
                        ]);
                        if (mediaIds.length > 0) {
                          void deleteImageRecords(mediaIds).catch(() => {});
                        }
                        dispatch(deleteConversation({ id: conv.id }));
                        if (pathname === `/chat/${conv.id}`) {
                          const remaining = conversations.filter((c) => c.id !== conv.id);
                          const next = remaining[0];
                          if (!next || !next.messages.some((m) => m.role === "user")) {
                            router.replace("/chat");
                          } else {
                            router.replace(`/chat/${next.id}`);
                          }
                        }
                      }}
                      className="shrink-0 cursor-pointer rounded p-1 text-muted-foreground opacity-100 transition-opacity hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="px-2 py-1 text-xs text-muted-foreground/70">No chat history yet</p>
          )}
        </div>
      </div>

      <div className="border-t border-border p-4">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span>New Chat</span>
        </button>
      </div>
    </div>
  );
}
