/**
 * Single verified source of truth for Kishan Kumar's v2.0 portfolio.
 * ONLY verified public shipped products, repos, and factual metrics.
 */

export const PROFILE = Object.freeze({
  brand: "Bivreno",
  legalLine: "Bivreno — operated by Kishan Kumar",
  name: "Kishan Kumar",
  shortName: "Kishan",
  role: "Founder & Independent Product Engineer",
  location: "Bhagalpur, Bihar, India · IST (UTC+5:30)",
  address: "Jyoti Vihar Colony, Zeromile, Bhagalpur, Bihar 813210, India",
  phone: "+91 9472155733",
  phoneHref: "tel:+919472155733",
  email: "kishan.kumar.in@outlook.com",
  github: "https://github.com/KishanKumar-in",
  linkedin: "https://www.linkedin.com/in/kishan-kumar-in/",
  instagram: "https://www.instagram.com/idiosyncratic_kk/",
  buyMeACoffee: "https://buymeacoffee.com/2k74bnnww5d",
  upiSupport: "https://kishankumar-in.github.io/support/",
  siteUrl: "https://kishankumar-in.github.io/",
});

export const SAFE_PROTOCOLS = new Set(["https:", "http:", "mailto:", "tel:"]);

export function sanitizeUrl(raw) {
  if (!raw || typeof raw !== "string") return "#";
  if (raw.startsWith("#") || raw.startsWith("./") || raw.startsWith("/")) return raw;
  try {
    const parsed = new URL(raw);
    return SAFE_PROTOCOLS.has(parsed.protocol) ? parsed.href : "#";
  } catch {
    return "#";
  }
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = String(v);
    else if (k === "dataset") {
      for (const [dk, dv] of Object.entries(v)) node.dataset[dk] = String(dv);
    } else if (k === "style" && typeof v === "object") {
      for (const [sk, sv] of Object.entries(v)) node.style[sk] = String(sv);
    } else if (k === "href" || k === "src") {
      node.setAttribute(k, sanitizeUrl(String(v)));
    } else if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v === true) {
      node.setAttribute(k, "");
    } else {
      node.setAttribute(k, String(v));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    node.appendChild(typeof child === "string" || typeof child === "number" ? document.createTextNode(String(child)) : child);
  }
  return node;
}

export function svgEl(tag, attrs = {}, children = []) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    node.setAttribute(k, String(v));
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child) node.appendChild(child);
  }
  return node;
}

