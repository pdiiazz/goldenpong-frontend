<p align="center">
  <img src="./public/golden-pong-logo.png" alt="Golden Pong Logo" width="460" />
</p>

<h3 align="center">Retro pixel-art 2-player table tennis web app</h3>

<p align="center">
  Frontend client for <strong>Golden Pong</strong> — play local 1v1 matches on a single keyboard, manage player profiles, and track leaderboards.<br />
  Looking for the REST API? Check out <a href="https://github.com/pdiiazz/goldenpong-backend"><strong>goldenpong-backend</strong></a>.
</p>

---

## Features

- **Local 1v1 Arcade Gameplay** — HTML5 Canvas pixel-art table tennis with rally acceleration, bounce physics, and retro sound effects.
- **Official Match Rules** — First to **11 points** (win by 2), alternating serves, pause/resume support, and automatic session recovery on page reload.
- **Player Accounts** — Register new players or verify existing ones with a password before starting a match.
- **Leaderboards & CSV Export** — View top rankings by **total points** or **games won**, backed by CSV endpoints from the API.

## Controls

| Player / Action | Keys |
| :--- | :--- |
| **Player 1** (Left paddle) | `W` (Up) / `S` (Down) |
| **Player 2** (Right paddle) | `↑` (Up) / `↓` (Down) |
| **Pause / Resume** | `Space` or `Esc` |

## Tech Stack

- **Framework:** [Vue 3](https://vuejs.org/) (Composition API + `<script setup>`) & [TypeScript](https://www.typescriptlang.org/)
- **Build Tool:** [Vite](https://vite.dev/)
- **State & Routing:** [Pinia](https://pinia.vuejs.org/) & [Vue Router](https://router.vuejs.org/)
- **HTTP Client:** [Axios](https://axios-http.com/)
- **Linting & Formatting:** [Oxlint](https://oxc.rs/), [ESLint](https://eslint.org/), and [Prettier](https://prettier.io/)

## Prerequisites

- **Node.js** `^22.18.0` or `>=24.12.0`
- **[pnpm](https://pnpm.io/)** (`npm install -g pnpm` or `corepack enable`)
- **[Golden Pong Backend](https://github.com/pdiiazz/goldenpong-backend)** running locally (defaults to `http://localhost:8080`)

## Getting Started

1. **Clone the repository:**

   ```bash
   git clone https://github.com/pdiiazz/goldenpong-frontend.git
   cd goldenpong-frontend
   ```

2. **Install dependencies:**

   ```bash
   pnpm i
   ```

3. **(Optional) Configure environment variables:**

   By default, the app connects to `http://localhost:8080/api`. To point to another backend URL, create a `.env` file in the project root:

   ```env
   VITE_API_URL=http://localhost:8080/api
   ```

4. **Start the development server:**

   ```bash
   pnpm dev
   ```

   Open [http://localhost:5173](http://localhost:5173) in your browser.

## Available Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Vite dev server with hot-reload (`http://localhost:5173`) |
| `pnpm build` | Type-check and build the app for production into `dist/` |
| `pnpm preview` | Locally preview the production build |
| `pnpm type-check` | Run `vue-tsc` TypeScript validation |
| `pnpm lint` | Run Oxlint and ESLint with auto-fix |
| `pnpm format` | Format `src/` files with Prettier |

## Project Structure

```text
src/
├── api/          # Axios instance & API modules (players, matches, rankings)
├── assets/       # Global styles, retro fonts & SVG backgrounds
├── components/   # UI & Canvas game components grouped by view
├── router/       # Vue Router routes (/, /jugar, /partida, /rankings)
├── stores/       # Pinia stores (active match session & persistence)
├── utils/        # Web Audio API sound effects & helpers
└── views/        # Main pages (HomeView, PlayView, MatchView, RankingsView)
```
