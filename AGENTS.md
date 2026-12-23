# AGENTS.md - goldenpong-app

Vue 3 + TypeScript web client for the Golden Pong 1v1 retro pixel-art arcade table tennis app. Supports local 2-player matches on a single keyboard, player account management, session recovery, and CSV-backed leaderboards. Companion backend: `goldenpong-api` (Spring Boot on `:8080`).

## Stack and Architecture

- **Runtime & tooling**: Node `^22.18.0 || >=24.12.0`, `pnpm`, Vite `8`, Vue `3.5` (Composition API + `<script setup>`), TypeScript `~6.0` (`vue-tsc`).
- **Active libraries**: Pinia `4` (state management), Vue Router `5` (client routing), Axios `1` (HTTP client), `@fontsource/press-start-2p`, `@fontsource/vt323`, `@south-paw/typeface-minecraft`.
- **Linting & formatting**: Oxlint (`.oxlintrc.json`), ESLint (`eslint.config.ts`), Prettier (`.prettierrc.json`).
- **Testing**: No automated unit/component test runner installed yet (Vitest + `@vue/test-utils` is planned; see `MEMORY.md`).
- **Layout** (`src/`):
  - `views/` — Route-level pages (`HomeView`, `PlayView`, `MatchView`, `RankingsView`).
  - `components/` — View-scoped components grouped by view (`HomeView/`, `PlayView/`, `MatchView/`, `RankingsView/`) and shared primitives (`ui/`).
  - `api/` — Axios instance (`http.ts`), domain API modules (`playersApi.ts`, `matchesApi.ts`, `rankingsApi.ts`), shared contracts (`types.ts`), barrel export (`index.ts`).
  - `stores/` — Pinia Composition-API stores (`matchSession.ts` with `localStorage` persistence).
  - `router/` — Vue Router config (`/`, `/play`, `/match`, `/rankings`).
  - `utils/` — Web Audio API retro sound effects & mute preference (`matchAudio.ts`).
  - `assets/` — Global styles (`base.css`, `main.css`) and SVG backgrounds.
  - `vite.config.ts` — Maps `@/` alias to `src/`.

## Commands

- `pnpm dev` — Start Vite dev server on `:5173` (connects to `VITE_API_URL`, default `http://localhost:8080/api`).
- `pnpm type-check` — Run `vue-tsc --build` TypeScript validation.
- `pnpm lint` — Run Oxlint and ESLint with `--fix` (`lint:oxlint` then `lint:eslint`).
- `pnpm format` — Format `src/` with Prettier.
- `pnpm build` — Run `type-check` and Vite production build into `dist/`.
- `pnpm preview` — Locally preview the production build.

## Conventions

- **Language**: Write all code, identifiers, UI copy, routes, comments, specs, plans, and tasks in **English**.
- **Layering**: `Views → Components / Stores / API`. Keep HTTP calls and CSV parsing inside `src/api/`; keep shared/persisted state inside `src/stores/`; keep view-specific components under `src/components/<ViewName>/` and reusable UI primitives under `src/components/ui/`.
- **Vue & TypeScript**: Always use `<script setup lang="ts">` and Composition API; use the `@/` path alias for `src/` imports; keep strict typing without `any`.
- **Formatting**: Follow `.prettierrc.json` (`semi: false`, `singleQuote: true`, `printWidth: 100`).
- **Naming & wire format**: TypeScript/Vue code uses `camelCase` (`PascalCase` for component filenames and types), while backend API DTOs in `src/api/types.ts` use `snake_case` (`player1_id`, `games_won`, `games_lost`, `total_points`).

## Domain rules / known traps

