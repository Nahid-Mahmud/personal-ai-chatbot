---
name: AIO Chat
description: Multi-model AI conversation workspace and context management platform
colors:
  signal-emerald: "#047857"
  signal-emerald-dark: "#00d084"
  signal-emerald-fg: "#fafafa"
  signal-emerald-dark-fg: "#07130e"
  anodized-chassis: "#0d1014"
  anodized-bezel: "#13171e"
  obsidian-ink: "oklch(0.18 0.006 260)"
  cool-paper: "oklch(0.985 0.002 247)"
  surface-card: "oklch(0.995 0.001 247)"
  surface-sidebar: "oklch(0.975 0.002 247)"
  surface-muted: "oklch(0.955 0.003 247)"
  surface-accent: "oklch(0.945 0.004 247)"
  obsidian-slate: "oklch(0.145 0.005 260)"
  surface-card-dark: "oklch(0.185 0.006 260)"
  foreground-ink: "oklch(0.16 0.006 260)"
  muted-ink: "oklch(0.45 0.008 260)"
  hairline-border: "oklch(0.90 0.004 260)"
  input-border: "oklch(0.89 0.004 260)"
  destructive-crimson: "oklch(0.55 0.22 27.3)"
typography:
  display:
    fontFamily: "Archivo, Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 4vw, 3.25rem)"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.375
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
    letterSpacing: "normal"
  label:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
    letterSpacing: "normal"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-brand:
    backgroundColor: "{colors.signal-emerald}"
    textColor: "{colors.signal-emerald-fg}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 20px"
  button-primary:
    backgroundColor: "{colors.obsidian-ink}"
    textColor: "{colors.cool-paper}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-outline:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.foreground-ink}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 20px"
  badge-active:
    backgroundColor: "{colors.signal-emerald}"
    textColor: "{colors.signal-emerald-fg}"
    rounded: "{rounded.md}"
    padding: "2px 8px"
  card-context:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.foreground-ink}"
    rounded: "{rounded.xl}"
    padding: "20px 24px"
  input-default:
    backgroundColor: "transparent"
    textColor: "{colors.foreground-ink}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "4px 12px"
  preset-tab-active:
    backgroundColor: "{colors.signal-emerald}"
    textColor: "{colors.signal-emerald-fg}"
    rounded: "{rounded.lg}"
    padding: "6px 12px"
---

# Design System: AIO Chat

## Overview

**Creative North Star: "The Oscilloscope & Logic-Analyzer Bench"**

AIO Chat is designed like a calibrated hardware test bench: quiet neutral surfaces frame dark anodized instrument scopes (`#0d1014`) where live phosphor traces (`#00d084`) and interactive channel switches expose multi-model streaming, reasoning traces, diffs, and Mermaid diagrams without marketing fluff.

Instead of decorative chrome, the interface relies on crisp hairline borders (`1px`), subtle tonal stepping between background, sidebar, and card planes, and `Geist Mono` metadata tags for technical legibility. Signal Emerald is reserved strictly for primary calls-to-action, active selections, and focus rings—never diluted across decorative backgrounds. The system explicitly rejects neon AI gradients, glowing glassmorphism, and decorative clutter.

**Key Characteristics:**

- **Tonal & Hairline-First:** Surfaces separate through subtle lightness shifts and `1px` borders rather than heavy drop shadows.
- **Technical Typography:** `Geist` carries crisp UI and prose legibility while `Geist Mono` anchors eyebrows, model identifiers, and status badges.
- **Tactile & Restrained Controls:** Interactive buttons and tabs pair clean borders with subtle `0.98` active-press feedback and exponential ease-out reveals.
- **Single Signal Accent:** Signal Emerald marks active state, primary workspace entry, and keyboard focus without competing with rendered markdown or media.

## Colors

A restrained neutral slate-paper foundation paired with a single high-contrast Signal Emerald accent that shifts cleanly between light and dark modes.

### Primary

- **Signal Emerald** (`signal-emerald` / `signal-emerald-dark`): Used exclusively for primary workspace CTAs ("Open Chat"), active preset tabs, active context badges, sidebar active indicators, and keyboard focus rings. Its scarcity gives immediate directional clarity.
- **Obsidian Ink** (`obsidian-ink`): High-contrast dark ink used for standard `default` shadcn action buttons and primary text selections in light mode, inverting cleanly to light ink in dark mode.

### Neutral

- **Cool Paper** (`cool-paper` / `obsidian-slate`): The root canvas background (`--background`), calibrated with a faint cool-blue undertone (`hue 247`–`260`) to prevent clinical glare.
- **Surface Card** (`surface-card` / `surface-card-dark`): Slightly elevated card and popover plane (`--card`), one lightness step brighter than the canvas in both light and dark themes.
- **Surface Sidebar** (`surface-sidebar`): Dedicated navigation plane (`--sidebar`) sitting visually between the root canvas and elevated cards.
- **Surface Muted & Accent** (`surface-muted`, `surface-accent`): Quiet hover fills, inactive tab pills, and secondary button surfaces.
- **Foreground & Muted Ink** (`foreground-ink`, `muted-ink`): Primary reading ink and secondary metadata/placeholder ink.
- **Hairline & Input Borders** (`hairline-border`, `input-border`): Crisp `1px` structural dividers (`oklch(0.90 0.004 260)` in light mode; translucent white `12%`–`16%` in dark mode).

