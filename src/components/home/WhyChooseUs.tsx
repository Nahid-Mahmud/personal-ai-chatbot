import { ARCHITECTURE_SPECS } from "@/data/features";
import { RevealBlock } from "./MotionPrimitives";

export default function WhyChooseUs() {
  return (
    <section className="border-t border-border py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <RevealBlock className="max-w-[65ch] space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            Built for daily technical work
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Predictable local-first persistence paired with streaming reasoning, Mermaid diagrams, live previews, and
            multimodal attachments.
          </p>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {ARCHITECTURE_SPECS.map((group, idx) => (
            <RevealBlock
              key={group.id}
              delay={idx * 0.06}
              className="rounded-xl border border-border bg-card p-6 sm:p-8"
            >
              <h3 className="text-lg font-medium text-foreground">{group.heading}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{group.summary}</p>

              <dl className="mt-6 space-y-4 border-t border-border pt-6">
                {group.items.map((item) => (
                  <div key={item.label} className="space-y-1">
                    <dt className="text-sm font-medium text-foreground">{item.label}</dt>
                    <dd className="text-sm leading-relaxed text-muted-foreground">{item.detail}</dd>
                  </div>
                ))}
              </dl>
            </RevealBlock>
          ))}
        </div>
      </div>
    </section>
  );
}
