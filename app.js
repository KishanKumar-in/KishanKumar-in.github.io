/* Editable profile configuration — add your public links anytime */
const PROFILE = {
  name: "Kishan Kumar",
  email: "kishan.kumar.in@outlook.com",
  linkedin: "https://www.linkedin.com/in/kishan-kumar-in/",
  instagram: "https://www.instagram.com/idiosyncratic_kk/",
  buyMeACoffee: "https://buymeacoffee.com/2k74bnnww5d",
};

const PROJECTS = [
  {
    id: "papertrail",
    name: "Papertrail",
    categoryKey: "utilities",
    category: "Utilities",
    shortNote: "443 browser-local tools across 11 categories",
    stack: "Client-side JS · Local storage · Zero tracking",
    url: "https://papertrail-three.vercel.app",
    urlLabel: "papertrail-three.vercel.app",
    summary:
      "A free desk of 443 everyday work utilities — resume builder, bullet fixer, invoices, PDF editors, image converters, developer helpers, and privacy tools — all executed inside the user's browser.",
    problem:
      "Most quick online PDF, image, and resume tools force signups, upload private documents to unknown servers, or hide basic downloads behind paywalls.",
    architecture: [
      "Every single tool runs client-side with zero uploads, zero accounts, and zero third-party tracking scripts.",
      "Hash-routed single-page workspace pairing a dark category sidebar with a warm paper desk and searchable 19-page directory.",
      "Saved resumes, letters, and invoices stay strictly inside local browser storage on the user's own device.",
    ],
    highlights: [
      "443 working tools across 11 categories",
      "Transparent rule-based resume review (explicitly states it is rules, not a recruiter)",
      "Optional Buy Me a Coffee link that unlocks nothing by design",
    ],
  },
  {
    id: "kagazflow",
    name: "KagazFlow",
    categoryKey: "ai",
    category: "AI & SaaS",
    shortNote: "WhatsApp document checks & Drive filing for India",
    stack: "Next.js 16 · Gemini 3.5 Flash-Lite · Upstash Redis",
    url: "https://kagazflow.vercel.app",
    urlLabel: "kagazflow.vercel.app",
    summary:
      "Built for Indian loan DSAs, CAs, and visa firms to stop chasing blurry PAN photos, missing bank statement months, and password-locked PDFs across WhatsApp.",
    problem:
      "Western upload portals require client logins that Indian borrowers ignore, while manual WhatsApp sorting delays loan sanctions and GST filings.",
    architecture: [
      "Server route checks file magic bytes, detects PDF /Encrypt markers in memory, and calls Gemini 3.5 Flash-Lite with strict JSON responseSchema (2.57s live latency).",
      "Regex PII redaction strips accidental PAN, Aadhaar, and long account numbers before responses return to the client.",
      "Upstash Redis in Mumbai (bom1) stores pre-orders with atomic SHA-256 deduplication, distributed rate limits, instant Telegram Bot alerts, and a password-protected /admin dashboard.",
    ],
    highlights: [
      "Live browser Laplacian variance blur detector + downloadable ZIP folder export",
      "25/25 unit and negative security tests passing (mass assignment, spoofed SVG, auth fail-closed)",
      "Hosted in Mumbai (bom1) with strict CSP, HSTS, X-Frame-Options, and nosniff headers",
    ],
  },
  {
    id: "trainify",
    name: "Trainify",
    categoryKey: "consumer",
    category: "Consumer",
    shortNote: "Seat-aware Indian Railways scenic shot planner",
    stack: "Next.js 16 · Supabase PostGIS · MapLibre GL",
    url: "https://trainify-umber.vercel.app",
    urlLabel: "trainify-umber.vercel.app",
    summary:
      "Enter a 5-digit Indian Railways train number, class, and berth number to map trackside viaducts, waterfalls, and coastlines to your exact window side and sun lighting.",
    problem:
      "Passengers routinely miss India's best rail stretches because they sit on the wrong coach side, pass during harsh backlight or night, or lose cellular signal inside ghats and tunnels.",
    architecture: [
      "Projects landmarks onto directed route polylines adjusting for locomotive reversals across SL, 3A, 3E, 2A, 1A, CC, EC, 2S, and VS layouts.",
      "Dual-provider rail router (RailRadar static GeoJSON + RailCore live status) with quota guards logged in Supabase PostGIS.",
      "IndexedDB offline trip pack pairs device GPS with tunnel dead-reckoning and switches cleanly to an SVG OfflineTrackStrip when map tiles drop.",
    ],
    highlights: [
      "Solar azimuth and golden-hour scoring via suncalc + Open-Meteo weather forecasts",
      "Community trackside pins with moderation triggers and private photo storage",
      "Optional Gemini Flash-Lite shot-director tips with deterministic fallback",
    ],
  },
  {
    id: "feezap",
    name: "FeeZap",
    categoryKey: "ai",
    category: "AI & SaaS",
    shortNote: "Monthly fee reminders & UPI receipts (PWA + APK)",
    stack: "Web App · PWA · Android APK · UPI",
    url: "https://feezap.130-210-42-252.sslip.io/",
    urlLabel: "feezap.130-210-42-252.sslip.io",
    summary:
      "Automated monthly fee collection, payment reminders, and UPI receipts tailored for Indian gyms, coaching institutes, PGs/hostels, yoga/dance studios, and music academies.",
    problem:
      "Small local businesses manage monthly renewals in paper registers or messy chat threads, chasing late fees manually and issuing unorganized receipts.",
    architecture: [
      "Separate Owner and Member/Student sign-in flows under a single mobile-first interface.",
      "Captures each business's UPI ID once during onboarding to generate frictionless payment links.",
      "Distributed as an installable Progressive Web App plus a downloadable Android APK.",
    ],
    highlights: [
      "Supports 5 local recurring-fee categories out of the box",
      "Zero credit-card barrier — built around Indian UPI workflows",
      "Direct Android APK download alongside browser access",
    ],
  },
  {
    id: "rideit",
    name: "RideIt",
    categoryKey: "consumer",
    category: "Consumer",
    shortNote: "University-gated student network",
    stack: "Next.js · App Router · Campus Email Auth",
    url: "https://ride-it-mauve.vercel.app",
    urlLabel: "ride-it-mauve.vercel.app",
    summary:
      "An exclusive, student-only campus network restricting account creation strictly to verified university email domains.",
    problem:
      "Open social and ride-sharing boards inside college campuses fill quickly with unverified external accounts and spam.",
    architecture: [
      "Focused mobile-first sign-up and login flow restricting registration to @cuchd.in and @cumail.in domains.",
      "Clean consent disclosure and minimal required fields for fast student onboarding.",
    ],
    highlights: [
      "University email gating from day one",
      "Optional gender preference field and crisp account toggle",
      "Fast Next.js deployment on Vercel",
    ],
  },
];