- **Project constitution & specs**: Read `docs/constitution.md` and the active spec (`specs/NNN-*/`) before touching code.
- **API wire format (`src/api/types.ts`)**: Backend `goldenpong-api` expects and returns `snake_case` JSON fields (`player1_id`, `player2_id`, `games_won`, `games_lost`, `total_points`). Never rename these fields without coordinating with the backend.
- **CSV standings (`src/api/rankingsApi.ts`)**: `GET /api/standings/points` and `GET /api/standings/wins` return RFC 4180 CSV text (UTF-8, `\r\n`), parsed client-side by `parseCsv()`. Keep column indices and error handling aligned with backend `StandingsService`.
- **Match scoring parity (`src/stores/matchSession.ts`)**: `WINNING_POINTS = 7`, `MIN_WIN_MARGIN = 2`. Winner needs `>= 7` and margin `>= 2`; above `7` (deuce at `6-6`), margin must be **exactly** `2`. Serve alternates every 2 points, and every 1 point in deuce. `date` is formatted as local `yyyy-MM-dd` (`formatLocalDate()`).
- **Session recovery (`localStorage`)**: Active matches are stored under `goldenpong:active-match`. The in-memory `startedFromLobby` flag distinguishes navigating from `/play` vs. reloading `/match`. Corrupted or invalid stored payloads are discarded safely.
- **Match save flow (`src/views/MatchView.vue`)**: Finished matches are posted to `POST /api/matches` with a minimum save-feedback display window (`MIN_SAVE_FEEDBACK_MS = 1000`) and retry support on failure; timers must be cleaned up on unmount.
- **Passwords**: Never persist or log player passwords in `localStorage` or console output; password verification goes through `POST /api/players/{id}/verify`, and `password` is optional on `PUT /api/players/{id}`.
- **Web Audio & fonts**: Retro fonts are imported in `src/main.ts`; audio mute preference is stored via `src/utils/matchAudio.ts` and must degrade gracefully if Web Audio or storage is unavailable.

## How to work

- Follow the `sdd` skill for all new features and spec changes (`specs/NNN-*/{spec,plan,tasks}.md` in English) using the 3-step workflow: `/feature-start` (grilling + spec + QA → approved), `/feature-plan` (`plan.md` → `tasks.md`), and `/feature-implement` (one task at a time, with `pnpm type-check` / `pnpm lint` / `pnpm build` and final `chrome-devtools` MCP validation on the last task).
- Use `.agents/agents/` (`coordinator.md` primary orchestrator, `planner.md` spec/plan subagent, `implementer.md` implementation + self-review subagent) only for large, multi-phase features; for small or isolated tasks, invoke the skills directly (`grilling`, `code-review`, `/feature-*`, and `tdd` once Vitest is configured).
- Use the `grilling` skill during spec clarification to stress-test requirements and edge cases before planning.
- Once Vitest is configured, follow the `tdd` skill (red-green-refactor) for stores, utilities, API parsers, and components.
- After finishing a feature, run final end-to-end verification with the `chrome-devtools` MCP server (`.agents/plugins/chrome-devtools/`) against the running app (`:5173` frontend and `:8080` API when applicable).
- When reviewing a branch or finished work, use the `code-review` skill.

## Memory

- At the start of a session, read `MEMORY.md` to check the current project state, past decisions, and open next steps.
- When finishing a task, update `MEMORY.md` with the current state, key decisions (and why), and errors to avoid.
- Keep `MEMORY.md` concise (~50 lines max): summarize or prune outdated entries.
- When a memory entry becomes a permanent convention or rule, propose moving it to `AGENTS.md` instead of keeping it in `MEMORY.md`.
- Never store sensitive data (passwords, tokens, API keys, or personal data) in `MEMORY.md`.

## Limits

- **Always**: Keep edits scoped to the task; run `pnpm type-check`, `pnpm lint`, and `pnpm build` (and `pnpm test` once configured) before finishing; run commands via `pnpm`.
- **Ask before**: Adding dependencies to `package.json`, creating new files/folders outside the agreed design, reformatting unrelated code, or changing API contracts / `snake_case` payload fields.
- **Never**: Commit `.env` files, secrets, `dist/`, or unrelated working-tree changes.

## Verification

- Run `pnpm type-check && pnpm lint && pnpm build` and verify all three succeed cleanly before finishing.
- For completed features, run final verification using the `chrome-devtools` MCP server against `:5173` (and `:8080` API when applicable): check live flows, network requests/responses, console errors, and `375px` mobile viewport.
- Check `git status` to ensure only intended files were modified.
