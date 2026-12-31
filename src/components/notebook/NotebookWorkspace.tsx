"use client";

import { ChatMessages } from "@/components/chat/ChatMessages";
import { DeleteConfirmationModal } from "@/components/context/DeleteConfirmationModal";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useNotebookChat } from "@/hooks/useNotebookChat";
import { useNotebookSources } from "@/hooks/useNotebookSources";
import { useSourceSelection } from "@/hooks/useSourceSelection";
import { getErrorMessage, getErrorStatus } from "@/redux/errors";
import { useGetNotebookQuery } from "@/redux/features/notebook/notebook.api";
import { toggleVideosPanel } from "@/redux/features/layoutSlice";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { cn } from "@/lib/utils";
import type { Citation, NotebookSource } from "@/types/notebook";
import { ArrowLeft, Files, PanelLeftClose, PanelLeftOpen, Plus, RefreshCw } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { NotebookActions } from "./NotebookActions";
import { NotebookChatInput } from "./NotebookChatInput";
import type { ActivePdfCitation } from "./PdfViewerPanel";
import { SourcesPanel } from "./SourcesPanel";

// pdf.js touches `window` at import time, so it must never load on the server.
const PdfViewerPanel = dynamic(() => import("./PdfViewerPanel").then((mod) => mod.PdfViewerPanel), {
  ssr: false,
});

export function NotebookWorkspace({ notebookId }: { notebookId: string }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const isVideosPanelCollapsed = useAppSelector((state) => state.layout.isVideosPanelCollapsed);
  const [isVideosOpen, setIsVideosOpen] = useState(false);
  const [isNewChatOpen, setIsNewChatOpen] = useState(false);
  const [activeCitation, setActiveCitation] = useState<ActivePdfCitation | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const { data: notebook, error, refetch } = useGetNotebookQuery(notebookId);
  const sources = useNotebookSources(notebookId);
  const { selectedIds, toggle } = useSourceSelection(sources.data);
  const { messages, isTyping, ask, stop, clear } = useNotebookChat(notebookId);

  if (!notebook) {
    if (!error) {
      return (
        <div className="p-4 sm:p-6" aria-busy="true">
          <div className="h-6 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <span className="sr-only">Loading notebook</span>
        </div>
      );
    }

    const isNotFound = [404, 422].includes(getErrorStatus(error) ?? 0);
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-lg font-semibold text-foreground">
          {isNotFound ? "Notebook not found" : getErrorMessage(error, "Failed to load notebook.")}
        </h1>
        {isNotFound ? (
          <Button asChild variant="outline" size="sm" className="rounded-lg">
            <Link href="/notebooks">Back to Notebooks</Link>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="cursor-pointer rounded-lg"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Retry
          </Button>
        )}
      </div>
    );
  }

  const handleNewChatConfirm = () => {
    clear();
    setIsNewChatOpen(false);
  };

  const handleOpenCitation = (citation: Citation, claimText?: string) => {
    if (citation.source_type !== "pdf") return;
    setActiveCitation({
      sourceId: citation.source_id,
      title: citation.title,
      pageNumber: citation.page_number ?? 1,
      highlights: citation.highlights ?? undefined,
      claimText,
    });
  };

  const handleOpenSource = (source: NotebookSource) => {
    if (source.source_type !== "pdf") return;
    setActiveCitation({
      sourceId: source.id,
      title: source.title,
      pageNumber: 1,
    });
    setIsVideosOpen(false);
  };

  const videosPanel = (
    <SourcesPanel
      notebookId={notebookId}
      sources={sources}
      selectedIds={selectedIds}
      onToggle={toggle}
      onOpenSource={handleOpenSource}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2 sm:px-6">
        <Link
          href="/notebooks"
          aria-label="Back to Notebooks"
          className="-ml-1.5 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span className="hidden sm:inline">Notebooks</span>
        </Link>
        <h1 title={notebook.title} className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
          {notebook.title}
        </h1>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsVideosOpen(true)}
          className="cursor-pointer rounded-lg lg:hidden"
        >
          <Files strokeWidth={1.75} />
          Sources
          {sources.data && <span className="font-mono text-xs">{sources.data.length}</span>}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsNewChatOpen(true)}
          disabled={isTyping || messages.length === 0}
          aria-label="New chat"
          title="New chat"
          className="cursor-pointer rounded-lg"
        >
          <Plus strokeWidth={1.75} />
          <span className="hidden sm:inline">New chat</span>
        </Button>
        <NotebookActions notebook={notebook} onDeleted={() => router.replace("/notebooks")} />
      </div>

      <div className="flex min-h-0 flex-1">
        <aside
          aria-label="Sources"
          className={cn(
            "relative hidden shrink-0 flex-col border-r border-border lg:flex",
            isVideosPanelCollapsed ? "w-12" : "w-72 xl:w-80"
          )}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => dispatch(toggleVideosPanel())}
            aria-label="Sources panel"
            aria-expanded={!isVideosPanelCollapsed}
            aria-controls="notebook-videos"
            title={isVideosPanelCollapsed ? "Show sources" : "Hide sources"}
            className="absolute top-2.5 right-2 z-10 h-8 w-8 cursor-pointer rounded-lg"
          >
            {isVideosPanelCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
            )}
          </Button>
          <div
            id="notebook-videos"
            className={cn("min-h-0 flex-1 flex-col", isVideosPanelCollapsed ? "hidden" : "flex")}
          >
            {videosPanel}
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <ChatMessages
            messages={messages}
            isTyping={isTyping}
            onOpenCitation={handleOpenCitation}
            emptyState={
              <div className="space-y-1.5 text-center">
                <p className="text-xl font-medium tracking-tight text-foreground">Ask about your sources</p>
                <p className="text-sm text-muted-foreground">
                  Answers come from your sources and link to the exact moment or page they cite.
                </p>
              </div>
            }
          />
          <NotebookChatInput
            sources={sources.data}
            selectedCount={selectedIds.length}
            isTyping={isTyping}
            onAsk={(question) => ask(question, selectedIds)}
            onStop={stop}
          />
        </div>

        {activeCitation && (
          <aside
            aria-label="PDF viewer"
            className="hidden w-[42%] max-w-2xl shrink-0 flex-col border-l border-border lg:flex"
          >
            <PdfViewerPanel
              notebookId={notebookId}
              activeCitation={activeCitation}
              onClose={() => setActiveCitation(null)}
            />
          </aside>
        )}
      </div>

      <DeleteConfirmationModal
        isOpen={isNewChatOpen}
        onClose={() => setIsNewChatOpen(false)}
        onConfirm={handleNewChatConfirm}
        heading="Start New Chat"
        title={`Chat in ${notebook.title}`}
      />

      <Sheet open={isVideosOpen} onOpenChange={setIsVideosOpen}>
        <SheetContent className="w-[calc(100%-2rem)] bg-card p-0" aria-describedby={undefined}>
          <SheetTitle className="sr-only">Notebook sources</SheetTitle>
          {videosPanel}
        </SheetContent>
      </Sheet>

      <Sheet open={Boolean(activeCitation) && !isDesktop} onOpenChange={(open) => !open && setActiveCitation(null)}>
        <SheetContent
          className="w-[calc(100%-1rem)] bg-card p-0 lg:hidden [&>button]:hidden"
          aria-describedby={undefined}
        >
          <SheetTitle className="sr-only">PDF viewer</SheetTitle>
          {activeCitation && (
            <PdfViewerPanel
              notebookId={notebookId}
              activeCitation={activeCitation}
              onClose={() => setActiveCitation(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
