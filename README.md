# QuestLog — Local-First Gaming Backlog Tracker

A local-first web application to search and add games using free metadata APIs, track your play status (`Backlog`, `Playing`, `Completed`), and explore your collection on an interactive visual timeline by **Release Date** or **Completion Date**.

## Features

- **Local-First Persistence**: All library entries, dates, ratings, and notes are stored locally in your browser's IndexedDB (`Dexie`). Export or import full `.json` backups anytime.
- **Zero-Setup Game Search**: Powered out-of-the-box by the **Steam Storefront API** (no API key or account needed), proxied locally via Vite to avoid CORS restrictions.
- **Optional Cross-Platform Metadata**: Switch to the **RAWG Video Games Database API** in Settings by pasting a free key from [rawg.io/apidocs](https://rawg.io/apidocs) to search 500,000+ titles across Nintendo, PlayStation, Xbox, PC, and retro platforms.
- **Offline Manual Entry**: Add or edit any game manually even without an internet connection.
- **Interactive Visual Timeline**:
  - Toggle between **By Release Date** and **By Completion Date**.
  - Zoom across **Year**, **Quarter**, and **Month** granularities with click-drag panning and a year-jump activity scrubber.
  - Automatic collision-free lane packing so games with nearby dates never overlap.
  - Undated tray with 1-click **Complete Today** or date assignment.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Scripts

- `npm run dev` — Start local dev server with API proxy on port `5173`
- `npm run build` — Type-check with TypeScript and build production bundle
- `npm run preview` — Preview production build with API proxy on port `4173`
- `npm test` — Run Vitest unit tests