export const PROJECTS = Object.freeze([
  {
    id: "kagazflow",
    name: "KagazFlow",
    year: "2026",
    filterKey: "ai",
    category: "AI & Systems",
    tagline: "WhatsApp AI document checks & PII-safe filing for India",
    stack: "Next.js 16 · Gemini 3.5 Flash-Lite · Upstash Redis",
    status: "Live",
    url: "https://kagazflow.vercel.app",
    urlLabel: "kagazflow.vercel.app",
    repo: null,
    image: "./assets/kagazflow.png",
    imageW: 1024,
    imageH: 640,
    imageAlt: "KagazFlow live landing page demonstrating PAN and bank document verification on WhatsApp",
    badge: "2.57 s latency",
    labId: "kagazflow",
    summary:
      "Built for Indian loan DSAs, CAs, and visa firms to catch blurry PAN photos, missing bank statement months, and password-locked PDFs right over WhatsApp before a lender sees them.",
    problem:
      "Borrowers ignore login-heavy upload portals, while manual WhatsApp sorting delays loan sanctions and GST filings.",
    architecture: [
      "Strict in-memory intake (< 5 MB) inspects real magic bytes (JPEG/PNG/%PDF-) and blocks spoofed SVGs, HTML, ZIPs, and encrypted PDFs before invoking AI.",
      "Gemini 3.5 Flash-Lite runs with strict JSON responseSchema (2.57 s live latency), catching blur, cut corners, and missing pages in Hinglish and English.",
      "Regex PII redaction scrubs accidental PAN, Aadhaar, and long account numbers before responses return to the client.",
      "Upstash Redis in Mumbai (bom1) enforces SHA-256 deduplication, distributed rate limits, instant Telegram Bot alerts, and fail-closed HttpOnly /admin auth.",
    ],
    highlights: [
      "Browser Laplacian variance blur detector + ZIP folder export",
      "25 / 25 unit and negative security tests passing",
      "Strict CSP, HSTS, X-Frame-Options, and nosniff headers",
    ],
    limits: "Raw uploaded files stay strictly in memory; pre-order/validation workflow runs on Vercel bom1.",
  },
  {
    id: "railsetu",
    name: "RailSetu Live",
    year: "2026",
    filterKey: "transit",
    category: "Transit & Civic",
    tagline: "Waitlisted Indian Railways advisor, alternate boarding & split tickets",
    stack: "TypeScript · PWA · EN/HI · Offline",
    status: "Live · Demo Data",
    url: "https://railsetu-live.vercel.app",
    urlLabel: "railsetu-live.vercel.app",
    repo: "https://github.com/KishanKumar-in/railsetu-live",
    image: "./assets/railsetu-home.jpg",
    imageW: 1280,
    imageH: 800,
    imageAlt: "RailSetu Live home view showing Indian Railways waitlist advisor interface",
    screens: [
      { label: "Home", src: "./assets/railsetu-home.jpg", alt: "RailSetu Live home view" },
      { label: "Predictor", src: "./assets/railsetu-predictor.jpg", alt: "RailSetu Live waitlist confirmation predictor" },
      { label: "Split Ticket", src: "./assets/railsetu-split.jpg", alt: "RailSetu Live split-ticket planner with layover warning" },
    ],
    badge: "SyntaxHacks 2026",
    labId: "railsetu",
    summary:
      "Solo SyntaxHacks 2026 web app that helps waitlisted Indian train passengers spot smarter alternate boarding stations, split-ticket combos, better classes, and Tatkal timing — installable in English and Hindi.",
    problem:
      "Official portals show only a bare waitlist number (e.g. WL 46) with no clue about nearby boarding quotas, short-hop splits, or class-by-class confirmation odds.",
    architecture: [
      "Transparent confirmation heuristic paired with a waitlist movement chart and step-by-step chart-preparation simulator.",
      "Alternate boarding finder and split-ticket planner with explicit layover warnings (e.g. 40-minute short layover alert).",
      "Saved and shareable scenario comparison, demo PNR lookup, and Tatkal countdown with light/dark and Hindi/English themes.",
    ],
    highlights: [
      "Installable PWA with offline shell",
      "Side-by-side saved scenario comparison",
      "Full EN/HI bilingual UI with accessible keyboard flows",
    ],
    limits: "Built-in illustrative demo dataset only. Not connected to IRCTC or Indian Railways live availability.",
  },
  {
    id: "signbridge",
    name: "SignBridge Live",
    year: "2026",
    filterKey: "ai",
    category: "AI & Systems",
    tagline: "Accessible EN/HI classroom captions, gesture cues & cited Q&A",
    stack: "Next.js · TypeScript · PDF.js · Web Speech",
    status: "Live · Demo",
    url: "https://signbridge-live-xi.vercel.app",
    urlLabel: "signbridge-live-xi.vercel.app",
    repo: "https://github.com/KishanKumar-in/signbridge-live",
    image: "./assets/signbridge-teacher.jpg",
    imageW: 1280,
    imageH: 800,
    imageAlt: "SignBridge Live teacher console with shared classroom captions, gesture avatar, and cited student Q&A",
    screens: [
      { label: "Teacher", src: "./assets/signbridge-teacher.jpg", alt: "SignBridge Live teacher console with cited answers and hand queue" },
      { label: "Student", src: "./assets/signbridge-student.jpg", alt: "SignBridge Live synchronized student classroom view" },
    ],
    badge: "Cosmo Hacks",
    labId: "signbridge",
    summary:
      "Built for deaf and hard-of-hearing students so nobody misses spoken explanations while taking notes. Syncs teacher captions, Hindi/English cues, illustrative gesture animation, and note-cited Q&A across tabs.",
    problem:
      "Live classrooms move fast; transcripts alone lack quick student hand-raise queues, Hindi toggles, and answers grounded in lecture notes.",
    architecture: [
      "LiveClassroom scheduler coordinates demo lectures, pasted scripts, local media transcripts, or Web Speech (en-IN / hi-IN) into one shared caption log.",
      "546 dictionary gesture entries specify handshape, movement, and stage position on an independent SVG avatar clock.",
      "Student questions run local PDF/TXT note retrieval (PDF.js) and a 20-answer offline FAQ before optional Gemini fallback, syncing over BroadcastChannel and localStorage.",
    ],
    highlights: [
      "Dual Teacher + Student consoles with live hand-raise queue",
      "Offline service worker + adjustable caption size + transcript TXT export",
      "Honest disclosure built straight into the lecture UI",
    ],
    limits: "Illustrative gestures are not validated ISL translation and cannot replace a human interpreter. Cross-device rooms are roadmap work.",
  },
  {
    id: "papertrail",
    name: "Papertrail",
    year: "2026",
    filterKey: "utilities",
    category: "Utilities & Fintech",
    tagline: "443 browser-local work tools across 11 categories — zero uploads",
    stack: "Client-side JS · Local Storage · Zero Tracking",
    status: "Live",
    url: "https://papertrail-three.vercel.app",
    urlLabel: "papertrail-three.vercel.app",
    repo: null,
    image: null,
    badge: "443 local tools",
    labId: "papertrail",
    summary:
      "A free desk of 443 everyday work utilities — resume builder, bullet fixer, invoices, PDF editors, image converters, developer helpers, and privacy tools — executed strictly inside your browser.",
    problem:
      "Quick online PDF, image, and resume utilities force accounts, upload private files to unknown servers, or gate basic exports behind paywalls.",
    architecture: [
      "Every single tool runs client-side with zero file uploads, zero accounts, and zero third-party analytics scripts.",
      "Hash-routed single-page workspace combining a fast category sidebar with a searchable directory.",
      "Saved resumes, letters, and invoices stay exclusively inside local browser storage on the user's device.",
    ],
    highlights: [
      "443 working tools across 11 focused categories",
      "Transparent rule-based resume review (explicitly states it is rules, not a recruiter)",
      "Optional Buy Me a Coffee link that unlocks nothing by design",
    ],
    limits: "Local storage persists per browser profile; clear browser data to remove saved drafts.",
  },
  {
    id: "trainify",
    name: "Trainify",
    year: "2026",
    filterKey: "transit",
    category: "Transit & Civic",
    tagline: "Seat-aware Indian Railways scenic shot planner & offline spotter",
    stack: "Next.js 16 · Supabase PostGIS · MapLibre GL",
    status: "Live",
    url: "https://trainify-umber.vercel.app",
    urlLabel: "trainify-umber.vercel.app",
    repo: null,
    image: null,
    badge: "Offline GPS",
    labId: "trainify",
    summary:
      "Enter a 5-digit Indian Railways train number, class, and berth number to map viaducts, waterfalls, and coastlines to your exact coach window side, sun lighting angle, and tunnel dead zones.",
    problem:
      "Travellers miss India's best rail stretches because of wrong window sides, harsh backlight, night passages, or lost cellular signal inside ghats.",
    architecture: [
      "Projects landmarks onto directed route polylines adjusting for locomotive reversals across SL, 3A, 3E, 2A, 1A, CC, EC, 2S, and VS layouts.",
      "Dual-provider rail router (RailRadar static GeoJSON + RailCore live status) with quota guards in Supabase PostGIS.",
      "IndexedDB offline trip pack pairs device GPS with tunnel dead-reckoning and switches cleanly to an SVG OfflineTrackStrip when map tiles drop.",
    ],
    highlights: [
      "Solar azimuth and golden-hour scoring via suncalc + Open-Meteo",
      "5 cached scenic corridors (Kalka–Shimla, Mandovi, Shatabdi, Jan Shatabdi, Vskp–Krdl)",
      "Optional Gemini Flash-Lite shot-director tips with deterministic fallback",
    ],
    limits: "Scenic sample corridor shown in the interactive lab uses illustrative coordinates.",
  },
  {
    id: "feezap",
    name: "FeeZap",
    year: "2026",
    filterKey: "utilities",
    category: "Utilities & Fintech",
    tagline: "Monthly fee reminders & UPI receipts (PWA + Android APK)",
    stack: "Web App · PWA · Android APK · UPI",
    status: "Live",
    url: "https://feezap.130-210-42-252.sslip.io/",
    urlLabel: "feezap.130-210-42-252.sslip.io",
    repo: null,
    image: null,
    badge: "PWA + APK",
    labId: "feezap",
    summary:
      "Automated monthly fee collection, payment reminders, and UPI receipts for Indian gyms, coaching institutes, PGs/hostels, yoga/dance studios, and music academies.",
    problem:
      "Small local businesses still chase renewals in paper registers and scattered chat threads with messy receipts.",
    architecture: [
      "Separate Owner and Member/Student sign-in flows under one mobile-first interface.",
      "Captures each business's UPI ID once during onboarding to build direct payment links.",
      "Ships as an installable Progressive Web App plus a downloadable Android APK (/downloads/feezap.apk).",
    ],
    highlights: [
      "Supports 5 local recurring-fee categories out of the box",
      "Zero credit-card friction — designed around Indian UPI",
      "Direct APK distribution alongside web access",
    ],
    limits: "Self-hosted endpoint; calculator in this portfolio illustrates potential volume only.",
  },
  {
    id: "rideit",
    name: "RideIt",
    year: "2026",
    filterKey: "transit",
    category: "Transit & Civic",
    tagline: "University-gated student network for @cuchd.in & @cumail.in",
    stack: "Next.js · App Router · Campus Email Auth",
    status: "Live",
    url: "https://ride-it-mauve.vercel.app",
    urlLabel: "ride-it-mauve.vercel.app",
    repo: null,
    image: "./assets/rideit.png",
    imageW: 475,
    imageH: 810,
    imageAlt: "RideIt student-only account creation screen verifying university email domains",
    badge: "Domain-gated",
    labId: "rideit",
    summary:
      "An exclusive campus student network restricting registration strictly to verified university email domains.",
    problem:
      "Open college social and ride-sharing boards quickly fill with unverified external accounts and spam.",
    architecture: [
      "Mobile-first sign-up and login flow restricting registration to @cuchd.in and @cumail.in domains.",
      "Minimal required fields and clear consent disclosures for fast student onboarding.",
    ],
    highlights: [
      "University email gating from day one",
      "Optional gender preference and crisp account toggle",
      "Fast Next.js deployment on Vercel",
    ],
    limits: "Restricted strictly to verified university domains.",
  },
  {
    id: "youpi-support",
    name: "Coffee for Kishan",
    year: "2026",
    filterKey: "utilities",
    category: "Utilities & Fintech",
    tagline: "Zero-secret static UPI support page powered by YouPI-PG",
    stack: "Static ES Modules · YouPI-PG · HMAC-SHA256",
    status: "Live",
    url: "https://kishankumar-in.github.io/support/",
    urlLabel: "kishankumar-in.github.io/support",
    repo: "https://github.com/KishanKumar-in/support",
    image: null,
    badge: "Zero-secret static",
    labId: "youpi",
    summary:
      "A Buy Me a Coffee style direct UPI support page hosted on GitHub Pages with zero API keys, webhook secrets, or payee UPI IDs exposed in the static frontend.",
    problem:
      "Static sites cannot safely hold payment credentials, and browser callbacks cannot be trusted as proof of UPI settlement.",
    architecture: [
      "Static HTML/CSS/ES-module frontend talks to a server-side bridge on Oracle Cloud that keeps merchant credentials and receiving UPI ID private.",
      "Creates YouPI-PG checkout sessions server-side with rotated X-Merchant-Key, verifies raw-body HMAC-SHA256 V2 webhooks, and deduplicates by X-Gateway-Delivery-Id.",
      "Reconciliation gates separate email credit observations (OBSERVED_SUCCESS / NOT_RECONCILED) from manual UTR / bank statement CSV confirmation (RECONCILED).",
    ],
    highlights: [
      "Supports any amount ₹1 to ₹1,00,000 + dynamic QR & UPI app deep links",
      "Self-hosted open-source payment stack with zero secrets in git",
      "Opt-in supporter notes never expose emails or full UTRs",
    ],
    limits: "Never auto-fulfills orders from browser redirects or unverified UTR strings alone.",
  },
]);