### Semantic

- **Destructive Crimson** (`destructive-crimson`): Reserved for delete confirmations, error alerts, and invalid field states.

### Named Rules

**The Signal-Only Emerald Rule.** Signal Emerald (`--accent-brand`) is reserved for primary CTAs, active selections, and focus rings (`--ring`). Never use it as a large container fill or decorative background wash.

**The Cool-Neutral Plane Rule.** All surface grays carry a subtle cool slate hue (`247`–`260` in OKLCH) so borders, cards, and sidebars feel unified rather than muddy.

## Typography

**Display Font:** `Archivo` (`--font-archivo`, fallback `Geist, ui-sans-serif, system-ui, sans-serif`)
**Body Font:** `Geist` (`--font-geist-sans`, fallback `ui-sans-serif, system-ui, sans-serif`)
**Label/Mono Font:** `Geist Mono` (`--font-geist-mono`, fallback `ui-monospace, SFMono-Regular, monospace`)

**Character:** Clean geometric sans-serif proportions paired with a crisp technical monospace voice for model IDs, metadata pills, and section eyebrows.

### Hierarchy

- **Display** (`600`, `clamp(2.25rem, 4vw, 3.25rem)`, `1.08` line-height, `-0.025em` tracking): Hero headlines only; tight leading and tracking give authority without oversized bloat.
- **Headline** (`600`, `1.25rem`, `1.25` line-height, `-0.015em` tracking): Section headers and modal titles.
- **Title** (`500`, `1rem`, `1.375` line-height, `-0.01em` tracking): Card titles (`ContextCard`), brand wordmark (`AIO Chat`), and dialog headers.
- **Body** (`400`, `0.875rem`–`1.125rem`, `1.625` line-height): Conversational messages, card descriptions, and hero lead copy (capped at `48ch` in hero intro).
- **Label** (`500`, `0.6875rem`–`0.75rem`, `1.33` line-height, `0.18em` uppercase tracking for eyebrows; normal tracking for badges): Eyebrow labels (`Multi-Model Workspace`), model metadata, and `Built-in` / `Active` status pills.

### Named Rules

**The Monospace Metadata Rule.** Technical identifiers—model names, attachment counts, timing badges, and section eyebrows—always render in `Geist Mono` at `11px`–`12px` to separate system metadata from prose.

## Layout

Marketing pages center within a `max-w-7xl` (`1280px`) container with responsive horizontal padding (`16px` mobile, `24px` tablet+). The hero pairs a 12-column asymmetric split (`5` columns copy, `7` columns interactive `WorkspacePreview`) beneath a sticky `64px` (`h-16`) header.

Application views use `AppShell`, a full-height flex layout pairing a `bg-card` collapsible `Sidebar` with a scrollable main workspace. The global `@utility container` scales up to `1440px` on wide viewports (`>= 1440px`) with `20px` desktop gutters.

## Elevation & Depth

Surfaces are **Tonal & Hairline-First**. Depth is communicated primarily by stepping background lightness (`--background` → `--sidebar` → `--card`) and framing containers with `1px` `--border` lines. Shadows are intentionally scarce and subtle (`shadow-xs` on interactive form/button controls, `shadow-sm` on featured hero preview cards), while dense workspace cards (`ContextCard`) use `shadow-none` and signal interactivity through border contrast shifts (`hover:border-foreground/20`).

### Shadow Vocabulary

- **Control Subtle (`shadow-xs`)** (`0 1px 2px 0 rgb(0 0 0 / 0.05)`): Applied to standard `Button`, `Input`, and `Textarea` primitives for faint tactile separation.
- **Surface Subtle (`shadow-sm`)** (`0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`): Reserved for base `Card` containers and the hero `WorkspacePreview` frame.
- **Header Frosted (`backdrop-blur-md`)**: Applied to the sticky `HomePageHeader` (`bg-background/85`) so scrolling content softens cleanly behind navigation.

### Named Rules

**The Hairline-First Rule.** Separate adjacent panels and cards with `1px` `--border` strokes and tonal background steps before reaching for drop shadows.

## Shapes

The system anchors on a `0.5rem` (`8px`) base radius (`--radius`), deriving four consistent steps: `sm` (`4px`), `md` (`6px`), `lg` (`8px`), and `xl` (`12px`). Compact badges, inputs, and icon buttons use `6px` (`rounded-md`); primary CTA buttons, navigation items, and preset tabs use `8px` (`rounded-lg`); cards and the `WorkspacePreview` frame use `12px` (`rounded-xl`). Sharp `0px` corners are avoided outside internal code/table cells, and full-pill `9999px` radii are omitted on primary controls to preserve architectural precision.

