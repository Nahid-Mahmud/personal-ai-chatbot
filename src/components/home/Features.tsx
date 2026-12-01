import { CAPABILITY_TILES } from "@/data/features";
import { AI_MODELS } from "@/data/models";
import { Code2, CornerDownLeft, Database, Layers } from "lucide-react";
import { RevealBlock } from "./MotionPrimitives";

export default function Features() {
  const [codeTile, privacyTile, shortcutTile, modelsTile] = CAPABILITY_TILES;

  return (
    <section id="capabilities" className="border-t border-border py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <RevealBlock className="max-w-[65ch] space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            Built for technical prompts and code output
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Every surface in the workspace focuses on legible markdown, fast model switching, and predictable local
            state.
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
              <code>{`const context = contexts.find((c) => c.id === selectedContext);\nconst payload = context ? [{ role: "system", content: context.content }, ...messages] : messages;\nreturn callOpenRouter(payload, selectedModel);`}</code>
            </pre>
          </RevealBlock>

          <RevealBlock
            delay={0.06}
            className="flex flex-col justify-between gap-6 rounded-xl border border-accent-brand/30 bg-accent-brand/10 p-6 md:col-span-2"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-brand text-accent-brand-foreground">
                <Database className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{privacyTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{privacyTile.description}</p>
            </div>
            <div className="rounded-lg border border-border bg-background/80 px-3 py-2 font-mono text-xs text-foreground">
              localStorage: model, context, chat
            </div>
          </RevealBlock>

          <RevealBlock
            delay={0.08}
            className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-muted/50 p-6 md:col-span-2"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <CornerDownLeft className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{shortcutTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{shortcutTile.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <kbd className="rounded-lg border border-border bg-background px-2.5 py-1 text-foreground">Enter</kbd>
              <span className="text-muted-foreground">send</span>
              <kbd className="rounded-lg border border-border bg-background px-2.5 py-1 text-foreground">
                Shift+Enter
              </kbd>
              <span className="text-muted-foreground">newline</span>
            </div>
          </RevealBlock>

          <RevealBlock
            delay={0.12}
            className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-6 md:col-span-4"
          >
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <Layers className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="text-lg font-medium text-foreground">{modelsTile.title}</h3>
              <p className="max-w-[55ch] text-sm leading-relaxed text-muted-foreground">{modelsTile.description}</p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AI_MODELS.map((model) => (
                <div
                  key={model.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs"
                >
                  <span className="font-medium text-foreground">{model.name}</span>
                  <span className="font-mono text-muted-foreground">{model.contextWindow}</span>
                </div>
              ))}
            </div>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
