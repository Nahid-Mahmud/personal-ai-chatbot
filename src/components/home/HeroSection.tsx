import Link from "next/link";
import { HeroEntrance, HeroItem } from "./MotionPrimitives";
import { WorkspacePreview } from "./WorkspacePreview";

function HeroSection() {
  return (
    <section className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-7xl items-center px-4 pb-16 pt-10 sm:px-6 md:pt-14">
      <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <HeroEntrance className="space-y-6 lg:col-span-5">
          <HeroItem>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Multi-Model Workspace
            </p>
          </HeroItem>

          <HeroItem>
            <h1 className="text-4xl font-semibold tracking-tight text-foreground leading-[1.08] md:text-5xl lg:text-[3.25rem]">
              Switch models and contexts in one thread
            </h1>
          </HeroItem>

          <HeroItem>
            <p className="max-w-[48ch] text-base leading-relaxed text-muted-foreground md:text-lg">
              Route prompts across OpenRouter or local Ollama models with reusable system contexts stored locally in
              your browser.
            </p>
          </HeroItem>

          <HeroItem>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/chat"
                prefetch={true}
                className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-lg bg-accent-brand px-5 text-sm font-medium text-accent-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98]"
              >
                Open Workspace
              </Link>
              <Link
                href="/contexts"
                prefetch={true}
                className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-accent active:scale-[0.98]"
              >
                Manage Contexts
              </Link>
            </div>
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
