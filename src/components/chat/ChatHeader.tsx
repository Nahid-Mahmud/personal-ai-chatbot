"use client";

import { useAppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEFAULT_MODEL_ID } from "@/data/models";
import { clearSelectedContext, selectContext, selectSelectedContext } from "@/redux/features/chatContextSlice";
import { setModel } from "@/redux/features/chatModelSlice";
import { toggleSidebar } from "@/redux/features/layoutSlice";
import { useGetContextsQuery } from "@/redux/features/context/context.api";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { RootState } from "@/redux/store";
import { Conversation } from "@/types/chat";
import { Download, Github, Linkedin, Menu, PanelLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { AddContextModal } from "../context/AddContextModal";
import ThemeChange from "../shared/ThemeChange";

function downloadConversationFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function buildConversationMarkdown(conversation: Conversation): string {
  const sections = conversation.messages.map((message) => {
    const roleLabel = message.role === "user" ? "You" : "Assistant";
    const formattedTimestamp =
      typeof message.timestamp === "number" ? new Date(message.timestamp).toLocaleString() : message.timestamp;
    const meta = formattedTimestamp ? ` (${formattedTimestamp})` : "";
    const reasoningBlock = message.reasoning?.trim()
      ? `<details>\n<summary>Thought process</summary>\n\n${message.reasoning.trim()}\n\n</details>\n\n`
      : "";
    return `## ${roleLabel}${meta}\n\n${reasoningBlock}${message.content}`;
  });
  return [`# ${conversation.title}`, ...sections].join("\n\n");
}

const NO_CONTEXT_VALUE = "__none__";

export function ChatHeader() {
  const [isAddContextModalOpen, setIsAddContextModalOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const appShell = useAppShell();
  const pathname = usePathname();
  // Notebook chat ignores contexts, and Export would download an unrelated chat.
  const showChatControls = pathname !== "/notebooks" && !pathname.startsWith("/notebooks/");

  const selectedModelFromReduxStore = useSelector((state: RootState) => state.model.model);
  const {
    data: contexts = [],
    isLoading: isContextsLoading,
    isSuccess: isContextsLoaded,
  } = useGetContextsQuery();
  const selectedContextId = useAppSelector(selectSelectedContext);
  const activeConversation = useSelector((state: RootState) => {
    const conversations: Conversation[] | undefined = state.chat?.conversations;
    if (!conversations || conversations.length === 0) return undefined;
    return conversations.find((c) => c.id === state.chat?.activeConversationId) ?? conversations[0];
  });

  const dispatch = useAppDispatch();
  const isSidebarCollapsed = useAppSelector((state) => state.layout.isSidebarCollapsed);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isExportMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExportMenuOpen]);

  useEffect(() => {
    if (selectedModelFromReduxStore !== DEFAULT_MODEL_ID) {
      dispatch(setModel({ model: DEFAULT_MODEL_ID }));
    }
  }, [selectedModelFromReduxStore, dispatch]);

  useEffect(() => {
    if (
      isContextsLoaded &&
      selectedContextId &&
      !contexts.some((ctx) => ctx.id === selectedContextId)
    ) {
      dispatch(clearSelectedContext());
    }
  }, [isContextsLoaded, contexts, selectedContextId, dispatch]);

  const handleContextChange = (contextId: string) => {
    dispatch(selectContext({ id: contextId === NO_CONTEXT_VALUE ? null : contextId }));
  };

  const handleExport = (format: "md" | "json") => {
    if (!activeConversation) return;
    const baseName =
      activeConversation.title
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "") || "conversation";

    if (format === "md") {
      downloadConversationFile(
        buildConversationMarkdown(activeConversation),
        `${baseName}.md`,
        "text/markdown;charset=utf-8",
      );
    } else {
      downloadConversationFile(
        JSON.stringify(activeConversation, null, 2),
        `${baseName}.json`,
        "application/json;charset=utf-8",
      );
    }
    setIsExportMenuOpen(false);
  };

  const activeContextValue = mounted ? selectedContextId ?? NO_CONTEXT_VALUE : NO_CONTEXT_VALUE;

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
          {appShell && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={appShell.openMobileMenu}
                aria-label="Open navigation menu"
                className="h-9 w-9 shrink-0 rounded-lg lg:hidden"
              >
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => dispatch(toggleSidebar())}
                aria-label="Sidebar"
                aria-expanded={!isSidebarCollapsed}
                aria-controls="app-sidebar"
                title={isSidebarCollapsed ? "Show sidebar" : "Hide sidebar"}
                className="hidden h-9 w-9 shrink-0 cursor-pointer rounded-lg lg:inline-flex"
              >
                <PanelLeft className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </>
          )}

          {showChatControls && (
            <div className="flex w-full items-center gap-1.5 sm:w-auto">
              <Select
                disabled={!mounted || isContextsLoading}
                value={activeContextValue}
                onValueChange={handleContextChange}
              >
                <SelectTrigger className="h-9 w-full rounded-lg sm:w-[190px]" aria-label="Select conversation context">
                  <SelectValue placeholder="No context" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CONTEXT_VALUE}>No context</SelectItem>
                  {contexts.map((context) => (
                    <SelectItem key={context.id} value={context.id}>
                      {context.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsAddContextModalOpen(true)}
                aria-label="Add new context"
                title="Add new context"
                className="h-9 w-9 shrink-0 rounded-lg transition-transform hover:bg-accent active:scale-[0.98]"
              >
                <PlusCircle className="h-4 w-4" strokeWidth={1.75} />
              </Button> */}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          {showChatControls && (
            <div ref={exportMenuRef} className="relative">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!mounted || !activeConversation}
                onClick={() => setIsExportMenuOpen((prev) => !prev)}
                aria-expanded={isExportMenuOpen}
                aria-haspopup="menu"
                aria-label="Export conversation"
                title="Export conversation"
                className="h-9 gap-1.5 rounded-lg px-2.5 text-xs"
              >
                <Download className="h-4 w-4" strokeWidth={1.75} />
                <span className="hidden sm:inline">Export</span>
              </Button>
              {isExportMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-30 mt-1.5 w-44 rounded-lg border border-border bg-card p-1 shadow-md"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExport("md")}
                    className="flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-accent"
                  >
                    <span>Markdown</span>
                    <span className="font-mono text-muted-foreground">.md</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExport("json")}
                    className="flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-accent"
                  >
                    <span>JSON</span>
                    <span className="font-mono text-muted-foreground">.json</span>
                  </button>
                </div>
              )}
            </div>
          )}
          <Link
            target="_blank"
            href="https://www.linkedin.com/in/md-nahid-mahmud/"
            rel="noopener noreferrer"
            aria-label="Developer LinkedIn"
          >
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg" asChild={false}>
              <Linkedin className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </Link>
          <Link
            target="_blank"
            href="https://github.com/Nahid-Mahmud/personal-ai-chatbot"
            rel="noopener noreferrer"
            aria-label="Source on GitHub"
          >
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg" asChild={false}>
              <Github className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </Link>
          <ThemeChange />
        </div>
      </div>

      <AddContextModal isOpen={isAddContextModalOpen} onClose={() => setIsAddContextModalOpen(false)} />
    </header>
  );
}
