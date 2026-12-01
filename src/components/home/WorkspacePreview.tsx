"use client";

import { AI_MODELS } from "@/data/models";
import { selectContext } from "@/redux/features/chatContextSlice";
import { setModel } from "@/redux/features/chatModelSlice";
import { ArrowUpRight, Check } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDispatch } from "react-redux";

const CONTEXT_PRESETS = [
  {
    id: "code-review",
    label: "Code Review",
    prompt: "Check this React effect for stale closures and unnecessary re-renders.",
    output: [
      "1. Move `onSelect` into a stable `useCallback` or pass `dispatch` directly.",
      "2. Guard async fetch with `AbortController` inside `useEffect` cleanup.",
      "3. Derive `filteredItems` inline instead of mirroring props in `useState`.",
    ],
  },
  {
    id: "1",
    label: "Default Context",
    prompt: "Summarize the tradeoffs between OpenRouter cloud models and local Ollama.",
    output: [
      "Cloud (OpenRouter): zero local RAM overhead, instant access to 30B+ sparse MoE models.",
      "Local (Ollama): offline execution at localhost:11434 with full prompt privacy.",
      "Switch between both inside the same workspace thread at any time.",
    ],
  },
];

export function WorkspacePreview() {
  const [selectedModel, setSelectedModel] = useState(AI_MODELS[0].model);
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const dispatch = useDispatch();
  const router = useRouter();

  const activePreset = CONTEXT_PRESETS[selectedPresetIndex];
  const activeModelObj = AI_MODELS.find((m) => m.model === selectedModel) ?? AI_MODELS[0];

  const handleLaunch = () => {
    dispatch(setModel({ model: selectedModel }));
    dispatch(selectContext({ id: activePreset.id }));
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
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Context presets">
            {CONTEXT_PRESETS.map((preset, index) => {
              const isSelected = index === selectedPresetIndex;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedPresetIndex(index)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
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

        <div className="flex flex-wrap gap-1.5">
          {AI_MODELS.map((model) => {
            const active = model.model === selectedModel;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => setSelectedModel(model.model)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? "border-accent-brand bg-accent-brand/10 text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && <Check className="h-3 w-3 text-accent-brand" strokeWidth={2} />}
                <span>{model.provider}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-lg border border-border bg-background p-3.5 text-xs leading-relaxed">
          <p className="font-mono text-[11px] text-muted-foreground">
            {activeModelObj.name} ({activeModelObj.contextWindow})
          </p>
          <p className="mt-1.5 font-medium text-foreground">{activePreset.prompt}</p>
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
