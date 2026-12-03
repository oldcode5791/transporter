# Transporter — Implementation Plan

## Overview

Privacy-focused web app for pasting URLs and extracting clean, distraction-free article content (no ads, trackers, pop-ups).

**Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + oxlint
**Backend:** Express (server-side URL fetching + content extraction)
**Version:** 0.1.0

---

## Architecture

Two-process setup:
1. **Frontend** — Vite + React 19 + TypeScript + Tailwind CSS v4
2. **Backend** — Express server on separate port, handles URL fetching and content extraction

---

## Project Structure

- [ ] `transporter/.gitignore`
- [ ] `transporter/.oxlintrc.json`
- [ ] `transporter/package.json`
- [ ] `transporter/tsconfig.json`
- [ ] `transporter/tsconfig.app.json`
- [ ] `transporter/tsconfig.node.json`
- [ ] `transporter/vite.config.ts`
- [ ] `transporter/index.html`
- [ ] `transporter/public/favicon.svg` — 64×64 slate + cyan SVG
- [ ] `transporter/src/main.tsx`
- [ ] `transporter/src/index.css` — `@import "tailwindcss";` + focus rules
- [ ] `transporter/src/App.tsx` — Thin shell: layout, routing, theme
- [ ] `transporter/src/components/UrlInput.tsx` — URL bar with paste-and-go, loading, error
- [ ] `transporter/src/components/ReaderView.tsx` — Extracted article display
- [ ] `transporter/src/components/ReaderControls.tsx` — Font size, line width, theme toggle
- [ ] `transporter/src/components/RawViewToggle.tsx` — Clean View / Raw Reader Mode toggle
- [ ] `transporter/src/components/InfoTooltip.tsx` — Shared "?" tooltip
- [ ] `transporter/src/hooks/useReaderSettings.ts` — Font size, line width, theme persistence
- [ ] `transporter/src/utils/constants.ts` — Brand URLs, storage keys, limits
- [ ] `transporter/server/index.ts` — Express server + Vite proxy
- [ ] `transporter/server/extract.ts` — URL fetch + Readability + DOMPurify
- [ ] `transporter/server/headers.ts` — Realistic browser header generation

---

## Dependencies

### Runtime
- [ ] `react` ^19.3.1
- [ ] `react-dom` ^19.3.1
- [ ] `express` ^4.21.0
- [ ] `linkedom` ^0.18.x
- [ ] `@mozilla/readability` ^0.5.x
- [ ] `dompurify` ^3.2.x
- [ ] `ua-parser-js` ^2.0.x

### Dev
- [ ] `@vitejs/plugin-react` ^6.1.2
- [ ] `@tailwindcss/vite` ^4.3.5
- [ ] `@types/react` ^19.3.0
- [ ] `@types/react-dom` ^19.3.0
- [ ] `@types/express` ^4.17.x
- [ ] `@types/ua-parser-js` ^0.7.x
- [ ] `typescript` ~7.0.2
- [ ] `vite` ^8.3.6
- [ ] `oxlint` ^1.90.0

---

## API Design

- [ ] `POST /api/extract`
  - Body: `{ url: string }`
  - Response: `{ success: true, title, content, author?, published?, wordCount, readingTimeMinutes }` or `{ success: false, error: string }`

Backend steps:
- [ ] Validate URL (reject `javascript:`, malformed, etc.)
- [ ] Fetch with realistic browser headers (Chrome on Windows, rotated)
- [ ] Parse HTML with Linkedom
- [ ] Extract article with Mozilla Readability
- [ ] Sanitize with DOMPurify
- [ ] Return clean HTML + metadata

---

## Frontend Components

- [ ] `App.tsx` — Layout shell, theme provider, version display in footer
- [ ] `UrlInput` — URL bar with paste-and-go, loading spinner, error state, accessible label
- [ ] `ReaderView` — Displays extracted article content with safe HTML rendering
- [ ] `ReaderControls` — Font size slider, line width slider, light/sepia/dark theme buttons
- [ ] `RawViewToggle` — Toggle between extracted content and raw cleaned HTML
- [ ] `InfoTooltip` — Shared "?" tooltip per STANDARDS.md §3

---

## Reader Settings (localStorage)

Key: `transporter_reader_settings_v1`

```ts
interface ReaderSettings {
  fontSize: number;      // px, default 18
  lineHeight: number;    // rem, default 2
  theme: 'light' | 'sepia' | 'dark';
  rawMode: boolean;
}
```

- [ ] `useReaderSettings.ts` — read, write, persist settings to localStorage

---

## Design Theme

- Canvas: `bg-slate-950`
- Cards: `bg-slate-900`
- Borders: `border-slate-800`
- Accent: `cyan-500` / `cyan-400`
- Success: `emerald-500`
- Warning: `amber-500`
- Error: `rose-500`
- Body text: `slate-400` minimum (per STANDARDS.md §4 contrast rules)

---

## Standards Compliance

- [ ] Follows `STANDARDS.md` (design, accessibility, privacy, persistence naming, versioning, lint)
- [ ] WCAG 2.2 AA — labels, aria-describedby, aria-pressed on toggles, focus-visible, contrast
- [ ] Zero tracking — no analytics, pixels, or third-party scripts
- [ ] Mobile-first — tested at 320px, 375px, 390px
- [ ] Version `0.1.0` displayed in footer via `__APP_VERSION__`
- [ ] Release gate — `npm run lint && npm run build` passes

---

## Implementation Order

1. **Scaffold** — Project files, tsconfig, vite config, .gitignore, .oxlintrc, favicon, index.html
2. **Backend** — Express server, URL fetch with browser headers, Linkedom + Readability extraction, DOMPurify sanitization, POST /api/extract
3. **Frontend shell** — App.tsx, index.css, main.tsx, theme setup, layout
4. **UrlInput component** — URL bar with paste-and-go, loading state, error feedback, accessibility
5. **ReaderView + ReaderControls** — Article display, font size, line width, theme toggle, reading time
6. **RawViewToggle** — Clean View / Raw Reader Mode toggle
7. **Polish** — Tooltips, mobile responsiveness, version footer, release gate verification
