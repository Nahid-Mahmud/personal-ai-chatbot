import { CAPABILITY_TILES } from "@/data/features";
import { AI_MODELS } from "@/data/models";
import { RevealBlock } from "./MotionPrimitives";

export default function Features() {
  const [codeTile, reasoningTile, diagramTile, multimodalTile, privacyTile, modelsTile] = CAPABILITY_TILES;
  const defaultRouter = AI_MODELS[0];

  return (
    <section id="capabilities" className="border-t border-border py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <RevealBlock className="max-w-[65ch] space-y-3">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground md:text-4xl">
            Built for rich responses, diagrams, and multimodal input
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Every chat turn renders structured markdown, KaTeX math, Mermaid diagrams, live HTML previews, and reasoning
            steps with local persistence.
          </p>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <RevealBlock className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-6 lg:col-span-7">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-medium text-foreground">{codeTile.title}</h3>
                <span className="shrink-0 whitespace-nowrap rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                  GFM · KaTeX · Diff
                </span>
              </div>
              <p className="max-w-[58ch] text-sm leading-relaxed text-muted-foreground">{codeTile.description}</p>
            </div>

            <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#0d1014] p-4 font-mono text-xs leading-relaxed text-zinc-200">
              <code>{`// GFM + KaTeX + Interactive CSV / JSON / Diff\nconst payload = [{ role: "system", content: context.content }, ...messages];\nreturn streamAssistantResponse(payload, { reasoning: true });`}</code>
            </pre>
          </RevealBlock>

          <RevealBlock
            delay={0.05}
            className="flex flex-col justify-between divide-y divide-border rounded-xl border border-border bg-card lg:col-span-5"
          >
            <div className="space-y-2.5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-medium text-foreground">{reasoningTile.title}</h3>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-accent-brand/15 px-2 py-0.5 font-mono text-xs text-accent-brand">
                  &lt;think&gt; / &lt;plan&gt;
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{reasoningTile.description}</p>
            </div>

            <div className="space-y-2.5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-medium text-foreground">{diagramTile.title}</h3>
                <span className="shrink-0 whitespace-nowrap rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs text-foreground">
                  SVG · PNG · HTML
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{diagramTile.description}</p>
            </div>
          </RevealBlock>
        </div>

        <RevealBlock
          delay={0.08}
          className="mt-6 grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-card md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          <div className="flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2">
              <h3 className="text-base font-medium text-foreground">{multimodalTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{multimodalTile.description}</p>
            </div>
            <p className="font-mono text-xs tabular-nums text-muted-foreground">
              Up to 4 images · 1 PDF &lt;= 2 MB
            </p>
          </div>

          <div className="flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2">
              <h3 className="text-base font-medium text-foreground">{privacyTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{privacyTile.description}</p>
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              localStorage + IndexedDB
            </p>
          </div>

          <div className="flex flex-col justify-between gap-4 p-6">
            <div className="space-y-2">
              <h3 className="text-base font-medium text-foreground">{modelsTile.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{modelsTile.description}</p>
            </div>
            <p className="font-mono text-xs tabular-nums text-accent-brand">
              {defaultRouter.model} · {defaultRouter.contextWindow} ctx
            </p>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
