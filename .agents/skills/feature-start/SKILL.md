---
name: feature-start
description: Start a new feature — grill requirements, draft specs/NNN-slug/spec.md, run QA review, close gaps, and mark the spec approved.
disable-model-invocation: true
---

Start a new feature (`$ARGUMENTS`) and take it from idea to an approved `spec.md`. Do not write any application code.

Read `docs/constitution.md`, `AGENTS.md`, and `MEMORY.md`, and load the `sdd` and `grilling` skills.

## Steps

1. **Assign spec folder**: inspect `specs/` and pick the next sequential `NNN-<slug>` folder (starting at `001`).
2. **Interview with `grilling`**: follow the `grilling` skill relentlessly (work in rounds covering the current frontier of independent questions with recommended answers, following the `grilling` format; explore codebase facts yourself and only ask the user for decisions) until every ambiguity, edge case, error behavior, and scope boundary is settled.
3. **Draft `specs/NNN-<slug>/spec.md`**: write `spec.md` in English following the `sdd` template, with verifiable EARS requirements (`FR-x`) and `Status: draft`. Describe WHAT and WHY only (no stack, architecture, or file names).
4. **Run QA review**: immediately review `specs/NNN-<slug>/spec.md` as a strict QA engineer and present a numbered list of:
   - Remaining ambiguities (unverifiable requirements)
   - Contradictions between requirements, stories, or edge cases
   - Missing edge cases (empty/invalid inputs, duplicates, inactive records, boundaries)
   - Conflicts with `docs/constitution.md`
5. **Close gaps & approve**: resolve every QA finding with the user, update `specs/NNN-<slug>/spec.md` so no `[NEEDS CLARIFICATION]` items remain, and — once the user explicitly approves — set `Status: approved`.
6. **Gate**: update `MEMORY.md` and **STOP**. Tell the user they can run `/feature-plan NNN-<slug>` next.