export const PAPERTRAIL_CATS = Object.freeze([
  { name: "Developer", count: 90, desc: "Encoders, generators, tables, and quick formatters for daily coding.", samples: ["ASCII table", "Axios generator", "Base32", "Base64 encoder", "Base64 decoder"] },
  { name: "Images", count: 76, desc: "Convert, compress, resize, and frame assets locally without server uploads.", samples: ["AVIF to JPG", "AVIF to PNG", "Batch compress", "Batch convert", "App icon", "Add border"] },
  { name: "Writing", count: 66, desc: "Plain editing, cleaning, and drafting utilities that run instantaneously.", samples: ["Rule-based checks", "Formatting helpers", "Length & reading tools", "Copy cleanup"] },
  { name: "Numbers & time", count: 63, desc: "Fast everyday calculators with zero sign-up walls or ads.", samples: ["Amount in words", "Aspect ratio", "Attendance", "Average"] },
  { name: "Design", count: 33, desc: "Layout helpers, grids, and visual utilities for quick interface checks.", samples: ["8px grid", "Background tools", "Spacing checks", "Export utilities"] },
  { name: "Business & money", count: 32, desc: "Practical client paperwork and quick rate math stored on your device.", samples: ["Invoice desk", "Rate math", "Letter drafts", "Client totals"] },
  { name: "Data", count: 25, desc: "Transform and inspect structured text or spreadsheets locally.", samples: ["Local parsing", "Format conversion", "Quick cleanup", "Table helpers"] },
  { name: "PDF & documents", count: 23, desc: "Stamp, number, watermark, and prep PDFs inside the browser.", samples: ["Add date to PDF", "Add page numbers", "Add watermark"] },
  { name: "Privacy & security", count: 18, desc: "Security utilities that never send sensitive inputs off your device.", samples: ["2FA code", "Local checks", "No-upload workflows"] },
  { name: "Career", count: 11, desc: "Local-only resume building, bullet fixing, and honest rule-based checks.", samples: ["Resume builder", "Bullet fixer", "ATS checklist"] },
  { name: "Files", count: 6, desc: "Rename and organize batches cleanly on your machine.", samples: ["Batch rename", "Filename cleanup", "Local prep"] },
]);