## Components

Controls feel **tactile and restrained**: crisp `1px` borders, `Geist Mono` metadata pills, and subtle `0.98` active press feedback (`0.96` on compact icon buttons).

### Buttons

- **Shape:** Gently rounded (`8px` for primary marketing CTAs and workspace actions; `6px` for standard `ui/button` primitives).
- **Brand Primary:** Signal Emerald fill (`--accent-brand`) with high-contrast foreground (`--accent-brand-foreground`), `44px` hero height (`20px` horizontal padding) or `36px` header height (`16px` horizontal padding).
- **Default / Ink:** `--primary` fill with `--primary-foreground`, `36px` height, `8px 16px` padding, `shadow-xs`.
- **Hover / Focus / Active:** `hover:opacity-90` on brand CTAs, `hover:bg-accent` on outline/ghost controls, `3px` `--ring` (`#047857` / `#10b981` at `50%` opacity) on `focus-visible`, and `active:scale-[0.98]` press feedback.
- **Outline / Secondary / Ghost:** `border-border` on `--card` or `--background` for outline; `--secondary` fill for secondary actions; transparent with `--accent` hover for ghost icon triggers.

### Chips / Badges

- **Style:** Compact `6px` (`rounded-md`) pill with `2px 8px` padding, `11px`–`12px` `Geist Mono` or medium sans text, `1px` border or translucent tint.
- **State:** `Built-in` uses `--secondary` fill; `Active` uses `15%` Signal Emerald tint (`bg-accent-brand/15`) with Signal Emerald text.

### Cards / Containers

- **Corner Style:** `12px` (`rounded-xl`).
- **Background:** `--card` (`surface-card` / `surface-card-dark`) with `--card-foreground`.
- **Shadow Strategy:** `shadow-sm` on standalone cards; `shadow-none` on dense grid cards (`ContextCard`) with `hover:border-foreground/20`.
- **Border:** `1px solid var(--border)`, with internal `1px` `border-t` dividers separating `CardFooter` actions.
- **Internal Padding:** `20px`–`24px` (`py-5` to `py-6`, `px-6`).

### Inputs / Fields

- **Style:** `1px solid var(--input)` stroke, transparent background in light mode (`bg-input/30` in dark mode), `6px` (`rounded-md`) radius, `36px` height (`Input`) or `min-h-16` auto-sizing (`Textarea`), `shadow-xs`.
- **Focus:** Shifts border to `--ring` and adds a `3px` `--ring/50` focus halo.
- **Error / Disabled:** `aria-invalid` shifts border to `--destructive` with a `20%`–`40%` destructive ring; disabled reduces opacity to `50%`.

### Navigation

- Sticky `64px` top bar (`HomePageHeader`) with `BrandMark`, `14px` muted-to-foreground links, theme toggle, and Signal Emerald CTA; collapses to a `Menu` / `X` drawer on mobile.
- Workspace `Sidebar` pairs `BrandMark`, `Chat` (with quick `+` New Chat trigger) and `Contexts` `NavItem` links (`8px` radius), and a searchable conversation history list.

### Signature Component: WorkspacePreview & BrandMark

- **`BrandMark`:** A `20x20` rounded-square (`rx="4.5"`) `1.5px` stroke frame containing two horizontal message lines and a Signal Emerald status dot—visually anchoring both the marketing header and workspace sidebar.
- **`WorkspacePreview` (Logic-Analyzer Scope):** An interactive `12px`-rounded dark anodized chassis (`#0d1014`) with a `#13171e` bezel bar, `CH1`–`CH3` channel softkeys (`Code & Diff`, `Reasoning & Mermaid`, `HTML & Attachments`), a calibrated SVG graticule with an animated `#00d084` phosphor waveform trace, and a live output readout that launches `/chat` pre-configured.

## Do's and Don'ts

### Do:

- **Do** reserve Signal Emerald (`--accent-brand`) strictly for primary CTAs, active tabs/contexts, and focus rings (**The Signal-Only Emerald Rule**).
- **Do** use `Geist Mono` at `11px`–`12px` for model names, eyebrows, and status badges (**The Monospace Metadata Rule**).
- **Do** rely on `1px` `--border` lines and subtle OKLCH lightness steps before adding shadows (**The Hairline-First Rule**).
- **Do** include `active:scale-[0.98]` on primary buttons and respect `prefers-reduced-motion` on all transitions and `MotionPrimitives`.

### Don't:

- **Don't** introduce neon AI gradients, glowing glassmorphism, or multi-hue accent badges.
- **Don't** apply heavy drop shadows (`shadow-lg`, `shadow-xl`) to cards or workspace containers.
- **Don't** mix warm-yellow or uncalibrated grays into surfaces; keep neutral backgrounds in the cool slate `247`–`260` OKLCH hue range.