const PAPERTRAIL_CATS = [
  { name: "Developer", count: 90, desc: "Encoders, generators, tables, and quick formatters built for daily coding.", samples: ["ASCII table", "Axios generator", "Base32", "Base64 encoder", "Base64 decoder"] },
  { name: "Images", count: 76, desc: "Convert, compress, resize, and frame assets locally without server uploads.", samples: ["AVIF to JPG", "AVIF to PNG", "Batch compress", "Batch convert", "App icon", "Add border"] },
  { name: "Writing", count: 66, desc: "Plain editing, cleaning, and drafting utilities that run instantaneously.", samples: ["Rule-based checks", "Formatting helpers", "Length & reading tools", "Copy cleanup"] },
  { name: "Numbers & time", count: 63, desc: "Fast everyday calculators with zero sign-up walls or ads.", samples: ["Amount in words", "Aspect ratio", "Attendance", "Average"] },
  { name: "Business & money", count: 32, desc: "Practical client paperwork and quick rate math stored on your device.", samples: ["Invoice desk", "Rate math", "Letter drafts", "Client totals"] },
  { name: "Design", count: 33, desc: "Layout helpers, grids, and visual utilities for quick interface checks.", samples: ["8px grid", "Background tools", "Spacing checks", "Export utilities"] },
  { name: "Data", count: 25, desc: "Transform and inspect structured text or spreadsheets locally.", samples: ["Local parsing", "Format conversion", "Quick cleanup", "Table helpers"] },
  { name: "PDF & documents", count: 23, desc: "Stamp, number, watermark, and prep PDFs right inside the browser.", samples: ["Add date to PDF", "Add page numbers", "Add watermark"] },
  { name: "Privacy & security", count: 18, desc: "Security utilities that never send sensitive inputs off your device.", samples: ["2FA code", "Local checks", "No-upload workflows"] },
  { name: "Career", count: 11, desc: "Local-only resume building, bullet fixing, and honest rule-based checks.", samples: ["Resume builder", "Bullet fixer", "ATS-friendly checklist"] },
  { name: "Files", count: 6, desc: "Rename and organize batches cleanly on your machine.", samples: ["Batch rename", "Filename cleanup", "Local prep"] },
];

