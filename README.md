# Bivreno — operated by Kishan Kumar

Live at `https://kishankumar-in.github.io/`

Zero-build static studio site (HTML5, CSS3, ES modules, real-time WebGL2 PBR 3D engine with automatic Canvas2D fallback & Adaptive Quality Governor) presenting **Bivreno's digital software services** and **8 verified public shipped products**:

1. **KagazFlow** — `https://kagazflow.vercel.app` (AI WhatsApp document checks for India, 2.57 s Gemini Vision JSON, 25/25 security tests)
2. **RailSetu Live** — `https://railsetu-live.vercel.app` (SyntaxHacks 2026 waitlisted Indian Railways ticket advisor, demo data only)
3. **SignBridge Live** — `https://signbridge-live-xi.vercel.app` (Cosmo Hacks accessible EN/HI classroom captions & cited Q&A, illustrative gestures)
4. **Papertrail** — `https://papertrail-three.vercel.app` (443 browser-local work tools across 11 categories)
5. **Trainify** — `https://trainify-umber.vercel.app` (Seat-aware Indian Railways scenic shot planner & offline spotter)
6. **FeeZap** — `https://feezap.130-210-42-252.sslip.io/` (Monthly fee collection, reminders & UPI receipts — PWA + Android APK)
7. **RideIt** — `https://ride-it-mauve.vercel.app` (University-gated student network for `@cuchd.in` & `@cumail.in`)
8. **Coffee for Kishan (YouPI-PG)** — `https://kishankumar-in.github.io/support/` (Zero-secret static UPI support page backed by HMAC-SHA256 webhooks)

## Services & Indicative Starting Estimates (INR)

1. **Custom Websites & Landing Pages** — From ₹15,000 (`50% kickoff / 50% handover`)
2. **Full-Stack Web Apps & MVPs** — From ₹45,000 (`40% kickoff / 30% staging / 30% launch`)
3. **AI & WhatsApp Automation** — From ₹25,000 (`50% kickoff / 50% verified demo`)
4. **Monthly Retainer & Care** — From ₹12,000 / mo (`Billed monthly in advance`)

All prices are indicative starting estimates; final scope and milestones are confirmed in writing before billing.

## Policy Pages

- `privacy.html` — Privacy Policy (`Bivreno — operated by Kishan Kumar`)
- `terms.html` — Terms & Conditions
- `refund.html` — Refund & Cancellation Policy
- `delivery.html` — Service Delivery Policy (100% digital software services)

## Architecture

- `index.html` — Soft-light editorial studio layout, `Organization` + `Person` + `WebSite` + `ItemList` JSON-LD `@graph`, strict CSP (`script-src 'self'`), Open Graph & Twitter Cards
- `styles.css` + `v5-styles.css` — 4 soft luminous light palettes (`pearl`, `sage`, `sky`, `blush`), satin porcelain `data-perf="lite"` fallback, responsive `320px–1920px`, reduced-motion & forced-colors support
- `theme-init.js` — Pre-paint soft light palette resolver
- `data.js` — Single verified source of truth (`PROFILE`, `SERVICES`, `PROJECTS`) + DOM-safe `el()` / `svgEl()` / `sanitizeUrl()` helpers
- `engine/` — Zero-dependency WebGL2 PBR 3D engine (procedural geometry, Cook-Torrance BRDF, Gerstner water, instanced monoliths, GPU bokeh particles, shadow mapping, HDR bloom & grading, Adaptive Quality Governor, sunlit Canvas2D fallback)
- `shader.js` — Decorative Canvas2D orbs (`force2D`), warp field & ambient contour canvases
- `labs.js` — 8 interactive product mini-labs (zero `innerHTML`)
- `features.js` + `v5-polish.js` — Engine controls, palette switcher, HUD strip, Case Notes drawer (`#case=`), Kishan OS terminal, camera presets, optical chapter rail, live IST greeting, local spark counter & downloadable Bento share card
- `app.js` — Main orchestrator with non-blocking deferred 3D boot & instant `⌘K` command palette
- `robots.txt`, `sitemap.xml`, `llms.txt` — Search and AI crawler readiness (GEO)

## Local Preview

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## Deploy

Push to `main` on `KishanKumar-in/KishanKumar-in.github.io`. `.github/workflows/pages.yml` deploys automatically to GitHub Pages.
