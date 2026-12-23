---
name: feature-plan
description: Create specs/NNN-slug/plan.md from an approved spec, wait for approval, then split it into specs/NNN-slug/tasks.md.
disable-model-invocation: true
---

Create the technical plan and task breakdown for `specs/$1/` without writing any application code.

Read `docs/constitution.md`, `AGENTS.md`, `MEMORY.md`, and `specs/$1/spec.md`, and load the `sdd` skill.

## Preconditions

- If `specs/$1/spec.md` is not `Status: approved` or still has `[NEEDS CLARIFICATION]` items, **stop** and tell the user before writing `plan.md`.

## Steps

1. **Create `specs/$1/plan.md`**: write the technical plan in English following the `sdd` format:
   - Exact files to create/modify and their layer responsibility (`Views → Components / Stores / API`).
   - TypeScript contracts (`src/api/types.ts` with `snake_case` wire format), Pinia store state/actions, component props/emits, and error handling.
   - Algorithms/state flows for non-trivial UI, Canvas, persistence, or API logic.
   - Technical decisions with rejected alternatives and rationale.
   - Verification strategy covering `pnpm type-check`, `pnpm lint`, `pnpm build`, unit/component tests (when Vitest is configured), plus `chrome-devtools` MCP E2E verification (`:5173`, console, network, `375px` viewport).
   - Traceability mapping every part to the `FR-x` requirements it covers.
2. **Plan gate**: show `specs/$1/plan.md` to the user and **wait for explicit approval** (adjusting if requested) before creating `tasks.md`.
3. **Create `specs/$1/tasks.md`**: once `plan.md` is approved, break it into dependency-ordered tasks in English following the `sdd` format:
   - Max 20–30 minutes per task, each with covered `FR-x` IDs and a verifiable `Done when:` check.
   - **At most 10 tasks**; if more are needed, stop and propose splitting the spec.
4. **Gate**: update `MEMORY.md`, present `specs/$1/tasks.md`, and **STOP**. Tell the user they can run `/feature-implement $1 T1` next.
