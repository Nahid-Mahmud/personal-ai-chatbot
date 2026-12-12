import { CAPABILITY_TILES } from "@/data/features";
import { AI_MODELS } from "@/data/models";
import { Brain, Code2, Database, GitBranch, Image as ImageIcon, Layers } from "lucide-react";
import { RevealBlock } from "./MotionPrimitives";

export default function Features() {
  const [codeTile, reasoningTile, diagramTile, multimodalTile, privacyTile, modelsTile] = CAPABILITY_TILES;

  return (
    <section id="capabilities" className="border-t border-border py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <RevealBlock className="max-w-[65ch] space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            Built for rich responses, diagrams, and multimodal input
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Every chat turn renders structured markdown, KaTeX math, Mermaid diagrams, live HTML previews, and reasoning
            steps with local persistence.
          </p>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-6">
          <RevealBlock className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-6 md:col-span-4">
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <Code2 className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{codeTile.title}</h3>
              <p className="max-w-[55ch] text-sm leading-relaxed text-muted-foreground">{codeTile.description}</p>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-border bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200">
              <code>{`// GFM + KaTeX + Interactive CSV / JSON / Diff\nconst payload = [{ role: "system", content: context.content }, ...messages];\nreturn streamAssistantResponse(payload, { reasoning: true });`}</code>
            </pre>
          </RevealBlock>

          <RevealBlock
            delay={0.05}
            className="flex flex-col justify-between gap-6 rounded-xl border border-accent-brand/30 bg-accent-brand/10 p-6 md:col-span-2"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-brand text-accent-brand-foreground">
                <Brain className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{reasoningTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{reasoningTile.description}</p>
            </div>
            <div className="rounded-lg border border-border bg-background/85 px-3 py-2 font-mono text-xs text-foreground">
              &lt;think&gt; / &lt;plan&gt; · collapsible
            </div>
          </RevealBlock>

          <RevealBlock
            delay={0.08}
            className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-muted/50 p-6 md:col-span-2"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <GitBranch className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{diagramTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{diagramTile.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-foreground">
                Mermaid SVG/PNG
              </span>
              <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-foreground">
                HTML Preview
              </span>
            </div>
          </RevealBlock>

          <RevealBlock
            delay={0.11}
            className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-6 md:col-span-4"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <ImageIcon className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{multimodalTile.title}</h3>
              <p className="max-w-[55ch] text-sm leading-relaxed text-muted-foreground">{multimodalTile.description}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs">
              <span className="text-foreground">PNG / JPEG / WebP / GIF (up to 4)</span>
              <span className="text-muted-foreground">PDF &lt;= 2 MB</span>
            </div>
          </RevealBlock>

          <RevealBlock
            delay={0.14}
            className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-6 md:col-span-3"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <Database className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{privacyTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{privacyTile.description}</p>
            </div>
            <div className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
              localStorage (threads, contexts) + IndexedDB (images)
            </div>
          </RevealBlock>

          <RevealBlock
            delay={0.17}
            className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-muted/50 p-6 md:col-span-3"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <Layers className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{modelsTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{modelsTile.description}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs">
              <span className="font-medium text-foreground">{AI_MODELS[0].name}</span>
              <span className="font-mono text-muted-foreground">Stop · Regenerate · Edit</span>
            </div>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
