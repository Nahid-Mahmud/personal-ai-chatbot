import Image from "next/image";
import { RevealBlock } from "./MotionPrimitives";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Select a target model",
    body: "Pick from OpenRouter free-tier instruction models or route to a local Ollama instance.",
  },
  {
    step: "02",
    title: "Attach media and reasoning mode",
    body: "Prepend a saved system prompt, attach up to 4 images or a PDF, and toggle Reasoning Mode when needed.",
  },
  {
    step: "03",
    title: "Keep work in your browser",
    body: "Threads, contexts, and compressed images persist in localStorage and IndexedDB with instant sidebar search.",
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
              <h2 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
                One context library across every model
              </h2>
              <p className="max-w-[60ch] text-base leading-relaxed text-muted-foreground">
                Instead of repeating system instructions whenever you switch models, store your prompts once and pair
                them with any active conversation.
              </p>
            </div>

            <ol className="space-y-5 border-t border-border pt-6">
              {WORKFLOW_STEPS.map((item) => (
                <li key={item.step} className="grid grid-cols-[2rem_1fr] gap-3">
                  <span className="font-mono text-xs font-medium text-accent-brand pt-1">{item.step}</span>
                  <div>
                    <h3 className="text-base font-medium text-foreground">{item.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}

export default About;
