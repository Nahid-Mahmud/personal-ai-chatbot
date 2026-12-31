"use client";

import { AI_MODELS, DEFAULT_MODEL_ID } from "@/data/models";
import { setModel } from "@/redux/features/chatModelSlice";
import { ArrowUpRight, Brain, Code2, GitBranch, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDispatch } from "react-redux";

interface WorkspacePreset {
  id: string;
  channel: string;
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
    channel: "01",
    contextId: "code-review",
    label: "Code & Diff",
    prompt: "Review this React effect for stale closures and render a diff.",
    badge: "diff + syntax",
    meta: "Structured Markdown, KaTeX, CSV/JSON/Diff",
    output: [
      "- useEffect(() => { fetchItems(query); }, []);",
      "+ useEffect(() => { const ac = new AbortController(); fetchItems(query, ac.signal); return () => ac.abort(); }, [query]);",
      "3. Derive filteredItems inline instead of mirroring props in useState.",
    ],
  },
  {
    id: "reasoning-diagrams",
    channel: "02",
    contextId: "1",
    label: "Reasoning & Mermaid",
    prompt: "Trace the SSE streaming pipeline and diagram the state flow.",
    badge: "Thought for 1.8s",
    meta: "Collapsible <think>, Mermaid zoom/pan, SVG/PNG export",
    output: [
      "flowchart LR: Composer -> /api/chat -> SSE Stream -> Frame Batch -> Message",
      "Sanitizes Mermaid syntax automatically and exports SVG or PNG in one click.",
      "Toggle Reasoning Mode in the input bar to inspect step-by-step thinking.",
    ],
  },
  {
    id: "html-multimodal",
    channel: "03",
    contextId: "1",
    label: "HTML & Attachments",
    prompt: "Build a responsive status card from this screenshot and spec PDF.",
    badge: "4 images, 1 PDF",
    meta: "Live HTML/SVG preview, IndexedDB lightbox, PDF analysis",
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
    router.push("/chat");
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-[#0d1014] text-[#e5e7eb]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#13171e] px-4 py-3 sm:px-5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Workspace preview modes"
        >
          {CONTEXT_PRESETS.map((preset, index) => {
            const isSelected = index === selectedPresetIndex;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedPresetIndex(index)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-xs font-medium transition-colors active:scale-[0.98] ${
                  isSelected
                    ? "bg-[#00d084] text-[#07130e]"
                    : "bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                }`}
              >
                <span className="opacity-75">{preset.channel}</span>
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleLaunch}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs font-medium text-zinc-100 transition-colors hover:border-[#00d084]/60 hover:bg-white/10 active:scale-[0.98]"
        >
          Launch setup
          <ArrowUpRight className="h-3.5 w-3.5 text-[#00d084]" strokeWidth={1.75} />
        </button>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs text-zinc-400">
            {defaultRouter.name} ({defaultRouter.model})
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-xs text-zinc-200">
            <BadgeIcon className="h-3 w-3 text-[#00d084]" strokeWidth={1.75} />
            {activePreset.badge}
          </span>
        </div>

        <p className="text-sm font-medium text-zinc-100">{activePreset.prompt}</p>
        <p className="font-mono text-xs text-[#00d084]">{activePreset.meta}</p>

        <ul className="space-y-2 border-t border-white/10 pt-4 font-mono text-xs leading-relaxed text-zinc-300">
          {activePreset.output.map((line) => (
            <li key={line} className="break-words">
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
