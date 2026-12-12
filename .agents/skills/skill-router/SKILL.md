---
name: select-skill
description: >-
  Analyze any incoming user request or task and select the optimal, appropriate
  skill (or ordered pipeline of skills) from all available workspace and
  environment skills. ALWAYS pairs any chosen skill with caveman full mode
  and deslop for maximum token efficiency, zero fluff, and clean diffs.
  Enforces strict engineering invariants, prevents skill mismatch, and resolves
  conflicting priorities. Use for "select skill", "pick skill", "skill selector",
  "which skill", "select appropriate available skill", /select-skill, or at task intake.
---

# Skill Selector & Router (Always Caveman Full + Deslop)

Evaluate incoming user requests and route them to the most appropriate skill or composite pipeline across workspace (`.agents/skills/`) and environment capabilities.

> [!IMPORTANT]
> **Universal Invariants: Always load `caveman full` and `deslop`**.
> Every skill selection and task execution operates in **caveman full** mode:
> - Drop articles (`a`, `an`, `the`), pleasantries, filler, and hedging.
> - Fire tool calls directly with **zero narration** before or between calls.
> - Keep technical terms, exact error strings, code blocks, and file paths verbatim.
> - Response pattern: `[thing] [action] [reason]. [proof / verification]. [next step].`
>
> Every code-modifying task **must** run **`deslop`** on the diff before final verification (`verify-and-stop`) or completion:
> - Remove unnecessary comments, abnormal defensive checks/try-catch on trusted paths, `any` casts, deep nesting, and style inconsistencies.
> - Keep behavior unchanged; prefer minimal, focused edits.

---

## 1. Skill Selection Decision Flow

```mermaid
flowchart TD
    Start([Task Intake + Caveman Full + Deslop]) --> PlanCheck{Plan only / no code?}
    PlanCheck -- Yes --> S_Plan[planning-mode\nRead-only explore + save plan/NN-*.md]
    PlanCheck -- No --> BugCheck{Is it a bug / failure?}
    
    BugCheck -- Yes --> KnownRoot{Is root cause verified?}
    KnownRoot -- No --> S_Investigate[investigate-first\nGather proof before code edit]
    KnownRoot -- Yes --> S_Surgical[surgical-patch\nNarrowest layer fix + test]
    
    BugCheck -- No --> UICheck{Is it UI / Frontend styling?}
    
    UICheck -- Yes --> UIKind{What type of UI task?}
    UIKind -- Component / Primitive --> S_Shadcn[shadcn + lean-build\nFollow DESIGN_SYSTEM.md]
    UIKind -- Aesthetic / Polish / Redesign --> S_Impeccable[impeccable / design-taste-frontend\nAnti-slop, UX & typography audit]
    UIKind -- Micro-interactions / Animation --> S_Motion[motion-framer\nSpring physics & reduced-motion]
    UIKind -- Modern Web APIs / Standards --> S_WebGuide[modern-web-guidance\nDialogs, popovers, container queries]
    
    UICheck -- No --> ArchCheck{Architecture / Code Change?}
    ArchCheck -- New Feature / API Slice --> S_Lean[lean-build\nMinimal scope, zero bloat]
    ArchCheck -- Chrome Extension / MV3 --> S_ChromeExt[chrome-extensions\nMV3 APIs, popup, side panel, CWS]
    ArchCheck -- Restructure / Clean up --> S_Refactor[safe-refactor\nPreserve behavior with baseline proof]
    ArchCheck -- Schema / Dependency / API Migration --> S_Migration[migration\nReversible steps + rollback plan]
    ArchCheck -- Only verify / run checks --> S_Verify[verify-and-stop\nSmallest proof set, immediate stop]
    ArchCheck -- Code Review / Commit --> S_Review[caveman-review / caveman-commit\nDense, intent-focused delivery]
```

---

## 2. Complete Skills Catalog & Decision Matrix

### A. Diagnostics & Problem Solving

