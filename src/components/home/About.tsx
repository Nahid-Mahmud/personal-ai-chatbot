import Image from "next/image";
import { RevealBlock } from "./MotionPrimitives";

const SIGNAL_STAGES = [
  {
    stage: "Input Bus",
    title: "Select a target model and context",
    body: "Pick OpenRouter Free Models Router or a local Ollama instance, prepend a saved system prompt, and attach up to 4 images or a PDF.",
  },
  {
    stage: "Stream Trace",
    title: "Inspect reasoning and live renders",
    body: "Toggle Reasoning Mode in the composer to inspect collapsible <think> and <plan> steps alongside Mermaid diagrams and HTML previews.",
  },
  {
    stage: "Local Store",
    title: "Keep work in your browser",
    body: "Threads, contexts, and compressed images persist in localStorage and IndexedDB with instant sidebar search and zero account gate.",
  },
];

function About() {
  return (
    <section id="workflow" className="border-t border-border py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <RevealBlock className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 lg:gap-14">
          <div className="md:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-muted">
              <Image
                src="/images/context-editorial.jpg"
                alt="Mechanical keyboard and zinc notebook on a dark stone desk"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="space-y-8 md:col-span-6">
            <div className="space-y-3">
              <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-foreground md:text-4xl">
                One context library across every model
              </h2>
              <p className="max-w-[60ch] text-base leading-relaxed text-muted-foreground">
                Instead of repeating system instructions whenever you switch models, store your prompts once and pair
                them with any active conversation.
              </p>
            </div>

            <dl className="divide-y divide-border border-t border-border">
              {SIGNAL_STAGES.map((item) => (
                <div key={item.stage} className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-[7.5rem_1fr] sm:gap-4">
                  <dt className="font-mono text-xs font-medium text-accent-brand sm:pt-0.5">{item.stage}</dt>
                  <dd>
                    <h3 className="text-base font-medium text-foreground">{item.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}

export default About;
