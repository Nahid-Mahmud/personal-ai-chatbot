import Link from "next/link";
import { RevealBlock } from "./MotionPrimitives";

export default function CtaSection() {
  return (
    <section className="border-t border-border py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <RevealBlock className="flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-[#0d1014] p-8 text-zinc-100 md:flex-row md:items-center md:p-12">
          <div className="max-w-[55ch] space-y-2">
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-zinc-50 md:text-3xl">
              Start a context-aware session
            </h2>
            <p className="text-base leading-relaxed text-zinc-400">
              Configure your system prompt once and switch models mid-workflow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              prefetch={true}
              href="/contexts"
              className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-white/15 bg-white/5 px-5 text-sm font-medium text-zinc-100 transition-colors hover:bg-white/10 active:scale-[0.98]"
            >
              Browse Contexts
            </Link>
            <Link
              prefetch={true}
              href="/chat"
              className="inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-[#00d084] px-6 text-sm font-medium text-[#07130e] transition-transform hover:opacity-90 active:scale-[0.98]"
            >
              Open Workspace
            </Link>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