const KAGAZFLOW_PIPELINE = [
  { id: "upload", label: "Upload in memory", code: "< 5 MB", title: "Strict in-memory intake", body: "Accepts JPG, PNG, and PDF files up to 5 MB inside FormData. Raw uploads are never written to disk." },
  { id: "magic", label: "Magic-byte gate", code: "400 block", title: "Stops spoofed files before AI", body: "Inspects real JPEG, PNG, and %PDF- headers and blocks SVGs, ZIPs, HTML, and renamed executables. Scans PDFs for /Encrypt password locks." },
  { id: "vision", label: "Gemini Vision check", code: "2.57 s", title: "gemini-3.5-flash-lite structured JSON", body: "Uses minimal thinking level and strict responseSchema to catch blur, cut corners, wrong documents, and missing pages, replying in Hinglish and English." },
  { id: "redact", label: "PII redaction", code: "Regex guard", title: "Defense-in-depth ID scrubbing", body: "System instructions prohibit echoing full IDs, and output regex replaces accidental PAN, Aadhaar, and long bank account numbers before returning JSON." },
  { id: "store", label: "Upstash Redis", code: "bom1", title: "Mumbai storage & atomic dedup", body: "Reservations save to Upstash Redis in ap-south-1 with SHA-256 phone/email deduplication and distributed rate limiting across serverless instances." },
  { id: "alert", label: "Telegram & Admin", code: "Instant", title: "Zero missed leads", body: "Best-effort Telegram Bot push notifies the founder immediately with a reference ID, while /admin runs behind fail-closed HttpOnly session auth." },
];

const CORRIDOR_SPOTS = [
  { km: 0, label: "Panvel", kind: "start", leftLit: "Station", rightLit: "Station", night: false },
  { km: 140, label: "Chiplun Viaduct", kind: "spot", leftLit: "Valley mist & bridge arc", rightLit: "Rock cutting", night: false },
  { km: 295, label: "Ratnagiri Coast", kind: "spot", leftLit: "Western hills", rightLit: "Arabian Sea horizon", night: false },
  { km: 410, label: "Ghat Tunnel", kind: "tunnel", leftLit: "Dead-reckoning GPS", rightLit: "Dead-reckoning GPS", night: true },
  { km: 525, label: "Dudhsagar Spur", kind: "spot", leftLit: "Cascade overlook", rightLit: "Canopy forest", night: false },
];