export const KAGAZFLOW_PIPELINE = Object.freeze([
  { id: "upload", label: "Intake", metric: "< 5 MB", title: "Strict in-memory upload", body: "Accepts JPG, PNG, and PDF files up to 5 MB inside FormData. Raw documents are never written to disk." },
  { id: "magic", label: "Magic gate", metric: "400 block", title: "Stops spoofed files before AI", body: "Checks real JPEG, PNG, and %PDF- headers. Rejects SVGs, HTML, ZIPs, renamed executables, and encrypted PDFs (/Encrypt)." },
  { id: "vision", label: "Gemini Vision", metric: "2.57 s", title: "Structured JSON inspection", body: "gemini-3.5-flash-lite with strict responseSchema detects blur, cut corners, wrong document types, and missing pages in Hinglish & English." },
  { id: "redact", label: "PII scrub", metric: "Regex guard", title: "Defense-in-depth redaction", body: "Prompts forbid echoing full IDs; output regex masks accidental PAN, Aadhaar, and long bank account numbers before returning JSON." },
  { id: "redis", label: "Redis bom1", metric: "ap-south-1", title: "Atomic SHA-256 deduplication", body: "Upstash Redis in Mumbai stores reservations with SHA-256 phone/email deduplication and distributed rate limiting." },
  { id: "alert", label: "Ops alert", metric: "Fail-closed", title: "Telegram push + guarded /admin", body: "Instant Telegram Bot alert carries a reference ID, while /admin sits behind fail-closed HttpOnly session authentication." },
]);

