import Link from "next/link";
import { HeroEntrance, HeroItem } from "./MotionPrimitives";
import { WorkspacePreview } from "./WorkspacePreview";

function HeroSection() {
  return (
    <section className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-7xl items-center px-4 pb-16 pt-10 sm:px-6 md:pt-12">
      <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <HeroEntrance className="space-y-6 lg:col-span-5">
          <HeroItem>
            <h1 className="font-display text-4xl font-semibold tracking-[-0.025em] text-foreground leading-[1.06] text-balance md:text-5xl lg:text-[3.25rem]">
              Switch models and contexts in one thread
            </h1>
          </HeroItem>

          <HeroItem>
            <p className="max-w-[46ch] text-base leading-relaxed text-muted-foreground md:text-lg">
              Stream responses with reasoning steps, Mermaid diagrams, live HTML previews, and image or PDF
              attachments locally.
            </p>
          </HeroItem>

          <HeroItem>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/chat"
                prefetch={true}
                className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-md bg-accent-brand px-5 text-sm font-medium text-accent-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98]"
              >
                Open Workspace
              </Link>
              <Link
                href="/contexts"
                prefetch={true}
                className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-md border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-accent active:scale-[0.98]"
              >
                Manage Contexts
              </Link>
            </div>
          </HeroItem>

          <HeroItem>
            <dl className="grid grid-cols-3 gap-4 border-t border-border pt-5 font-mono text-xs tabular-nums">
              <div>
                <dt className="text-muted-foreground">Persistence</dt>
                <dd className="mt-1 font-medium text-foreground">Browser Local</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Router</dt>
                <dd className="mt-1 font-medium text-foreground">openrouter/free</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Account</dt>
                <dd className="mt-1 font-medium text-foreground">Zero Gate</dd>
              </div>
            </dl>
          </HeroItem>
        </HeroEntrance>

        <div className="lg:col-span-7">
          <WorkspacePreview />
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
