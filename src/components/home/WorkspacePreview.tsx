"use client";

import { AI_MODELS, DEFAULT_MODEL_ID } from "@/data/models";
import { selectContext } from "@/redux/features/chatContextSlice";
import { setModel } from "@/redux/features/chatModelSlice";
import { ArrowUpRight, Brain, ChevronRight, Code2, GitBranch, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDispatch } from "react-redux";

interface WorkspacePreset {
  id: string;
  contextId: string;
  label: string;
  prompt: string;
  badge: string;
  meta: string;
  output: string[];
}

const CONTEXT_PRESETS: WorkspacePreset[] = [
  {
    id: "code-review",
    contextId: "code-review",
    label: "Code & Diff",
    prompt: "Review this React effect for stale closures and render a diff.",
    badge: "diff + syntax",
    meta: "Structured Markdown · KaTeX · CSV/JSON/Diff",
    output: [
      "- useEffect(() => { fetchItems(query); }, []);",
      "+ useEffect(() => { const ac = new AbortController(); fetchItems(query, ac.signal); return () => ac.abort(); }, [query]);",
      "3. Derive filteredItems inline instead of mirroring props in useState.",
    ],
  },
  {
    id: "reasoning-diagrams",
    contextId: "1",
    label: "Reasoning & Mermaid",
    prompt: "Trace the SSE streaming pipeline and diagram the state flow.",
    badge: "Thought for 1.8s",
    meta: "Collapsible <think> · Mermaid Zoom/Pan · SVG/PNG Export",
    output: [
      "flowchart LR: Composer -> /api/chat -> SSE Stream -> Frame Batch -> Message",
      "Sanitizes Mermaid syntax automatically and exports SVG or PNG in one click.",
      "Toggle Reasoning Mode in the input bar to inspect step-by-step thinking.",
    ],
  },
  {
    id: "html-multimodal",
    contextId: "1",
    label: "HTML & Attachments",
    prompt: "Build a responsive status card from this screenshot and spec PDF.",
    badge: "4 images · 1 PDF",
    meta: "Live HTML/SVG Preview · IndexedDB Lightbox · PDF Analysis",
    output: [
      "Live Preview: toggle between rendered HTML/SVG output and source code inline.",
      "Attachments: up to 4 client-compressed images (IndexedDB) + 1 PDF (2 MB).",
      "Actions: stop streaming mid-flight, regenerate, or edit and resend any prompt.",
    ],
  },
];

const PRESET_ICONS: Record<string, LucideIcon> = {
  "code-review": Code2,
  "reasoning-diagrams": Brain,
  "html-multimodal": GitBranch,
};

export function WorkspacePreview() {
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const dispatch = useDispatch();
  const router = useRouter();

  const activePreset = CONTEXT_PRESETS[selectedPresetIndex];
  const BadgeIcon = PRESET_ICONS[activePreset.id] ?? Code2;
  const defaultRouter = AI_MODELS[0];

  const handleLaunch = () => {
    dispatch(setModel({ model: DEFAULT_MODEL_ID }));
    dispatch(selectContext({ id: activePreset.contextId }));
    router.push("/chat");
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-muted">
        <Image
          src="/images/hero-workspace.jpg"
          alt="Minimalist architectural desk setup for AI-assisted engineering"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 55vw"
          className="object-cover"
        />
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Response feature presets">
            {CONTEXT_PRESETS.map((preset, index) => {
              const isSelected = index === selectedPresetIndex;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedPresetIndex(index)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-accent-brand text-accent-brand-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleLaunch}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent active:scale-[0.98]"
          >
            Launch setup
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="rounded-lg border border-border bg-background p-3.5 text-xs leading-relaxed">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[11px] text-muted-foreground">
              {defaultRouter.name} ({defaultRouter.model})
            </p>
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground">
              <BadgeIcon className="h-3 w-3 text-accent-brand" strokeWidth={1.75} />
              {activePreset.badge}
              {activePreset.id === "reasoning-diagrams" && (
                <ChevronRight className="h-3 w-3 text-muted-foreground" strokeWidth={1.75} />
              )}
            </span>
          </div>
          <p className="mt-1.5 font-medium text-foreground">{activePreset.prompt}</p>
          <p className="mt-1 font-mono text-[11px] text-accent-brand">{activePreset.meta}</p>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            {activePreset.output.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