const STAGE_CONTENT = {
  kagazflow: {
    url: "kagazflow.vercel.app",
    caption: "AI WhatsApp document checks with Gemini 3.5 Flash-Lite and Mumbai Redis.",
    href: "https://kagazflow.vercel.app",
    render() {
      const img = document.createElement("img");
      img.src = "./assets/kagazflow.png";
      img.alt = "KagazFlow live home page";
      return img;
    },
  },
  papertrail: {
    url: "papertrail-three.vercel.app",
    caption: "443 browser-local work tools — zero accounts, nothing uploaded.",
    href: "https://papertrail-three.vercel.app",
    render() {
      const wrap = document.createElement("div");
      wrap.className = "stage-mock-papertrail";
      const nav = document.createElement("div");
      nav.className = "pt-mini-nav";
      const title = document.createElement("strong");
      title.textContent = "Papertrail";
      nav.appendChild(title);
      ["Your desk", "Directory (443)", "Career (11)", "PDF & docs (23)", "Images (76)", "Developer (90)"].forEach((t) => {
        const s = document.createElement("span");
        s.textContent = t;
        nav.appendChild(s);
      });
      const main = document.createElement("div");
      main.className = "pt-mini-main";
      const h = document.createElement("h3");
      h.textContent = "Free tools for everyday work.";
      const p = document.createElement("p");
      p.style.fontSize = "0.75rem";
      p.style.color = "#4b5563";
      p.textContent = "Nothing leaves this device. No account, no tracking, no third-party scripts.";
      const grid = document.createElement("div");
      grid.className = "pt-mini-grid";
      [["Developer", "90"], ["Images", "76"], ["Writing", "66"], ["Numbers & time", "63"]].forEach(([n, c]) => {
        const card = document.createElement("div");
        card.className = "pt-mini-item";
        const a = document.createElement("span");
        a.textContent = n;
        const b = document.createElement("strong");
        b.textContent = c;
        card.append(a, b);
        grid.appendChild(card);
      });
      const top = document.createElement("div");
      top.append(h, p, grid);
      main.appendChild(top);
      wrap.append(nav, main);
      return wrap;
    },
  },
  trainify: {
    url: "trainify-umber.vercel.app",
    caption: "Seat-aware Indian Railways scenic planner with offline SVG fallback.",
    href: "https://trainify-umber.vercel.app",
    render() {
      const wrap = document.createElement("div");
      wrap.className = "stage-mock";
      const h = document.createElement("h3");
      h.style.fontSize = "1.18rem";
      h.textContent = "Trainify · Live Spotter";
      const p = document.createElement("p");
      p.style.fontSize = "0.82rem";
      p.style.color = "#98a5ad";
      p.textContent = "Projects viaducts, waterfalls, and coastlines onto your exact berth window side with suncalc lighting scores and offline GPS fallback.";

      const SVG_NS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 460 118");
      svg.setAttribute("aria-hidden", "true");
      svg.style.cssText = "width:100%;height:auto;border-radius:10px;border:1px solid rgba(238,241,242,0.10);background:#0f1316;";
      const rail = document.createElementNS(SVG_NS, "line");
      rail.setAttribute("x1", "38");
      rail.setAttribute("y1", "62");
      rail.setAttribute("x2", "422");
      rail.setAttribute("y2", "62");
      rail.setAttribute("stroke", "#52636e");
      rail.setAttribute("stroke-width", "3.5");
      rail.setAttribute("stroke-linecap", "round");
      svg.appendChild(rail);
      const activeRail = document.createElementNS(SVG_NS, "line");
      activeRail.setAttribute("x1", "160");
      activeRail.setAttribute("y1", "62");
      activeRail.setAttribute("x2", "298");
      activeRail.setAttribute("y2", "62");
      activeRail.setAttribute("stroke", "#d49b54");
      activeRail.setAttribute("stroke-width", "3.5");
      activeRail.setAttribute("stroke-linecap", "round");
      svg.appendChild(activeRail);
      [
        [38, "Panvel", "0 km", false],
        [160, "Chiplun", "140 km", true],
        [298, "Ratnagiri", "295 km", true],
        [422, "Dudhsagar", "525 km", false],
      ].forEach(([cx, name, km, hot]) => {
        const dot = document.createElementNS(SVG_NS, "circle");
        dot.setAttribute("cx", String(cx));
        dot.setAttribute("cy", "62");
        dot.setAttribute("r", hot ? "6" : "4.5");
        dot.setAttribute("fill", hot ? "#d49b54" : "#98a5ad");
        dot.setAttribute("stroke", "#0f1316");
        dot.setAttribute("stroke-width", "2");
        svg.appendChild(dot);

        const lbl = document.createElementNS(SVG_NS, "text");
        lbl.setAttribute("x", String(cx));
        lbl.setAttribute("y", "42");
        lbl.setAttribute("text-anchor", "middle");
        lbl.setAttribute("fill", "#eef1f2");
        lbl.setAttribute("font-size", "11");
        lbl.setAttribute("font-family", "DM Sans, sans-serif");
        lbl.setAttribute("font-weight", "600");
        lbl.textContent = String(name);
        svg.appendChild(lbl);

        const sub = document.createElementNS(SVG_NS, "text");
        sub.setAttribute("x", String(cx));
        sub.setAttribute("y", "88");
        sub.setAttribute("text-anchor", "middle");
        sub.setAttribute("fill", hot ? "#d49b54" : "#98a5ad");
        sub.setAttribute("font-size", "10");
        sub.setAttribute("font-family", "JetBrains Mono, monospace");
        sub.textContent = String(km);
        svg.appendChild(sub);
      });

      const bar = document.createElement("div");
      bar.style.cssText = "padding:11px 14px;border-radius:10px;border:1px solid rgba(238,241,242,0.12);background:#0e1113;font-family:var(--font-mono);font-size:0.75rem;display:flex;justify-content:space-between;align-items:center;gap:12px;";
      const left = document.createElement("span");
      left.style.color = "#eef1f2";
      left.textContent = "SL / 3A / 2A / EC · Sun golden hour";
      const right = document.createElement("span");
      right.style.color = "#d49b54";
      right.textContent = "Offline ready";
      bar.append(left, right);
      const top = document.createElement("div");
      top.style.display = "grid";
      top.style.gap = "8px";
      top.append(h, p);
      wrap.append(top, svg, bar);
      return wrap;
    },
  },
  rideit: {
    url: "ride-it-mauve.vercel.app",
    caption: "Student-only campus network gated by university email domains.",
    href: "https://ride-it-mauve.vercel.app",
    render() {
      const wrap = document.createElement("div");
      wrap.className = "rideit-stage";
      const img = document.createElement("img");
      img.src = "./assets/rideit.png";
      img.alt = "RideIt live signup screen";
      wrap.appendChild(img);
      return wrap;
    },
  },
};

