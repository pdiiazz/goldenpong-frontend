<p align="center">
  <img src="./public/golden-pong-logo.png" alt="Golden Pong Logo" width="420" />
</p>

<h3 align="center">Golden Pong App</h3>

<p align="center">
  Vue 3 + TypeScript web client for the <strong>Golden Pong</strong> 1v1 arcade table tennis app.<br />
  REST API: <a href="https://github.com/pdiiazz/goldenpong-backend"><strong>goldenpong-backend</strong></a>
</p>

---

## Features

- **Local 1v1 Gameplay** — First to **7 points** (win by 2), HTML5 Canvas physics, and retro sound effects.
- **Player Accounts** — Register, edit, delete, and verify players before starting a match.
- **Leaderboards** — Top rankings by points or wins with CSV export.

## Quick Start

Requires Node.js (`^22.18.0 || >=24.12.0`), `pnpm`, and the backend running on `http://localhost:8080` (configurable via `VITE_API_URL`).

```bash
# Install dependencies
pnpm install

# Start the dev server on http://localhost:5173
pnpm dev

# Type-check and build for production
pnpm build
```

## Controls

- **Player 1:** `W` / `S`
- **Player 2:** `↑` / `↓`
- **Pause / Resume:** `Space` or `Esc`
