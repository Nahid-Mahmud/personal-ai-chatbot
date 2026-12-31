const SIGNAL_STAGES = [
  {
    stage: "Input Bus",
    title: "Select a target model and context",
    body: "Route requests through OpenRouter Free Models Router, prepend a saved system prompt, and attach up to 4 images or a PDF.",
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

const SAMPLE_CONTEXTS = [
  {
    name: "Code reviewer",
    scope: "TypeScript, React",
    prompt: "Flag stale closures, missing cleanup, and unnecessary state. Reply with a minimal unified diff first.",
  },
  {
    name: "Architecture memo",
    scope: "System design",
    prompt: "Map request boundaries, failure modes, and storage tradeoffs. Include a Mermaid flowchart when helpful.",
  },
  {
    name: "Concise explainer",
    scope: "Debugging",
    prompt: "Explain the root cause in two sentences, show the exact failing line, then suggest the smallest patch.",
  },
];

function About() {
  return (
    <section id="workflow" className="border-t border-border py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-12 lg:gap-14">
          <div className="overflow-hidden rounded-xl border border-border bg-card md:col-span-6">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <span className="font-mono text-xs font-medium text-foreground">Saved contexts</span>
              <span className="font-mono text-xs text-muted-foreground">localStorage</span>
            </div>
            <ul className="divide-y divide-border">
              {SAMPLE_CONTEXTS.map((ctx, index) => (
                <li
                  key={ctx.name}
                  className={index === 0 ? "bg-accent-brand/8 px-5 py-4" : "px-5 py-4"}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-foreground">{ctx.name}</span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">{ctx.scope}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{ctx.prompt}</p>
                </li>
              ))}
            </ul>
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
        </div>
      </div>
    </section>
  );
}

export default About;
