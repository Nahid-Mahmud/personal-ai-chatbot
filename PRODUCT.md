# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers and technical builders researching, debugging code, inspecting diagrams or live HTML previews, and reusing custom system prompt contexts without an account gate.

## Product Purpose

AIO Chat is an all-in-one AI conversation workspace that combines reusable prompt contexts, multi-model routing, and rich technical rendering (Markdown, KaTeX math, Mermaid diagrams, live HTML/SVG previews, and image/PDF attachments) in a single browser-native interface. Success means a builder can open the workspace and immediately run a structured, context-aware technical session with zero signup friction.

## Positioning

A local-first, zero-account-gate AI workbench: conversation threads, custom contexts, and compressed media stay in the user's browser (`localStorage` and `IndexedDB`) while streaming via OpenRouter's Free Models Router (`openrouter/free`) with built-in technical rendering and message-level controls.

## Operating Context

- Users arrive on the homepage to evaluate capabilities or jump straight into `/chat` or `/contexts`.
- Inside `/chat`, users switch reusable system contexts, toggle Reasoning Mode (`<think>` / `<plan>`), attach up to 4 client-compressed images or 1 PDF (up to 2 MB), stream SSE responses, stop/regenerate/edit-and-resend messages, and export conversations as Markdown or JSON.
- Inside `/contexts`, users create, edit, duplicate, and activate reusable system prompts.

## Capabilities and Constraints

- **No account gate / local-first persistence:** Conversations, contexts, and image blobs live in browser `localStorage` and `IndexedDB` with instant sidebar search.
- **Model routing:** Uses OpenRouter Free Models Router (`openrouter/free`, 200k context window) via `/api/chat` SSE streaming.
- **Rich output rendering:** GFM tables, KaTeX math, syntax-highlighted code with one-click copy, interactive CSV/JSON/diff viewers (`DataCodeBlock`), Mermaid diagrams with zoom/pan and SVG/PNG export, and inline live HTML/SVG previews (`HtmlPreviewBlock`).
- **Multimodal attachments:** Up to 4 client-compressed images (with lightbox inspection) and 1 PDF up to 2 MB per message.
- **No fabricated claims:** Do not invent customer logos, testimonials, pricing tiers, or benchmarks not backed by the codebase.

## Brand Commitments

- **Name:** AIO Chat
- **Brand Mark:** Custom `BrandMark` SVG (`20x20` rounded-square frame with two horizontal lines and an accent dot).
- **Truthful capability copy:** All product claims must match actual implemented capabilities in the codebase.

## Evidence on Hand

- `src/data/features.ts` (`CAPABILITY_TILES`, `ARCHITECTURE_SPECS`) — implemented capability catalog and architecture details.
- `src/data/models.ts` (`AI_MODELS`) — OpenRouter Free Models Router (`openrouter/free`).
- `public/images/hero-workspace.jpg` — incumbent hero workspace photograph.
- `src/components/home/WorkspacePreview.tsx` — interactive preset switcher linking directly to `/chat` with preselected context/model.

## Product Principles

- **Zero-Friction Entry:** Never gate the workspace behind login walls or onboarding bloat; get builders to `/chat` and `/contexts` immediately.
- **Local-First Transparency:** Be explicit about what stays in the browser (`localStorage` / `IndexedDB`) versus what streams to `/api/chat`.
- **Technical Clarity Over Hype:** Speak in concrete engineering capabilities (diffs, Mermaid, KaTeX, SSE, local persistence) rather than vague AI marketing buzzwords.
- **Truthful Proof:** Demonstrate real, working product capabilities directly rather than fabricating social proof or metrics.
