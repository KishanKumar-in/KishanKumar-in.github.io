# Kishan Kumar — Portfolio

Live at `https://kishankumar-in.github.io/`

Zero-build static portfolio site (HTML5, CSS3, ES modules, bespoke WebGL2 iridescent prism shader, Canvas2D contour fields) showcasing **8 verified public shipped products**:

1. **KagazFlow** — `https://kagazflow.vercel.app` (AI WhatsApp document checks for India, 2.57 s Gemini Vision JSON, 25/25 security tests)
2. **RailSetu Live** — `https://railsetu-live.vercel.app` (SyntaxHacks 2026 waitlisted Indian Railways ticket advisor, demo data only)
3. **SignBridge Live** — `https://signbridge-live-xi.vercel.app` (Cosmo Hacks accessible EN/HI classroom captions & cited Q&A, illustrative gestures)
4. **Papertrail** — `https://papertrail-three.vercel.app` (443 browser-local work tools across 11 categories)
5. **Trainify** — `https://trainify-umber.vercel.app` (Seat-aware Indian Railways scenic shot planner & offline spotter)
6. **FeeZap** — `https://feezap.130-210-42-252.sslip.io/` (Monthly fee collection, reminders & UPI receipts — PWA + Android APK)
7. **RideIt** — `https://ride-it-mauve.vercel.app` (University-gated student network for `@cuchd.in` & `@cumail.in`)
8. **Coffee for Kishan (YouPI-PG)** — `https://kishankumar-in.github.io/support/` (Zero-secret static UPI support page backed by HMAC-SHA256 webhooks)

## Architecture

- `index.html` — 11-band Swiss-monochrome × optical instrument layout, JSON-LD `@graph`, CSP meta policy, Open Graph & Twitter Cards
- `styles.css` — 3-layer tokens, alternating alabaster/obsidian bands, curved arch bridges, 15-stop directional shadows, responsive `320px–1920px`, reduced-motion & forced-colors support
- `data.js` — Single verified source of truth + DOM-safe `el()` / `svgEl()` / `sanitizeUrl()` helpers
- `shader.js` — Zero-dependency WebGL2/GLSL raymarched prism orb (with Canvas2D fallback & context-loss recovery) + ambient contour canvases
- `labs.js` — 8 interactive product mini-labs (zero `innerHTML`)
- `app.js` — Scroll choreography, difference crosshair reticle, roving-tabindex ARIA labs matrix, 3D-flip telemetry cards, filterable ledger with URL sync, Case Notes drawer (`#case=`), and instant `⌘K` command palette
- `robots.txt`, `sitemap.xml`, `llms.txt` — Search and AI crawler readiness (GEO)

## Local Preview

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## Deploy

Push to `main` on `KishanKumar-in/KishanKumar-in.github.io`. `.github/workflows/pages.yml` deploys automatically to GitHub Pages.
