"use client";

import { AI_MODELS, DEFAULT_MODEL_ID } from "@/data/models";
import { selectContext } from "@/redux/features/chatContextSlice";
import { setModel } from "@/redux/features/chatModelSlice";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Brain, ChevronRight, Code2, GitBranch, type LucideIcon } from "lucide-react";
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
  triggerLabel: string;
  tracePath: string;
  output: string[];
}

const CONTEXT_PRESETS: WorkspacePreset[] = [
  {
    id: "code-review",
    channel: "CH1",
    contextId: "code-review",
    label: "Code & Diff",
    prompt: "Review this React effect for stale closures and render a diff.",
    badge: "diff + syntax",
    meta: "Structured Markdown · KaTeX · CSV/JSON/Diff",
    triggerLabel: "TRIG: DIFF · 200K CTX",
    tracePath: "M 0 36 L 44 36 L 52 14 L 62 54 L 72 20 L 82 36 L 160 36 L 168 18 L 178 48 L 188 36 L 320 36 L 328 12 L 338 52 L 348 36 L 480 36",
    output: [
      "- useEffect(() => { fetchItems(query); }, []);",
      "+ useEffect(() => { const ac = new AbortController(); fetchItems(query, ac.signal); return () => ac.abort(); }, [query]);",
      "3. Derive filteredItems inline instead of mirroring props in useState.",
    ],
  },
  {
    id: "reasoning-diagrams",
    channel: "CH2",
    contextId: "1",
    label: "Reasoning & Mermaid",
    prompt: "Trace the SSE streaming pipeline and diagram the state flow.",
    badge: "Thought for 1.8s",
    meta: "Collapsible <think> · Mermaid Zoom/Pan · SVG/PNG Export",
    triggerLabel: "TRIG: SSE · <THINK> ACTIVE",
    tracePath: "M 0 36 Q 30 8, 60 36 T 120 36 T 180 36 L 210 36 L 222 10 L 234 56 L 246 36 Q 276 14, 306 36 T 366 36 T 426 36 L 480 36",
    output: [
      "flowchart LR: Composer -> /api/chat -> SSE Stream -> Frame Batch -> Message",
      "Sanitizes Mermaid syntax automatically and exports SVG or PNG in one click.",
      "Toggle Reasoning Mode in the input bar to inspect step-by-step thinking.",
    ],
  },
  {
    id: "html-multimodal",
    channel: "CH3",
    contextId: "1",
    label: "HTML & Attachments",
    prompt: "Build a responsive status card from this screenshot and spec PDF.",
    badge: "4 images · 1 PDF",
    meta: "Live HTML/SVG Preview · IndexedDB Lightbox · PDF Analysis",
    triggerLabel: "TRIG: MULTIMODAL · 2MB PDF",
    tracePath: "M 0 46 L 40 46 L 40 18 L 96 18 L 96 46 L 140 46 L 140 18 L 196 18 L 196 46 L 260 46 L 260 18 L 316 18 L 316 46 L 480 46",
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
  const reduceMotion = useReducedMotion();

  const activePreset = CONTEXT_PRESETS[selectedPresetIndex];
  const BadgeIcon = PRESET_ICONS[activePreset.id] ?? Code2;
  const defaultRouter = AI_MODELS[0];

  const handleLaunch = () => {
    dispatch(setModel({ model: DEFAULT_MODEL_ID }));
    dispatch(selectContext({ id: activePreset.contextId }));
    router.push("/chat");
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-[#0d1014] text-[#e5e7eb]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#13171e] px-4 py-3 sm:px-5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Logic analyzer signal channels"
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

      <div className="relative border-b border-white/10 bg-[#090c10] px-4 py-4 sm:px-5">
        <div className="mb-2 flex items-center justify-between font-mono text-xs tabular-nums text-zinc-400">
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#00d084]" aria-hidden="true" />
            <span>{activePreset.triggerLabel}</span>
          </span>
          <span>50ms/div · LOCAL</span>
        </div>

        <svg
          viewBox="0 0 480 68"
          className="h-16 w-full overflow-visible"
          aria-hidden="true"
        >
          {[60, 120, 180, 240, 300, 360, 420].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="68" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          ))}
          {[18, 54].map((y) => (
            <line key={y} x1="0" y1={y} x2="480" y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          ))}
          <line x1="0" y1="36" x2="480" y2="36" stroke="rgba(255,255,255,0.1)" strokeDasharray="3 4" />
          <motion.path
            key={activePreset.id}
            d={activePreset.tracePath}
            fill="none"
            stroke="#00d084"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduceMotion ? false : { pathLength: 0.25, opacity: 0.6 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs text-zinc-400">
            {defaultRouter.name} ({defaultRouter.model})
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-xs text-zinc-200">
            <BadgeIcon className="h-3 w-3 text-[#00d084]" strokeWidth={1.75} />
            {activePreset.badge}
            {activePreset.id === "reasoning-diagrams" && (
              <ChevronRight className="h-3 w-3 text-zinc-400" strokeWidth={1.75} />
            )}
          </span>
        </div>

        <p className="text-sm font-medium text-zinc-100">{activePreset.prompt}</p>
        <p className="font-mono text-xs text-[#00d084]">{activePreset.meta}</p>

        <ul className="space-y-1.5 border-t border-white/10 pt-3 font-mono text-xs leading-relaxed text-zinc-300">
          {activePreset.output.map((line) => (
            <li key={line} className="truncate sm:whitespace-normal">
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
