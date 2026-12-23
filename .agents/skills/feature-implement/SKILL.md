---
name: feature-implement
description: Implement ONE task (Tn) from specs/NNN-slug/tasks.md, verify with type-check/lint/build (and TDD when Vitest is configured), and run final validation + Chrome DevTools verification when the last task finishes.
disable-model-invocation: true
---

Implement **only** task `$2` from `specs/$1/tasks.md` (or the next unchecked task if `$2` is omitted), following `specs/$1/plan.md`, `docs/constitution.md`, `AGENTS.md`, and the `sdd` skill (plus `tdd` when a test runner is configured).

## Task Execution (One Task at a Time)

1. **Prepare / Red**: if Vitest is configured in `package.json`, write failing unit/component test(s) for the task and run `pnpm test` to confirm they fail for the right reason. Otherwise, confirm the exact `Done when:` verification criteria from `specs/$1/tasks.md` before editing code.
2. **Implement / Green**: write minimal English `<script setup lang="ts">` / TypeScript code strictly within `Views → Components / Stores / API` matching `specs/$1/plan.md`.
3. **Verify**: run `pnpm type-check && pnpm lint && pnpm build` (and `pnpm test` when configured) and show the result. Check `git status` to ensure no unintended files were modified.
4. **Record**: check off the task (`- [x]`) in `specs/$1/tasks.md`, state which `FR-x` requirements it covers, and update `MEMORY.md`.

## Stop vs Final Validation

- **If unchecked tasks remain in `specs/$1/tasks.md`**: **STOP** immediately. Do not start the next task until the user invokes `/feature-implement` again.
- **If all tasks in `specs/$1/tasks.md` are now `[x]`**: run **Final Validation** before closing:
  1. Walk `specs/$1/spec.md` requirement by requirement (`FR-x`) and map each one to its passing check/test.
  2. Run live E2E verification against the running app (`:5173` frontend and `:8080` API when applicable) using the `chrome-devtools` MCP server (check live flows, network requests/responses, console errors, and mobile viewport `375px`).
  3. Check `git status` and every item in `Completion Criteria`.
  4. Report any uncovered or failing `FR-x` clearly without silently hacking around it, and give a clear pass/fail verdict. Once the user confirms, mark `specs/$1/spec.md` as `Status: implemented` and update `MEMORY.md`.
