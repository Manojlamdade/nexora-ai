# PWA Guide — NEXORA AI

- **Manifest**: `/manifest.json` (`display: standalone`, theme color `#0f172a`, SVG icons 192 & 512).
- **Android Chrome Install**: Open the deployed HTTPS URL in Chrome -> Menu -> **Install app** / **Add to Home screen**.
- **Service Worker (`public/sw.js`)**:
  - ONLY caches `/offline.html`, `/manifest.json`, and `/icons/*`.
  - NEVER caches `/api/*`, decrypted messages, or E2EE keys.
  - Clearly displays offline notice when network is unavailable.
