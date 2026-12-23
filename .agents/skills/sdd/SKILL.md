---
name: sdd
description: Use whenever working with Spec-Driven Development in this project (docs/constitution.md or anything under specs/) — drafting, reviewing, or changing specs, plans, and tasks, or implementing and validating spec requirements.
---

# Spec-Driven Development (SDD)

Single source of truth for SDD in `goldenpong-app`. All specs, plans, tasks, code, UI copy, comments, and tests are written in **English**.

## Lifecycle

`Constitution → Spec → Clarification (QA) → Plan → Tasks → Implementation → Validation → Change (loop to Spec)`

- **Gate every phase**: wait for explicit user approval before moving to the next phase.
- **Spec is authoritative**: implement only what is in `spec.md`. If a decision is missing, stop and ask.
- **Spec-first changes**: any requirement change updates `spec.md` first, then `plan.md` and `tasks.md`, and code last.
- **Folder layout**: each feature lives in `specs/NNN-<slug>/` with `spec.md`, `plan.md`, and `tasks.md`.
- **Session memory**: update `MEMORY.md` at the end of each completed phase.

## Spec Template (`specs/NNN-<slug>/spec.md`)

Describe **WHAT** and **WHY** only. Keep stack details, architecture, and file names out of `spec.md`.

```markdown
# Spec NNN — <Feature Name>
Status: draft | approved | implemented

## Context & Goal
<What problem this solves and why it matters. One paragraph.>

## Users / Actors
<Who uses this feature.>

## User Stories
- US-1: As a <role>, I want <action> so that <benefit>.

## Definitions
<Include only when domain terms could be interpreted in more than one way.>

## Functional Requirements (EARS)
- FR-1: WHEN <event>, THE SYSTEM SHALL <verifiable response>.
- FR-2: IF <unwanted condition>, THEN THE SYSTEM SHALL <verifiable response>.
- FR-3: WHILE <state>, THE SYSTEM SHALL <verifiable response>.
- FR-4: THE SYSTEM SHALL <ubiquitous behavior>.

## Non-Functional Requirements
<Only what applies: performance, accessibility, responsive layout, security, compatibility, wire format, etc.>

## Edge Cases
<Empty inputs, duplicates, network/API errors, reload recovery, boundaries, etc.>

## Out of Scope
<What is explicitly excluded from this iteration.>

## Completion Criteria
<E.g., every FR verified by checks/tests + live E2E verification of main flow.>

## Open Questions
- [NEEDS CLARIFICATION] <question>
```

Every `FR-x` must be objectively verifiable (measurable outcomes, exact UI states/behaviors, no vague words like "fast" or "clean").

## Plan Format (`specs/NNN-<slug>/plan.md`)

- **Files & layer responsibilities**: exact files to create/modify following `Views → Components / Stores / API` and `docs/constitution.md`.
- **Contracts & state**: TypeScript interfaces in `src/api/types.ts` (preserving `snake_case` wire format), Pinia store state/actions, component props/emits, and error handling.
- **Algorithms / UI flows**: concise pseudocode or state transitions for non-trivial logic (Canvas physics, CSV parsing, persistence, async save retries).
- **Technical decisions**: key choices with the rejected alternative and rationale.
- **Verification strategy**: `pnpm type-check`, `pnpm lint`, `pnpm build`, unit/component tests (when Vitest is configured), plus `chrome-devtools` MCP E2E checks (network, console, `375px` mobile viewport).
- **Traceability**: map every section to the `FR-x` requirements it satisfies.

## Tasks Format (`specs/NNN-<slug>/tasks.md`)

```markdown
- [ ] **T1. <Short task description>.** FR-1, FR-2
  - Done when: <verifiable check>.
```

- Order tasks by dependency; size each to max 20–30 minutes.
- Keep to **at most 10 tasks**; if more are needed, propose splitting the spec.

## Implementation, Validation & Changes

- **Workflow commands**: `/feature-start` (grilling + `spec.md` + QA → `approved`), `/feature-plan` (`plan.md` → approval → `tasks.md`), `/feature-implement` (one task at a time, plus final validation + `chrome-devtools` MCP when the last task finishes).
- **One task at a time**: if a test runner (Vitest) is configured, invoke the `tdd` skill (red-green-refactor); otherwise implement minimal code matching `plan.md`, run `pnpm type-check && pnpm lint && pnpm build`, check off `Tn` in `tasks.md`, and **STOP** while tasks remain.
- **Requirement changes**: when the user asks to change a requirement mid-feature or later, update `spec.md` first (EARS, edge cases, out of scope), list impacted sections in `plan.md` and `tasks.md`, show the diff, and wait for approval before touching code.
- **Status checks**: when asked for spec status, report the current phase, `spec.md` status, completed/pending tasks (`x of y`), and the exact next `/feature-*` command without editing any file.