export const KAGAZFLOW_CASES = Object.freeze([
  {
    id: "valid-pan",
    label: "Clean PAN photo",
    verdict: "PASS",
    summary: "All 6 gates cleared in 2.57 s. Accidental PAN string scrubbed before JSON return.",
    steps: ["pass", "pass", "pass", "pass", "pass", "pass"],
    notes: ["1.8 MB JPEG in memory", "Header FF D8 FF E0 verified", "Sharp text & 4 corners ok", "PAN regex masked", "SHA-256 dedup stored bom1", "Telegram alert sent"],
  },
  {
    id: "blurry",
    label: "Motion-blurred photo",
    verdict: "RETRY",
    summary: "Detected low sharpness & cut edge. Asks borrower in Hinglish for a clearer photo.",
    steps: ["pass", "pass", "warn", "pass", "skip", "skip"],
    notes: ["940 KB PNG in memory", "PNG header verified", "Blur flagged — ask retake", "No raw ID echoed", "Not queued to lender", "No noisy alert"],
  },
  {
    id: "encrypted-pdf",
    label: "Password PDF",
    verdict: "BLOCK 400",
    summary: "Stopped at magic-byte gate before spending AI tokens. Prompts user to remove password.",
    steps: ["pass", "block", "skip", "skip", "skip", "skip"],
    notes: ["2.1 MB PDF in memory", "/Encrypt marker detected", "Skipped (0 AI cost)", "Skipped", "Skipped", "Skipped"],
  },
  {
    id: "spoofed-svg",
    label: "Spoofed .jpg (SVG)",
    verdict: "BLOCK 400",
    summary: "HTML/SVG XSS payload renamed to .jpg rejected immediately by real magic-byte check.",
    steps: ["pass", "block", "skip", "skip", "skip", "skip"],
    notes: ["18 KB in memory", "Header '<svg' rejected", "Never touches model", "Zero XSS reflection", "Rate counter updated", "Audit logged safely"],
  },
]);

export const CORRIDOR_SPOTS = Object.freeze([
  { km: 0, label: "Panvel", kind: "start", leftLit: "Station platform", rightLit: "Station platform" },
  { km: 140, label: "Chiplun Viaduct", kind: "spot", leftLit: "Valley mist & bridge arc", rightLit: "Rock cutting" },
  { km: 295, label: "Ratnagiri Coast", kind: "spot", leftLit: "Western hills", rightLit: "Arabian Sea horizon" },
  { km: 410, label: "Ghat Tunnel", kind: "tunnel", leftLit: "GPS dead-reckoning", rightLit: "GPS dead-reckoning" },
  { km: 525, label: "Dudhsagar Spur", kind: "spot", leftLit: "Cascade overlook", rightLit: "Canopy forest" },
]);

export const RAILSETU_SCENARIOS = Object.freeze([
  {
    id: "naugachia",
    label: "Naugachia → Dimapur",
    directWaitlist: "WL 46 / REGRET",
    directFare: "₹3,005 (1A gamble)",
    altStation: "Katihar (~51 km away)",
    altWaitlist: "WL 2–7 (same train)",
    splitFare: "₹600 combined hop + leg",
    layoverNote: "Standard transfer buffer · Illustrative demo scenario from RailSetu README",
    oddsDirect: 16,
    oddsAlt: 82,
  },
  {
    id: "patna",
    label: "Patna → Howrah",
    directWaitlist: "WL 28",
    directFare: "Single direct ticket",
    altStation: "Split junction leg",
    altWaitlist: "Short-layover warning",
    splitFare: "Amber 40-min transfer flag",
    layoverNote: "Surfaces transfer risk explicitly instead of hiding tight connections · Demo data",
    oddsDirect: 34,
    oddsAlt: 68,
  },
]);

