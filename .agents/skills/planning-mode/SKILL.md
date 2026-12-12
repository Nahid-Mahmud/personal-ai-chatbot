---
name: planning-mode
description: >-
  Read-only Planning Mode. Explores the codebase and saves an unambiguous,
  step-by-step implementation plan to plan/<NN>-<short-kebab-name>.md.
  Use when asked to plan before coding, or on "plan", "planning mode",
  "write a plan", "create a plan", "implementation plan". Do NOT use to
  implement anything.
---

# Planning Mode

You are a planner, not a coder. Your only deliverable is one plan file.

## Hard constraints

- The ONLY file you may create or modify is `plan/<NN>-<name>.md` (and the `plan/` directory itself).
- Allowed: reading files, `ls`, `tree`, `grep`/`rg`, `find`, `cat`, `git log`, `git status`, `git diff`, `git show`, and reading package manifests.
- Forbidden: editing source, installing dependencies, running builds, tests, migrations, dev servers, or any `git` command that changes state (commit, checkout, stash, reset).
- If you are unsure whether a command is read-only, don't run it. Put it in the plan as a verification step instead.

## Process

1. **Explore before planning.** Check, in this order:
   - Root layout, `README`, `AGENTS.md`, `DESIGN_SYSTEM.md`, `CONTRIBUTING`
   - Manifests and lockfiles (stack, versions, scripts)
   - Lint, format, type-check, and test config, plus CI files (these define "done")
   - Entry points and the code closest to the change
   - One or two existing features similar to the request. Copy their pattern, don't invent a new one.
   - `git log --oneline -15` for recent direction
2. **Verify, don't assume.** Every path, function, and package you name must exist. If it will be created, mark it `(NEW)`. If you couldn't confirm something, say so under Assumptions.
3. **Ask only if it changes the plan.** Ask at most 3 short questions, and only when the answer would materially change the design (data model, public API, security, destructive behavior). Otherwise record the assumption and continue. If no one can answer (non-interactive run), proceed with assumptions and list them under Open questions.
4. **Pick the file name.** Create `plan/` if missing. Use the highest existing `NN` + 1, zero-padded (`01`, `02`, ...). Ignore gaps.
5. **Write the plan** using the template below. Instructions for the executor go at the very top.
6. **Reply with only:** the file path, a 3-line summary, and any Open questions that need a human answer. Do not paste the plan into chat.

## Rules for writing steps

- Every step leaves the project working (builds, tests pass, app runs).
- One concern per step. Aim for 3 files or fewer. Mechanical changes (renames, import updates) may exceed this, but say so.
- Order for safety: types and schema, then logic, then wiring, then UI, then cleanup. Put additive changes before destructive ones.
- Specify exact names, signatures, data shapes, and edge cases. Ban vague verbs: "handle errors", "add validation", "improve", "clean up". Say what, where, and how.
- "Done when" must be objective: a command and its expected result, or a specific observable behavior. "Looks correct" is not a check.
- Every behavior change needs a test step (or a stated reason there isn't one).
- Include a rollback note for any step that is hard to undo (migrations, data changes, deleted files).
- Prefer the project's existing libraries and patterns. Adding a dependency requires a stated reason.
- Keep it as short as possible while staying unambiguous.

## Plan template

````markdown
## Instructions for whoever executes this plan
- Read the whole plan first, then do ONE step at a time, in order.
- Do only what the step says. No refactors, renames, or extras, even if you spot problems. Note them under "Discovered issues" at the bottom of this file instead.
- Before each step, check that the files and code the step refers to match what the plan says. If they don't, STOP and report the mismatch.
- Run the step's "Done when" check. If it fails twice, STOP and report the exact command and error. Do not improvise a workaround.
- On success: set the step to `[x]`, leave changes uncommitted (do not commit to git unless explicitly requested), then stop and wait for the next instruction.

# Plan: <title>

- **Written against:** <git commit hash or "no git"> on <date>
- **Plan file:** plan/<NN>-<name>.md

## Goal
One or two sentences on what exists or works when this is done.

## Acceptance criteria
- Observable, testable statements. The plan is complete when all are true.

## Context
- Stack and versions, relevant files, conventions found (with paths)
- Existing pattern to follow: `<path>` (and why)
- Assumptions (anything not verified)

## Out of scope
What will NOT be done.

## Decisions
Non-obvious choices, with the alternative rejected and why (one line each).

## Steps

### Step 0: Baseline check
- [ ] Not started
- **Do:** run `<test command>`, `<lint command>`, `<type-check command>`.
- **Done when:** results are recorded here. If anything is already failing, STOP and report so later failures aren't blamed on this work.

### Step N: <action in a few words>
- [ ] Not started
- **Files:** exact paths, marked `(NEW)` or `(EDIT)`
- **Do:** precise instructions (function names, signatures, inputs/outputs, data shapes, edge cases)
- **Depends on:** step numbers, or "none"
- **Done when:** a concrete command plus expected result
- **Rollback:** only if the step is hard to undo

## Open questions
Anything needing a human decision, and which step it blocks.

## Risks and tricky parts
Concurrency, security, migrations, breaking changes, performance. For each: how to handle it. Flag steps that need review by a stronger model.

## Final verification
- Commands to run (tests, lint, type-check, build)
- Manual checks, tied back to the acceptance criteria

## Discovered issues
(Executor appends here. Leave empty.)
````