# Project Constitution (goldenpong-app)

Non-negotiable principles for spec-driven development:

1. **Strict frontend layering**: Follow `Views → Components / Stores / API`. Route views orchestrate page state; `src/api/` owns all Axios calls and CSV parsing; `src/stores/` owns shared/persisted state; components stay focused on presentation and emit typed events.
2. **Typed, safe API contracts**: Keep all request/response interfaces in `src/api/types.ts` aligned with `goldenpong-api`'s `snake_case` wire format (`player1_id`, `games_won`, `games_lost`, `total_points`); never log or persist plaintext passwords in `localStorage`.
3. **Domain parity with backend**: Keep match scoring (`WINNING_POINTS = 7`, `MIN_WIN_MARGIN = 2`, deuce win-by-2), local `yyyy-MM-dd` date formatting, and validation rules strictly aligned with `goldenpong-api`.
4. **Mandatory verification**: Every change must pass `pnpm type-check`, `pnpm lint`, and `pnpm build` cleanly (plus automated unit/component tests once Vitest is configured), and completed features must pass end-to-end verification via `chrome-devtools` MCP.
5. **Simple, maintainable Vue 3 code**: Use `<script setup lang="ts">`, Composition API, `@/` path alias, and Prettier formatting (`semi: false`, `singleQuote: true`, `printWidth: 100`); avoid over-engineering and never add `package.json` dependencies without approval.
6. **English everywhere**: Write all code, identifiers, UI copy, routes, comments, specs, plans, and tasks strictly in English.