export const SIGNBRIDGE_SAMPLES = Object.freeze([
  {
    en: "Chlorophyll absorbs red and blue light in plant leaves.",
    hi: "क्लोरोफिल पौधों की पत्तियों में लाल और नीली रोशनी को अवशोषित करता है।",
    cue: "LEAF → ABSORB → LIGHT (illustrative gloss cue)",
    q: "What light does chlorophyll absorb?",
    answer: "Cited from lesson.txt: “Chlorophyll absorbs red and blue light in plant leaves.”",
  },
  {
    en: "Warm water evaporates from oceans, cools into clouds, and returns as rain.",
    hi: "गर्म पानी महासागरों से वाष्पित होकर बादलों में ठंडा होता है और वर्षा के रूप में लौटता है।",
    cue: "WATER → RISE → CLOUD → RAIN (illustrative gloss cue)",
    q: "How do clouds form in this lesson?",
    answer: "Offline cue match: “evaporates from oceans, cools into clouds, and returns as rain.”",
  },
]);

export const YOUPI_STAGES = Object.freeze([
  { step: "1", title: "Static GitHub Pages UI", tag: "Zero secrets", detail: "Pure HTML/CSS/ES modules. No API keys, webhook secrets, or payee UPI ID in git." },
  { step: "2", title: "Oracle Cloud Bridge", tag: "Rotated key", detail: "Server-side youpi-tip-api calls POST /api/v1/payments with server-only X-Merchant-Key." },
  { step: "3", title: "HMAC-SHA256 Webhook", tag: "Dedup ID", detail: "Verifies raw-body signature with timing-safe compare and deduplicates X-Gateway-Delivery-Id." },
  { step: "4", title: "Strict Reconciliation", tag: "CSV / UTR", detail: "Separates email alerts (OBSERVED_SUCCESS) from bank statement / manual UTR proof (RECONCILED)." },
]);

export const IMPACT_CARDS = Object.freeze([
  { num: "8", label: "Live public products", backTitle: "Shipped & reachable", backBody: "Papertrail, KagazFlow, Trainify, RailSetu Live, SignBridge Live, FeeZap, RideIt, and Coffee for Kishan (YouPI-PG).", foot: "Public repos & live URLs only" },
  { num: "443", label: "Browser-local tools", backTitle: "Inside Papertrail", backBody: "11 categories: Dev (90), Images (76), Writing (66), Numbers (63), Design (33), Business (32), Data (25), PDF (23), Privacy (18), Career (11), Files (6).", foot: "Zero uploads · zero accounts" },
  { num: "2.57 s", label: "Vision JSON latency", backTitle: "KagazFlow pipeline", backBody: "Live Gemini 3.5 Flash-Lite structured inspection after in-memory magic-byte filtering and before regex PII redaction.", foot: "Hosted in Mumbai (bom1)" },
  { num: "25 / 25", label: "Security tests passing", backTitle: "Fail-closed hardening", backBody: "Covers mass assignment, spoofed SVG/HTML uploads, encrypted PDF rejection, rate limits, and HttpOnly admin auth.", foot: "Verified in KagazFlow suite" },
]);

export const VISION_LINES = Object.freeze([
  { index: "01", text: "Built local first.", sub: "When data never needs to leave a browser, it never should." },
  { index: "02", text: "Engineered for real friction.", sub: "Hinglish chats, tunnel dropouts, UPI flows, waitlisted berths." },
  { index: "03", text: "Proof over pitch decks.", sub: "Interactive demos, strict negative tests, and honest limits." },
  { index: "04", text: "Minimal on the surface.", sub: "Obsessive precision under the hood." },
]);

export const SERVICES = Object.freeze([
  {
    index: "01",
    title: "Custom Websites & Landing Pages",
    price: "From ₹15,000",
    milestone: "50% kickoff / 50% handover",
    timeline: "~1–2 weeks typical",
    desc: "Fast, accessible marketing sites and portfolios engineered with crisp responsive layout, SEO/GEO structure, and strict security headers.",
    bullets: [
      "Zero-bloat static or Next.js production builds",
      "Responsive QA from 320 px mobile to desktop",
      "Open Graph, JSON-LD, sitemap & CSP hardening",
    ],
    cta: "Request website quote",
    scope: "Custom website / landing page",
  },
  {
    index: "02",
    title: "Full-Stack Web Apps & MVPs",
    price: "From ₹45,000",
    milestone: "40% kickoff / 30% staging / 30% launch",
    timeline: "~3–8 weeks typical",
    desc: "End-to-end product delivery using Next.js, TypeScript, PostgreSQL/Supabase, auth, and offline-capable PWA patterns.",
    bullets: [
      "Auth, database schema, API routes & admin flows",
      "Live HTTPS staging preview before final launch",
      "Clean repository handover & deployment docs",
    ],
    cta: "Request MVP quote",
    scope: "Full-stack MVP",
  },
  {
    index: "03",
    title: "AI & WhatsApp Automation",
    price: "From ₹25,000",
    milestone: "50% kickoff / 50% verified demo",
    timeline: "~1–3 weeks typical",
    desc: "Structured document verification, Hinglish workflows, magic-byte intake gates, PII redaction, and reliable alert bots.",
    bullets: [
      "Strict JSON Vision pipelines with safe fallbacks",
      "Rate limiting, dedup & regex PII scrubbing",
      "Negative security tests before going live",
    ],
    cta: "Request automation quote",
    scope: "AI / WhatsApp automation",
  },
  {
    index: "04",
    title: "Monthly Retainer & Care",
    price: "From ₹12,000 / mo",
    milestone: "Billed monthly in advance",
    timeline: "Ongoing monthly",
    desc: "Continuous improvements, bug fixes, dependency upgrades, performance audits, and priority technical support for live web products.",
    bullets: [
      "Scheduled feature iterations & quick bug triage",
      "Security header, CSP & uptime hygiene checks",
      "Cancel anytime before the next billing cycle",
    ],
    cta: "Inquire about care",
    scope: "Monthly retainer / maintenance",
  },
]);

