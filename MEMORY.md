# MEMORY.md - State Diary

Cross-session project memory. Keep under ~50 lines: summarize or prune anything no longer relevant.

## Current state

- **v1 working on `main`**: Vue 3 + TypeScript + Vite frontend with Home (`/`), Play (`/play` — player selection, create/edit/delete, password verification, countdown), Match (`/match` — HTML5 Canvas physics, Web Audio, `localStorage` session recovery, transactional save), and Rankings (`/rankings` — top-3 podium, top-20 table, CSV export).
- **Backend integration**: Connects to `goldenpong-api` via `VITE_API_URL` (default `http://localhost:8080/api`).
- **Recent changes**: UI/routes/comments/docs translated to English (`1796d23`), edit/delete dialog for selected players (`2c1c447`), Minecraft-style match saved notification (`cc676a9`), and AI agent + SDD infrastructure ported from backend.

## Decisions (and why)

- **Vue 3 `<script setup lang="ts">` + Pinia + Axios**: Lightweight, strictly typed SPA stack with clean separation between `views/`, `components/`, `stores/`, and `api/`.
- **Client-side RFC 4180 CSV parser (`src/api/rankingsApi.ts`)**: Consumes `/api/standings/{points,wins}` CSV endpoints directly without adding a CSV dependency.
- **`localStorage` session recovery (`goldenpong:active-match`)**: Preserves in-progress matches across reloads while using an in-memory `startedFromLobby` flag to distinguish fresh lobby starts.
- **7-point games (win by 2) & local `yyyy-MM-dd` dates**: Matches `goldenpong-api` `MatchService` validation rules.
- **Spec-Driven Development (SDD) in English**: `docs/constitution.md` + `sdd` skill + 3 commands (`/feature-start`, `/feature-plan`, `/feature-implement`) + `.agents/agents/` (`coordinator`, `planner`, `implementer`) + `chrome-devtools` MCP plugin ported from `goldenpong-api`.
- **Defer Vitest setup**: Kept initial SDD rollout focused on agent infrastructure without modifying `package.json`; verification uses `pnpm type-check`, `pnpm lint`, `pnpm build`, and `chrome-devtools` MCP until Vitest is added.

## Lessons and errors to avoid

- **Wire format parity**: `src/api/types.ts` must keep `snake_case` fields (`player1_id`, `games_won`, `games_lost`, `total_points`) aligned with `goldenpong-api`.
- **Lint auto-fix**: `pnpm lint` runs Oxlint and ESLint with `--fix`, so always check `git diff` after running it.

## Next steps

- Install and configure Vitest + `@vue/test-utils` (`pnpm test`) to enable automated unit/component TDD for `matchSession`, `parseCsv`, API modules, and views.
- Keep frontend auth/error handling aligned as `goldenpong-api` migrates to MariaDB and Spring Security.
