# Transporter (`transporter.the-lal.net`)

**Distraction-Free Article Reader** — part of the `the-lal.net` utility fleet.

## Highlights
- **Clean Article Extraction:** Fetches any public `http://` or `https://` article URL through a local Express extractor using Linkedom, Mozilla Readability, and DOMPurify to strip ads, trackers, and popups.
- **SSRF & Privacy Guardrails:** Blocks private, loopback, and link-local network addresses, enforces fetch timeouts and response size limits, and runs with zero analytics or third-party tracking scripts.
- **Reader Controls & Themes:**
  - Adjustable font size (`14px`–`28px`), unitless line spacing (`1.4`–`3.0`), and line width (`Narrow`, `Medium`, `Wide`).
  - Scoped **Dark**, **Sepia**, and **Light** reading surfaces inside the `the-lal.net` dark slate shell.
  - Clean View / Raw HTML switcher with one-click copy-to-clipboard.
  - Persistent reader settings stored locally in `localStorage`.

## Development & Build
```bash
npm run server   # Start Express extraction backend on http://localhost:3001
npm run dev      # Start Vite dev server (proxies /api to localhost:3001)
npm run lint     # Run oxlint across the repo
npm run build    # Type-check frontend + server and build production assets to ./dist
```