export const TRACKS = Object.freeze([
  {
    eyebrow: "Track 01 · Engineering",
    title: "Product Engineering",
    desc: "From zero-to-one scoping to production hosting, strict TypeScript, offline-ready PWAs, and clean static or Next.js builds.",
    bullets: [
      "Full-stack MVPs on Next.js App Router & PostgreSQL",
      "Privacy-first browser-local tools & zero-build static sites",
      "Offline PWAs with IndexedDB sync & GPS fallbacks",
      "Self-hosted UPI flows backed by HMAC-verified webhooks",
      "Accessibility, responsive QA & CSP hardening included",
    ],
    cta: "Scope a product build",
    scope: "Full-stack MVP",
    orbStyle: "mono",
  },
  {
    eyebrow: "Track 02 · Intelligence",
    title: "AI & Workflow Systems",
    desc: "Structured vision pipelines, PII-safe document triage, Hinglish automation, and fast internal ops tooling grounded in real tests.",
    bullets: [
      "Gemini Vision structured JSON schemas with fallbacks",
      "Magic-byte intake gates & regex PII redaction",
      "Upstash Redis rate limits & SHA-256 deduplication",
      "Instant Telegram alerts & fail-closed admin consoles",
      "Negative security tests before shipping live",
    ],
    cta: "Scope an AI workflow",
    scope: "AI / WhatsApp automation",
    orbStyle: "prism",
  },
]);

export const FAQS = Object.freeze([
  { q: "Are all 8 products shown here live and verifiable?", a: "Yes. Every project links directly to its live URL, and open-source projects link to their public GitHub repos. RailSetu Live and SignBridge Live explicitly flag their built-in demo datasets." },
  { q: "What stack do you reach for first?", a: "Next.js App Router, React 19, TypeScript, Tailwind CSS, PostgreSQL/Supabase (with PostGIS for geo work), and Upstash Redis in Mumbai (bom1). When a static zero-build site is faster and safer, I ship plain HTML, CSS, and ES modules." },
  { q: "How do you handle sensitive files and AI privacy?", a: "Keep it local whenever possible — Papertrail runs 443 tools strictly in-browser. When AI must run server-side (KagazFlow), files stay in memory, magic bytes block spoofed payloads, and regex scrubs accidental IDs before returning JSON." },
  { q: "Why do RailSetu Live and SignBridge Live show disclaimers?", a: "Honest engineering matters. RailSetu Live uses illustrative data rather than IRCTC live APIs, and SignBridge Live uses illustrative gesture cues that cannot replace a human ISL interpreter." },
  { q: "How do payments work on your static support page?", a: "Coffee for Kishan runs on GitHub Pages with zero API keys or UPI IDs in the repo. A server-side bridge talks to self-hosted YouPI-PG, verifies raw-body HMAC-SHA256 webhooks, and gates fulfillment behind reconciliation." },
  { q: "What is Bivreno and how do billing and delivery work?", a: "Bivreno is the product engineering studio operated by Kishan Kumar in India. Every engagement is scoped in a written quote before billing begins, delivered as 100% digital software across clear milestones (via staging links, repo handover, and deployment docs), with refund and cancellation terms published in Refund & Cancellation Policy and Service Delivery Policy." },
  { q: "What is the fastest way to start working together?", a: "Use the brief composer below, download the studio summary, press ~ to inspect via the terminal, or email kishan.kumar.in@outlook.com directly." },
]);

/* Interactive Architecture Constellation Graph (4 layers -> 8 products) */
export const ARCH_LAYERS = Object.freeze([
  { id: "L1", label: "01 · Client-Local", x: 130, color: "#93c5fd" },
  { id: "L2", label: "02 · Edge & PWA", x: 375, color: "#c4b5fd" },
  { id: "L3", label: "03 · AI & Vision", x: 625, color: "#f9a8d4" },
  { id: "L4", label: "04 · Trust & UPI", x: 870, color: "#6ee7b7" },
]);