| Skill | Primary Trigger / When to Use | Core Invariant | Paired Mode |
|---|---|---|---|
| `investigate-first` | Unknown bugs, intermittent issues, unexpected regressions, performance bottlenecks, unverified crashes. | **Zero product code edits** until 1 causal mechanism is backed by falsifiable evidence. | `caveman full` |
| `surgical-patch` | Confirmed bug with known root cause, narrow regression, failing test, localized fix. | Touch only the **narrowest responsible layer**; zero unrelated cleanup; provide regression test. | `caveman full` |
| `debug-optimize-lcp` | Page load speed issues, Largest Contentful Paint (LCP) regression, Core Web Vitals audit. | Target real bottlenecks (image priority, render-blocking resources). | `caveman full` |
| `chrome-devtools` / `a11y-debugging` | Interactive browser debugging, live accessibility audit, focus order, ARIA validation. | Verify directly in rendered DOM; enforce WCAG standards. | `caveman full` |

### B. Feature Development & Refactoring

| Skill | Primary Trigger / When to Use | Core Invariant | Paired Mode |
|---|---|---|---|
| `lean-build` | New feature, new route/page, new endpoint, new store flow, integrating a new service. | Define **strict non-goals**; reuse existing repository patterns; deliver the minimal complete slice. | `caveman full` |
| `chrome-extensions` | Chrome/browser extensions, `manifest.json`, content scripts, service workers, popup/side panel, `chrome.*` APIs, CWS publishing. | Manifest V3 compliance; only reference icon files that exist (or omit); never invent permissions. | `caveman full` |
| `safe-refactor` | Code restructuring, file extraction, directory reorganization, type consolidation, dead code removal. | **Zero behavior change**. Bracket all edits with identical before-and-after verification. | `caveman full` |
| `migration` | Database schema change, API contract updates, breaking dependency upgrades, data conversions. | **Reversibility**. Must document and test a clear rollback path and backward compatibility. | `caveman full` |

### C. Frontend, UI, Motion & Design System

> [!IMPORTANT]
> For all UI tasks in this repository, **`DESIGN_SYSTEM.md` and `AGENTS.md` are mandatory baselines**.
> - Use semantic tokens (`bg-primary`, `text-muted-foreground`, `border-border`). Never use raw hex (except `FarmHutLogo.tsx`).
> - Verify both **light** and **dark mode** (dark mode is pure black `#000000`).
> - Do not directly mutate base primitives in `src/components/ui/`; compose them or pass `className`.
> - Check conversion requirements (Section 5 of `DESIGN_SYSTEM.md`) for store pages.

| Skill | Primary Trigger / When to Use | Core Invariant | Paired Mode |
|---|---|---|---|
| `shadcn` | Adding, styling, or composing UI components; working with primitives (`button`, `dialog`, `table`). | Compose from `src/components/ui/` or install via CLI; preserve accessibility attributes. | `caveman full` |
| `impeccable` | Comprehensive UI review, layout hierarchy, cognitive load, typography, form polish, error states. | Audit first; elevate details (spacing, contrast, states); eliminate visual sloppiness. | `caveman full` |
| `design-taste-frontend` / `frontend-design` | Crafting distinctive, premium visual design; overcoming generic template AI appearances. | Intentional aesthetics, bespoke typography hierarchy, cohesive palettes aligned with brand. | `caveman full` |
| `motion-framer` | Complex transitions, modal/drawer enters, interactive gestures, spring animations. | Use natural spring physics; always wrap with `prefers-reduced-motion` compliance. | `caveman full` |
| `modern-web-guidance` | HTML/CSS & client-side JS: dialogs, popovers, tables, dark mode, forms, CWV, anchor positioning, view transitions. | **Execute FIRST** via `npx -y modern-web-guidance@latest search` & `retrieve` before writing ad-hoc code. | `caveman full` |

### D. Planning, Verification, Review & Subagent Delegation

