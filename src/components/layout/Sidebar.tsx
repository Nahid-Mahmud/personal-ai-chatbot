"use client";

import { BrandMark } from "@/components/home/HomePageHeader";
import { deleteImageRecords } from "@/lib/imageStorage";
import { getErrorMessage } from "@/redux/errors";
import { useGetMeQuery, useLogoutMutation } from "@/redux/features/auth/auth.api";
import {
  createConversation,
  deleteConversation,
  renameConversation,
  selectConversation,
} from "@/redux/features/chatSlice";
import { RootState } from "@/redux/store";
import { Conversation } from "@/types/chat";
import {
  LogIn,
  LogOut,
  MessageSquare,
  NotebookText,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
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
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const { data: currentUser } = useGetMeQuery(undefined, { skip: !mounted });
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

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
    const q = searchQuery.trim().toLowerCase();
    return conversations
      .filter((conv) => conv.messages.some((m) => m.role === "user"))
      .filter((conv) => {
        if (!q) return true;
        if (conv.title.toLowerCase().includes(q)) return true;
        return conv.messages.some(
          (m) =>
            m.content.toLowerCase().includes(q) ||
            (m.reasoning?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [conversations, searchQuery]);

  const handleNewChat = () => {
    dispatch(createConversation());
    if (pathname !== "/chat") {
      router.push("/chat");
    }
    onNavigate?.();
  };

  const handleStartRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const handleCommitRename = (convId: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      dispatch(renameConversation({ id: convId, title: trimmed, source: "manual" }));
    }
    setEditingId(null);
    setDraftTitle("");
  };

  const handleCancelRename = () => {
    setEditingId(null);
    setDraftTitle("");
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

  const handleSignOut = async () => {
    try {
      await logout().unwrap();
      toast.success("Signed out");
      onNavigate?.();
      window.location.replace("/");
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to sign out."));
    }
  };

  const displayName = currentUser?.full_name?.trim() || currentUser?.email || "";
  const userInitial = displayName.charAt(0).toUpperCase() || "U";

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-card text-card-foreground">
      <div className="shrink-0 px-4 pt-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="mb-6 flex items-center gap-2.5 px-2 py-1 font-semibold tracking-tight text-foreground"
        >
          <BrandMark />
          <span className="text-base">AIO Chat</span>
        </Link>

        <nav className="space-y-1" onClick={onNavigate}>
          <div className="relative">
            <NavItem
              icon={<MessageSquare className="h-4 w-4" strokeWidth={1.75} />}
              label="Chat"
              url="/chat"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNewChat();
              }}
              aria-label="New Chat"
              title="New Chat"
              className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground active:scale-[0.96]"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
          <NavItem
            icon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />}
            label="Contexts"
            url="/contexts"
          />
          <NavItem
            icon={<NotebookText className="h-4 w-4" strokeWidth={1.75} />}
            label="Notebooks"
            url="/notebooks"
          />
          {mounted && currentUser?.role === "admin" && (
            <NavItem
              icon={<ShieldCheck className="h-4 w-4" strokeWidth={1.75} />}
              label="Admin"
              url="/admin"
            />
          )}
        </nav>
      </div>

      <div className="mt-6 flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 px-4">
          <p className="mb-2 px-2 text-xs font-medium text-muted-foreground">History</p>
          {mounted && conversations.some((conv) => conv.messages.some((m) => m.role === "user")) && (
            <div className="relative mb-2">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                aria-label="Search saved conversations"
                className="h-8 w-full rounded-lg border border-border bg-background pr-7 pl-8 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" strokeWidth={1.75} />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {mounted && historyConversations.length > 0 ? (
            <div className="space-y-1">
              {historyConversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                const isEditing = editingId === conv.id;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-sm transition-colors ${
                      isActive
                        ? "bg-accent font-medium text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    }`}
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        value={draftTitle}
                        autoFocus
                        maxLength={80}
                        aria-label="Rename conversation"
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onBlur={() => handleCommitRename(conv.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleCommitRename(conv.id);
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            handleCancelRename();
                          }
                        }}
                        className="h-6 min-w-0 flex-1 rounded-md border border-border bg-background px-1.5 text-sm font-normal text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      />
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSelectConversation(conv.id)}
                          title={conv.title}
                          className="min-w-0 flex-1 cursor-pointer truncate text-left"
                        >
                          {conv.title}
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          <button
                            type="button"
                            aria-label={`Rename ${conv.title}`}
                            title="Rename chat"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartRename(conv);
                            }}
                            className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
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
                            className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="px-2 py-1 text-xs text-muted-foreground/70">
              {searchQuery.trim() ? "No matching chats" : "No chat history yet"}
            </p>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-border p-3">
        {mounted && currentUser ? (
          <div className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-secondary font-mono text-xs font-medium text-foreground"
              >
                {userInitial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-foreground">{displayName}</p>
                {currentUser.full_name && (
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {currentUser.email}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isLoggingOut}
              aria-label="Sign out"
              title="Sign out"
              className="shrink-0 cursor-pointer rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            onClick={onNavigate}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent active:scale-[0.98]"
          >
            <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Sign in</span>
          </Link>
        )}
      </div>
    </div>
  );
}