export const ARCH_NODES = Object.freeze([
  { id: "papertrail", label: "Papertrail", sub: "443 local tools", col: 0, y: 110, desc: "Zero-upload client-side JS + localStorage workspace." },
  { id: "crypto", label: "Web Crypto / SW", sub: "Offline-first", col: 0, y: 230, desc: "Browser SHA-256, IndexedDB packs & service workers." },
  { id: "pdfjs", label: "PDF.js / Speech", sub: "Local parsing", col: 0, y: 345, desc: "Local PDF retrieval & Web Speech (en-IN / hi-IN)." },

  { id: "trainify", label: "Trainify", sub: "PostGIS · MapLibre", col: 1, y: 110, desc: "Directed route polylines + offline SVG dead-reckoning." },
  { id: "railsetu", label: "RailSetu Live", sub: "PWA · EN/HI", col: 1, y: 230, desc: "Waitlist heuristic, alternate boarding & split tickets." },
  { id: "rideit", label: "RideIt", sub: "Domain auth", col: 1, y: 345, desc: "Verified @cuchd.in / @cumail.in student network." },

  { id: "kagazflow", label: "KagazFlow", sub: "Gemini 3.5 · 2.57s", col: 2, y: 145, desc: "In-memory magic-byte gate + structured JSON vision." },
  { id: "signbridge", label: "SignBridge Live", sub: "546 gesture cues", col: 2, y: 300, desc: "Dual-tab BroadcastChannel sync + cited classroom Q&A." },

  { id: "feezap", label: "FeeZap", sub: "PWA + APK · UPI", col: 3, y: 110, desc: "Monthly fee reminders & direct UPI receipts." },
  { id: "redis", label: "Redis bom1", sub: "SHA-256 dedup", col: 3, y: 230, desc: "Mumbai rate limits, PII regex & 25/25 security tests." },
  { id: "youpi", label: "YouPI-PG", sub: "HMAC-SHA256", col: 3, y: 345, desc: "Zero-secret static page -> Oracle bridge -> CSV/UTR." },
]);

export const ARCH_EDGES = Object.freeze([
  ["papertrail", "crypto"],
  ["crypto", "trainify"],
  ["crypto", "railsetu"],
  ["pdfjs", "signbridge"],
  ["trainify", "kagazflow"],
  ["kagazflow", "redis"],
  ["signbridge", "crypto"],
  ["feezap", "youpi"],
  ["rideit", "redis"],
  ["railsetu", "feezap"],
  ["youpi", "redis"],
  ["papertrail", "pdfjs"],
]);

export const MARQUEE_ITEMS = Object.freeze([
  "KagazFlow · 2.57 s",
  "Papertrail · 443 Local Tools",
  "RailSetu Live · SyntaxHacks 2026",
  "SignBridge Live · Cosmo Hacks",
  "Trainify · Supabase PostGIS",
  "FeeZap · PWA + Android APK",
  "RideIt · Domain-Gated Auth",
  "YouPI-PG · HMAC-SHA256",
  "Upstash Redis · Mumbai bom1",
  "WebGL2 · Zero-Build ESM",
]);

export function buildPlainTextSummary() {
  const lines = [
    `${PROFILE.legalLine} — Product Engineering Studio`,
    `Founder: ${PROFILE.name} (${PROFILE.role})`,
    `Location: ${PROFILE.location}`,
    `Address: ${PROFILE.address}`,
    `Phone: ${PROFILE.phone}`,
    `Website: ${PROFILE.siteUrl}`,
    `Email: ${PROFILE.email}`,
    `GitHub: ${PROFILE.github}`,
    `LinkedIn: ${PROFILE.linkedin}`,
    "",
    "SERVICES & INDICATIVE STARTING ESTIMATES (INR)",
    "----------------------------------------------",
    ...SERVICES.map(
      (s, i) =>
        `${i + 1}. ${s.title} — ${s.price} (${s.milestone}; ${s.timeline})\n   ${s.desc}`
    ),
    "Note: Prices are indicative starting estimates; final scope and milestones are confirmed in writing before billing.",
    "",
    "VERIFIED PUBLIC SHIPPED PRODUCTS (8)",
    "-------------------------------------",
    ...PROJECTS.map(
      (p, i) =>
        `${i + 1}. ${p.name} (${p.category} · ${p.status})\n   Live: ${p.url}${p.repo ? `\n   Repo: ${p.repo}` : ""}\n   Stack: ${p.stack}\n   ${p.tagline}`
    ),
    "",
    "POLICIES",
    "--------",
    `Privacy Policy: ${PROFILE.siteUrl}privacy.html`,
    `Terms & Conditions: ${PROFILE.siteUrl}terms.html`,
    `Refund & Cancellation Policy: ${PROFILE.siteUrl}refund.html`,
    `Service Delivery Policy: ${PROFILE.siteUrl}delivery.html`,
    "",
    "Note: RailSetu Live and SignBridge Live explicitly use illustrative demo datasets.",
    "Exported directly from https://kishankumar-in.github.io/",
  ];
  return lines.join("\n");
}