| Skill | Primary Trigger / When to Use | Core Invariant | Paired Mode |
|---|---|---|---|
| `planning-mode` | Planning request before implementation ("plan", "planning mode", "write a plan", "create a plan"). | **Zero code edits, zero install/build runs**; save atomic step plan to `plan/<NN>-<short-kebab-name>.md`. | `caveman full` |
| `verify-and-stop` | User asks "verify", "run tests", "check build", "does this compile", or final acceptance gate. | Run the **smallest sufficient proof set**; stop immediately once conditions pass; do not scope-creep. | `caveman full` |
| `caveman-review` | Code review request, PR diff inspection, quality audit of recent changes. | One line per finding with exact location, problem, and actionable fix (`path:line: <severity>: <problem>. <fix>`). | `caveman full` |
| `deslop` | **Always** after any code edit, before `verify-and-stop` / completion. | Check diff against `main`; strip unnecessary comments, abnormal `try/catch`, `any` casts, deep nesting; keep behavior unchanged. | `caveman full` |
| `caveman-commit` | Creating git commit messages. | Conventional Commits compressed to core intent only; no filler words. | `caveman full` |
| `cavecrew` | Multi-file codebase exploration, isolated 1-2 file edits, or heavy diff reviews via subagents. | Hand off to dedicated subagents (`cavecrew-investigator`, `cavecrew-builder`, `cavecrew-reviewer`) to preserve context. | `caveman full` |
| `caveman-explore` | Cold-start symbol/file location without loading large file reads into main context. | Return `path:line` citations only. Keep reads in tool subshell. | `caveman full` |

---

## 3. Multi-Skill Composition Recipes (Pipelines)

Execute multi-phase tasks in staged order while maintaining `caveman full`:

### Recipe 1: Complex Bug Resolution
1. **`investigate-first`**: Formulate hypothesis, inspect call stack, verify reproduction.
2. **`surgical-patch`**: Apply minimal fix at exact responsible layer.
3. **`deslop`**: Remove AI-generated slop from the branch diff.
4. **`verify-and-stop`**: Run test / build gate to prove regression resolved.
5. **`caveman-commit`**: Create clean Conventional Commit.

### Recipe 2: New Storefront Feature
1. **`lean-build`**: Map out required components, props, and boundary interfaces.
2. **`shadcn` + `DESIGN_SYSTEM.md`**: Assemble primitives using semantic tokens.
3. **`motion-framer`** (if animated): Add micro-interactions and smooth layout transitions.
4. **`impeccable`**: Verify typography, spacing, mobile responsiveness, and dark mode contrast.
5. **`deslop`**: Remove AI-generated slop from the branch diff.
6. **`verify-and-stop`**: Verify type check (`npm run build`) and conversion requirements.

### Recipe 3: Safe Architectural Restructure
1. **`caveman-explore`**: Locate all symbol references across repository.
2. **`safe-refactor`**: Move/extract files with behavior-preserving transformations.
3. **`deslop`**: Remove AI-generated slop from the branch diff.
4. **`verify-and-stop`**: Verify compiler, test suite, and bundle gates remain green.

### Recipe 4: Plan-First Feature Delivery
1. **`planning-mode`**: Explore codebase read-only and save atomic plan to `plan/<NN>-<short-kebab-name>.md`.
2. **Execute step-by-step**: Route each approved step via `lean-build` / `shadcn` / `surgical-patch` → `deslop` → `verify-and-stop`.

---

## 4. Conflict Resolution Rules

1. **Bug Fix vs. Refactoring**:
   - Separate them. Apply `surgical-patch` first, verify, then apply `safe-refactor`.
2. **Aesthetic Polish vs. Feature Scope**:
   - Never allow visual polish to expand scope. Constrain changes to styling, tokens, and UX states.
3. **Shadcn Component Customization**:
   - Never mutate `src/components/ui/*.tsx` directly unless library has no other hook. Compose with custom wrappers.

---

## 5. Intake Announcement Protocol

On task intake, emit this single-line badge before firing tools:

```text
[Skill: <primary-skill>] [Caveman: full] [Deslop: always] (Pipeline: <stage-1> → deslop → <stage-2>)
```

*Example:*
```text
[Skill: surgical-patch] [Caveman: full] [Deslop: always] (Pipeline: surgical-patch → deslop → verify-and-stop)
```
