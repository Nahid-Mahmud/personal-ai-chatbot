export interface CapabilityTile {
  id: string;
  title: string;
  description: string;
  span: "wide" | "narrow" | "half";
  kind: "code" | "reasoning" | "diagrams" | "multimodal" | "privacy" | "models";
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
    title: "Structured Markdown, Math & Data Blocks",
    description:
      "GFM tables, KaTeX math formulas, syntax-highlighted code with one-click copy, plus interactive CSV, JSON, and diff viewers.",
    span: "wide",
    kind: "code",
  },
  {
    id: "reasoning-mode",
    title: "Collapsible Reasoning Mode",
    description:
      "Toggle reasoning output from the composer and inspect collapsible <think> and <plan> steps inline.",
    span: "narrow",
    kind: "reasoning",
  },
  {
    id: "mermaid-html",
    title: "Mermaid Diagrams & Live Previews",
    description:
      "Render Mermaid diagrams with zoom, pan, and SVG/PNG export, or toggle live rendered HTML and SVG previews.",
    span: "narrow",
    kind: "diagrams",
  },
  {
    id: "multimodal-attachments",
    title: "Images & PDF Attachments",
    description:
      "Attach up to 4 client-compressed images with lightbox inspection, or 1 PDF up to 2 MB per message for document analysis.",
    span: "wide",
    kind: "multimodal",
  },
  {
    id: "local-storage",
    title: "Local-First Thread Persistence",
    description:
      "Conversations, contexts, and image blobs stay in browser localStorage and IndexedDB with instant sidebar search.",
    span: "half",
    kind: "privacy",
  },
  {
    id: "streaming-actions",
    title: "Streaming, Routing & Message Actions",
    description:
      "Real-time SSE streaming with one-click stop, OpenRouter Free Models auto-routing, regenerate, and edit-and-resend.",
    span: "half",
    kind: "models",
  },
];

export const ARCHITECTURE_SPECS: ArchitectureSpecGroup[] = [
  {
    id: "persistence",
    heading: "Client-Side Persistence",
    summary: "No account gate. Threads, contexts, and media stay in your browser and survive reloads.",
    items: [
      {
        label: "Context Library",
        detail: "Create, edit, duplicate, and switch reusable system prompts across sessions.",
      },
      {
        label: "Thread Continuity & Search",
        detail: "Multi-thread history persists in localStorage with dedicated /chat/[id] routes and sidebar filtering.",
      },
      {
        label: "IndexedDB Media Storage",
        detail: "Attached images are resized client-side and stored in IndexedDB alongside PDF document payloads.",
      },
    ],
  },
  {
    id: "runtime",
    heading: "Response & Rendering Runtime",
    summary: "Built for technical reading, diagramming, live previews, and rapid iteration.",
    items: [
      {
        label: "Reasoning & Rich Formatting",
        detail: "Collapsible thinking blocks, GFM tables, KaTeX math, syntax highlighting, and CSV/JSON/diff viewers.",
      },
      {
        label: "Mermaid & Live HTML/SVG",
        detail: "Interactive Mermaid diagrams with zoom, pan, and SVG/PNG export plus sandboxed HTML/SVG preview toggles.",
      },
      {
        label: "Streaming & Message Actions",
        detail: "SSE streaming via OpenRouter Free Models Router with stop, regenerate, and edit-and-resend controls.",
      },
    ],
  },
];
