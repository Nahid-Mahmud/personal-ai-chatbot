import Link from "next/link";
import { RevealBlock } from "./MotionPrimitives";

export default function CtaSection() {
  return (
    <section className="border-t border-border py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <RevealBlock className="flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-card p-8 md:flex-row md:items-center md:p-12">
          <div className="max-w-[55ch] space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
              Start a context-aware session
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Configure your system prompt once and switch models mid-workflow.
            </p>
          </div>

          <Link
            prefetch={true}
            href="/chat"
            className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-accent-brand px-6 text-sm font-medium text-accent-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98]"
          >
            Open Workspace
          </Link>
        </RevealBlock>
      </div>
    </section>
  );
}