const formatINR = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

/* 1. Mobile Menu */
const menuToggle = document.getElementById("menuToggle");
const primaryNav = document.getElementById("primaryNav");
menuToggle.addEventListener("click", () => {
  const open = primaryNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});
primaryNav.querySelectorAll("a").forEach((a) => {
  a.addEventListener("click", () => {
    primaryNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

/* 2. Hero Showcase Stage */
const stageViewport = document.getElementById("stageViewport");
const stageUrl = document.getElementById("stageUrl");
const stageCaption = document.getElementById("stageCaption");
const stageLink = document.getElementById("stageLink");

function renderStage(key) {
  const item = STAGE_CONTENT[key];
  if (!item) return;
  stageViewport.replaceChildren(item.render());
  stageUrl.textContent = item.url;
  stageCaption.textContent = item.caption;
  stageLink.href = item.href;
  document.querySelectorAll(".stage-tab").forEach((btn) => {
    const active = btn.dataset.stage === key;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}
document.querySelectorAll(".stage-tab").forEach((btn) => {
  btn.addEventListener("click", () => renderStage(btn.dataset.stage));
});
renderStage("kagazflow");

/* 3. Papertrail Interactive Category Browser */
const ptCatsEl = document.getElementById("ptCategories");
const ptDetailEl = document.getElementById("ptDetail");

function renderPtCategory(index) {
  const cat = PAPERTRAIL_CATS[index];
  if (!cat) return;
  ptCatsEl.querySelectorAll("button").forEach((b, i) => {
    const active = i === index;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });
  ptDetailEl.replaceChildren();

  const top = document.createElement("div");
  top.className = "pt-detail-top";
  const h3 = document.createElement("h3");
  h3.textContent = cat.name;
  const count = document.createElement("span");
  count.className = "pt-detail-count";
  count.textContent = cat.count + " tools";
  top.append(h3, count);

  const desc = document.createElement("p");
  desc.className = "pt-detail-desc";
  desc.textContent = cat.desc;

  const ul = document.createElement("ul");
  ul.className = "pt-tool-list";
  cat.samples.forEach((s) => {
    const li = document.createElement("li");
    li.textContent = s;
    ul.appendChild(li);
  });

  const note = document.createElement("p");
  note.className = "pt-guarantees";
  note.textContent = "Runs locally in browser · No account · Nothing uploaded";

  ptDetailEl.append(top, desc, ul, note);
}

PAPERTRAIL_CATS.forEach((cat, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.role = "tab";
  btn.className = "pt-cat-btn";
  const name = document.createElement("span");
  name.textContent = cat.name;
  const c = document.createElement("span");
  c.className = "pt-cat-count";
  c.textContent = String(cat.count);
  btn.append(name, c);
  btn.addEventListener("click", () => renderPtCategory(i));
  ptCatsEl.appendChild(btn);
});
renderPtCategory(0);

/* 4. KagazFlow Pipeline Trace */
const pipeStepsEl = document.getElementById("pipelineSteps");
const pipeReadoutEl = document.getElementById("pipelineReadout");

function renderPipeStep(idx) {
  const step = KAGAZFLOW_PIPELINE[idx];
  if (!step) return;
  pipeStepsEl.querySelectorAll("button").forEach((b, i) => {
    const active = i === idx;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });
  pipeReadoutEl.replaceChildren();
  const strong = document.createElement("strong");
  strong.textContent = step.title;
  const p = document.createElement("p");
  p.textContent = step.body;
  pipeReadoutEl.append(strong, p);
}

KAGAZFLOW_PIPELINE.forEach((step, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.role = "tab";
  btn.className = "pipe-btn";
  const lbl = document.createElement("span");
  lbl.textContent = step.label;
  const code = document.createElement("code");
  code.textContent = step.code;
  btn.append(lbl, code);
  btn.addEventListener("click", () => renderPipeStep(i));
  pipeStepsEl.appendChild(btn);
});
renderPipeStep(2);

/* 5. Trainify Corridor Simulator */
let railSide = "left";
let railLight = "golden";
const trackStops = document.getElementById("trackStops");
const trackSummary = document.getElementById("trackSummary");

function renderTrack() {
  const SVG_NS = "http://www.w3.org/2000/svg";
  trackStops.replaceChildren();
  const maxKm = 525;
  const visibleSpots = [];

  CORRIDOR_SPOTS.forEach((s, idx) => {
    const x = 56 + (s.km / maxKm) * 648;
    const isDimmed = railLight === "night" && s.kind === "spot";
    const isTunnel = s.kind === "tunnel";

    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", String(x));
    circle.setAttribute("cy", "110");
    circle.setAttribute("r", s.kind === "spot" ? "7" : "5.5");
    circle.setAttribute("fill", isTunnel ? "#5e6c75" : isDimmed ? "#344048" : "#d49b54");
    circle.setAttribute("stroke", "#0e1113");
    circle.setAttribute("stroke-width", "2");
    trackStops.appendChild(circle);

    const above = idx % 2 === 0;
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", String(x));
    text.setAttribute("y", above ? "80" : "148");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("fill", isDimmed ? "#5d6a72" : "#eef1f2");
    text.setAttribute("font-size", "12");
    text.setAttribute("font-family", "DM Sans, sans-serif");
    text.setAttribute("font-weight", "600");
    text.textContent = s.label;
    trackStops.appendChild(text);

    const sub = document.createElementNS(SVG_NS, "text");
    sub.setAttribute("x", String(x));
    sub.setAttribute("y", above ? "63" : "166");
    sub.setAttribute("text-anchor", "middle");
    sub.setAttribute("fill", isTunnel ? "#98a5ad" : isDimmed ? "#4a565e" : "#d49b54");
    sub.setAttribute("font-size", "11");
    sub.setAttribute("font-family", "JetBrains Mono, monospace");
    sub.textContent = railLight === "night" && s.kind === "spot" ? "Skipped" : s.km + " km";
    trackStops.appendChild(sub);

    if (s.kind === "spot" && !isDimmed) {
      visibleSpots.push(`${s.label}: ${railSide === "left" ? s.leftLit : s.rightLit}`);
    }
  });

  trackSummary.replaceChildren();
  const strong = document.createElement("strong");
  strong.textContent =
    railLight === "night"
      ? "Night stretch skipped automatically."
      : `Best window view (${railSide === "left" ? "Left" : "Right"} · ${
          railLight === "golden" ? "Golden hour" : "Front-lit"
        }): `;
  trackSummary.appendChild(strong);
  const span = document.createElement("span");
  span.textContent =
    railLight === "night"
      ? " Trainify hides dark stretches (altitude < -6°) unless toggled, and uses dead-reckoning through tunnels."
      : visibleSpots.join(" · ");
  trackSummary.appendChild(span);
}

document.querySelectorAll("[data-side]").forEach((btn) => {
  btn.addEventListener("click", () => {
    railSide = btn.dataset.side;
    document.querySelectorAll("[data-side]").forEach((b) => {
      const a = b.dataset.side === railSide;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
    renderTrack();
  });
});

document.querySelectorAll("[data-light]").forEach((btn) => {
  btn.addEventListener("click", () => {
    railLight = btn.dataset.light;
    document.querySelectorAll("[data-light]").forEach((b) => {
      const a = b.dataset.light === railLight;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
    renderTrack();
  });
});
renderTrack();

/* 6. FeeZap Interactive Calculator */
const calcMembers = document.getElementById("calcMembers");
const calcFee = document.getElementById("calcFee");
function updateCalc() {
  const m = Number(calcMembers.value);
  const f = Number(calcFee.value);
  document.getElementById("calcMembersVal").textContent = String(m);
  document.getElementById("calcFeeVal").textContent = formatINR(f);
  document.getElementById("calcTotal").textContent = formatINR(m * f);
  document.getElementById("calcAnnual").textContent = formatINR(m * f * 12);
}
calcMembers.addEventListener("input", updateCalc);
calcFee.addEventListener("input", updateCalc);
updateCalc();

/* 7. Work Index Ledger & Case Study Drawer */
const indexBody = document.getElementById("indexBody");
let activeFilter = "all";

function renderIndex() {
  indexBody.replaceChildren();
  PROJECTS.filter((p) => activeFilter === "all" || p.categoryKey === activeFilter).forEach((p) => {
    const tr = document.createElement("tr");

    const tdName = document.createElement("td");
    const nameBtn = document.createElement("button");
    nameBtn.type = "button";
    nameBtn.className = "row-name-btn";
    nameBtn.textContent = p.name;
    const note = document.createElement("span");
    note.className = "row-note";
    note.textContent = p.shortNote;
    nameBtn.appendChild(note);
    nameBtn.addEventListener("click", () => openCaseDrawer(p.id, nameBtn));
    tdName.appendChild(nameBtn);

    const tdCat = document.createElement("td");
    tdCat.textContent = p.category;
    tdCat.style.color = "var(--ink-muted)";

    const tdStack = document.createElement("td");
    tdStack.textContent = p.stack;
    tdStack.style.color = "var(--ink-muted)";

    const tdStatus = document.createElement("td");
    const status = document.createElement("span");
    status.className = "live-status";
    const dot = document.createElement("span");
    dot.className = "status-dot";
    dot.setAttribute("aria-hidden", "true");
    status.append(dot, document.createTextNode("Live"));
    tdStatus.appendChild(status);

    const tdAct = document.createElement("td");
    tdAct.className = "right-col";
    const link = document.createElement("a");
    link.className = "text-link";
    link.href = p.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Visit";
    tdAct.appendChild(link);

    tr.append(tdName, tdCat, tdStack, tdStatus, tdAct);
    indexBody.appendChild(tr);
  });
}

document.querySelectorAll("#indexFilters [data-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeFilter = btn.dataset.filter;
    document.querySelectorAll("#indexFilters [data-filter]").forEach((b) => {
      const a = b.dataset.filter === activeFilter;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
    renderIndex();
  });
});
renderIndex();

const drawerBackdrop = document.getElementById("drawerBackdrop");
const drawerCat = document.getElementById("drawerCat");
const drawerTitle = document.getElementById("drawerTitle");
const drawerBody = document.getElementById("drawerBody");
const drawerFoot = document.getElementById("drawerFoot");
const drawerClose = document.getElementById("drawerClose");
let lastTrigger = null;

function openCaseDrawer(id, triggerEl) {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) return;
  lastTrigger = triggerEl || document.activeElement;

  drawerCat.textContent = p.category + " · Live product";
  drawerTitle.textContent = p.name;

  drawerBody.replaceChildren();
  const makeBlock = (heading, content, isList = false) => {
    const sec = document.createElement("section");
    const h = document.createElement("h3");
    h.textContent = heading;
    sec.appendChild(h);
    if (isList) {
      const ul = document.createElement("ul");
      content.forEach((line) => {
        const li = document.createElement("li");
        li.textContent = line;
        ul.appendChild(li);
      });
      sec.appendChild(ul);
    } else {
      const para = document.createElement("p");
      para.textContent = content;
      sec.appendChild(para);
    }
    drawerBody.appendChild(sec);
  };

  makeBlock("Overview", p.summary);
  makeBlock("Problem solved", p.problem);
  makeBlock("Architecture", p.architecture, true);
  makeBlock("Key highlights", p.highlights, true);
  makeBlock("Stack", p.stack);

  drawerFoot.replaceChildren();
  const visit = document.createElement("a");
  visit.className = "btn btn-primary";
  visit.href = p.url;
  visit.target = "_blank";
  visit.rel = "noopener noreferrer";
  visit.textContent = "Open " + p.name;
  drawerFoot.appendChild(visit);

  const doneBtn = document.createElement("button");
  doneBtn.type = "button";
  doneBtn.className = "btn btn-outline";
  doneBtn.textContent = "Close notes";
  doneBtn.addEventListener("click", closeCaseDrawer);
  drawerFoot.appendChild(doneBtn);

  drawerBackdrop.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  drawerClose.focus();
}

function closeCaseDrawer() {
  drawerBackdrop.classList.add("hidden");
  document.body.style.overflow = "";
  if (lastTrigger && typeof lastTrigger.focus === "function") {
    lastTrigger.focus();
  }
}

drawerClose.addEventListener("click", closeCaseDrawer);
drawerBackdrop.addEventListener("click", (e) => {
  if (e.target === drawerBackdrop) closeCaseDrawer();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !drawerBackdrop.classList.contains("hidden")) {
    closeCaseDrawer();
  }
});
document.querySelectorAll("[data-open-case]").forEach((btn) => {
  btn.addEventListener("click", () => openCaseDrawer(btn.dataset.openCase, btn));
});

/* 8. Contact Brief Composer */
const briefForm = document.getElementById("briefForm");
const briefFeedback = document.getElementById("briefFeedback");
const emailBriefLink = document.getElementById("emailBriefLink");
const contactHint = document.getElementById("contactHint");

if (PROFILE.email) {
  emailBriefLink.classList.remove("hidden");
  contactHint.textContent =
    "Use the brief form to copy a structured summary or open a pre-filled email draft.";
}

function composeBrief() {
  const name = document.getElementById("briefName").value.trim() || "Someone";
  const kind = document.getElementById("briefKind").value;
  const note = document.getElementById("briefNote").value.trim() || "(No extra notes yet)";
  return `Hi ${PROFILE.name},\n\nName: ${name}\nProject type: ${kind}\nDetails: ${note}\n`;
}

if (PROFILE.email) {
  const syncMail = () => {
    const kind = document.getElementById("briefKind").value;
    emailBriefLink.href =
      `mailto:${encodeURIComponent(PROFILE.email)}?subject=${encodeURIComponent(
        `Project inquiry: ${kind}`
      )}&body=${encodeURIComponent(composeBrief())}`;
  };
  briefForm.addEventListener("input", syncMail);
  syncMail();
}

briefForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = composeBrief();
  try {
    await navigator.clipboard.writeText(text);
    briefFeedback.textContent = "Project brief copied to clipboard.";
  } catch {
    briefFeedback.textContent = "Select and copy your message above (clipboard blocked by browser).";
  }
});
