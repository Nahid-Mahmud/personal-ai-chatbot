export interface CapabilityTile {
  id: string;
  title: string;
  description: string;
  span: "wide" | "narrow";
  kind: "code" | "privacy" | "shortcuts" | "models";
}

export interface ArchitectureSpecGroup {
  id: string;
  heading: string;
  summary: string;
  items: {
    label: string;
    detail: string;
  }[];
}

export const CAPABILITY_TILES: CapabilityTile[] = [
  {
    id: "markdown-code",
    title: "Structured Markdown & Syntax Highlighting",
    description:
      "GFM tables, blockquotes, lists, and fenced code blocks render cleanly with one-click copy.",
    span: "wide",
    kind: "code",
  },
  {
    id: "local-storage",
    title: "Local-First Persistence",
    description:
      "Threads, selected models, and custom system contexts stay in your browser via Redux Persist.",
    span: "narrow",
    kind: "privacy",
  },
  {
    id: "composer-flow",
    title: "Keyboard-First Composer",
    description:
      "Auto-expanding prompt input with Enter to send, Shift+Enter for new lines, and instant reset.",
    span: "narrow",
    kind: "shortcuts",
  },
  {
    id: "openrouter-catalog",
    title: "Four Models, One Context Pipeline",
    description:
      "Switch models from the header without losing thread history or active system instructions.",
    span: "wide",
    kind: "models",
  },
];

export const ARCHITECTURE_SPECS: ArchitectureSpecGroup[] = [
  {
    id: "persistence",
    heading: "Client-Side Persistence",
    summary: "No account gate. State stays in local storage and survives page reloads.",
    items: [
      {
        label: "Context Library",
        detail: "Create, edit, duplicate, and activate reusable system prompts across sessions.",
      },
      {
        label: "Thread Continuity",
        detail: "Conversation history persists automatically with one-click reset when starting fresh.",
      },
      {
        label: "Zero Lock-In",
        detail: "Copy any context or assistant output to clipboard in a single click.",
      },
    ],
  },
  {
    id: "runtime",
    heading: "Model & Rendering Runtime",
    summary: "Built for technical reading, code review, and rapid model comparison.",
    items: [
      {
        label: "OpenRouter Routing",
        detail: "Switch between Liquid, Arcee, NVIDIA NeMoTron, and Qwen2.5 directly from the top bar.",
      },
      {
        label: "Local Ollama Support",
        detail: "Optional local endpoint client at localhost:11434 when running local weights.",
      },
      {
        label: "GFM & Prism Output",
        detail: "Renders tables, inline code, and multi-line code blocks with dedicated copy controls.",
      },
    ],
  },
];
