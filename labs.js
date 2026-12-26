/**
 * All 8 verified interactive product mini-labs (v2.0).
 * Upgraded with:
 * - REAL live browser-local Papertrail micro-utility (Words, Slug, UTF-8 Base64, Web Crypto SHA-256)
 * - KagazFlow 4-scenario interactive gate simulator (Clean PAN, Blur, Encrypted PDF, Spoofed SVG)
 * Pure DOM constructors (el / svgEl) — zero HTML string sinks.
 */
import {
  el,
  svgEl,
  PAPERTRAIL_CATS,
  KAGAZFLOW_PIPELINE,
  KAGAZFLOW_CASES,
  CORRIDOR_SPOTS,
  RAILSETU_SCENARIOS,
  SIGNBRIDGE_SAMPLES,
  YOUPI_STAGES,
} from "./data.js";
import { playTick } from "./features.js";

const formatINR = (n) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

function makeLabLink(label, href) {
  return el(
    "a",
    { class: "lab-ext-link", href, target: "_blank", rel: "noopener noreferrer" },
    [label, el("span", { "aria-hidden": "true", text: " ↗" })]
  );
}

/* UTF-8 safe Base64 (never throws InvalidCharacterError or stack overflow!) */
function encodeBase64Utf8(str) {
  try {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  } catch {
    return "Unable to encode";
  }
}

function toSlug(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
}

async function sha256Hex(str) {
  if (!window.crypto?.subtle) return "Web Crypto unavailable in this context";
  const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* 1. Papertrail — 443 browser-local tools + REAL working micro-utility */
function renderPapertrailLab(host) {
  let activeIdx = 0;
  const maxCount = Math.max(...PAPERTRAIL_CATS.map((c) => c.count));

  const list = el("div", { class: "lab-pt-list", role: "group", "aria-label": "Papertrail categories" });
  const detail = el("div", { class: "lab-pt-detail", "aria-live": "polite" });

  // Live zero-upload text micro-tool proving Papertrail's local philosophy
  const utilInput = el("input", {
    type: "text",
    id: "ptLiveInput",
    class: "lab-inline-input",
    value: "Kishan Kumar · Zero uploads",
    placeholder: "Type text to hash, encode & slug locally…",
    autocomplete: "off",
    spellcheck: "false",
  });
  const wordsOut = el("code", { class: "tabular" });
  const slugOut = el("code");
  const b64Out = el("code");
  const shaOut = el("code", { class: "truncate-code" });
  const copyBtn = el("button", {
    type: "button",
    class: "seg-pill",
    text: "Copy SHA-256",
    onClick: async () => {
      try {
        await navigator.clipboard.writeText(shaOut.textContent || "");
        copyBtn.textContent = "Copied!";
        playTick(760, 0.035);
        setTimeout(() => (copyBtn.textContent = "Copy SHA-256"), 1400);
      } catch {
        copyBtn.textContent = "Select hash";
      }
    },
  });

  let hashSeq = 0;
  async function updateTool() {
    const val = utilInput.value;
    const words = val.trim() ? val.trim().split(/\s+/).length : 0;
    wordsOut.textContent = `${words} words · ${val.length} chars`;
    slugOut.textContent = toSlug(val) || "—";
    b64Out.textContent = val ? encodeBase64Utf8(val).slice(0, 32) + (encodeBase64Utf8(val).length > 32 ? "…" : "") : "—";
    const mySeq = ++hashSeq;
    const hex = await sha256Hex(val);
    if (mySeq === hashSeq) shaOut.textContent = hex;
  }
  utilInput.addEventListener("input", updateTool);
  updateTool();

  function updateDetail() {
    const cat = PAPERTRAIL_CATS[activeIdx];
    list.querySelectorAll("button").forEach((b, i) => {
      const active = i === activeIdx;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    detail.replaceChildren(
      el("div", { class: "lab-pt-head" }, [
        el("h4", { text: cat.name }),
        el("span", { class: "mono-badge", text: `${cat.count} tools` }),
      ]),
      el("p", { class: "lab-body-copy", text: cat.desc }),
      el("div", { class: "lab-bar-track", "aria-hidden": "true" }, [
        el("span", { class: "lab-bar-fill", style: { width: `${Math.max(8, Math.round((cat.count / maxCount) * 100))}%` } }),
      ]),
      el("ul", { class: "lab-chip-list" }, cat.samples.map((s) => el("li", { text: s }))),
      el("div", { class: "lab-mini-tool" }, [
        el("div", { class: "lab-pt-head" }, [
          el("label", { class: "meta-k", for: "ptLiveInput", text: "Live browser-local desk (runs via Web Crypto, 0 network calls)" }),
          copyBtn,
        ]),
        utilInput,
        el("div", { class: "lab-tool-grid" }, [
          el("div", {}, [el("span", { class: "meta-k", text: "Metrics" }), wordsOut]),
          el("div", {}, [el("span", { class: "meta-k", text: "URL Slug" }), slugOut]),
          el("div", {}, [el("span", { class: "meta-k", text: "UTF-8 Base64" }), b64Out]),
          el("div", { class: "span-all" }, [el("span", { class: "meta-k", text: "SHA-256" }), shaOut]),
        ]),
      ]),
      el("div", { class: "lab-foot-row" }, [
        el("span", { class: "lab-hint", text: "Zero accounts · Nothing uploaded" }),
        makeLabLink("Open Papertrail", "https://papertrail-three.vercel.app"),
      ])
    );
  }

  PAPERTRAIL_CATS.forEach((cat, i) => {
    list.appendChild(
      el(
        "button",
        {
          type: "button",
          class: "lab-pt-btn",
          "aria-pressed": String(i === 0),
          onClick: () => {
            activeIdx = i;
            updateDetail();
            playTick(580, 0.024);
          },
        },
        [el("span", { text: cat.name }), el("span", { class: "tabular", text: String(cat.count) })]
      )
    );
  });

  updateDetail();
  host.replaceChildren(el("div", { class: "lab-pt-grid" }, [list, detail]));
}

/* 2. KagazFlow — 4-Scenario Gate Simulator + 6-Stage Pipeline */
function renderKagazFlowLab(host) {
  let caseIdx = 0;
  let stepIdx = 2;
  const caseBar = el("div", { class: "seg-row", role: "group", "aria-label": "Test document scenario" });
  const steps = el("div", { class: "lab-pipe-steps", role: "group", "aria-label": "KagazFlow verification stages" });
  const verdictBox = el("div", { class: "lab-verdict-bar", "aria-live": "polite" });
  const readout = el("div", { class: "lab-pipe-readout", "aria-live": "polite" });

  function update() {
    const scenario = KAGAZFLOW_CASES[caseIdx];
    const s = KAGAZFLOW_PIPELINE[stepIdx];
    caseBar.querySelectorAll("button").forEach((b, i) => {
      const a = i === caseIdx;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });

    verdictBox.className = `lab-verdict-bar v-${scenario.verdict.toLowerCase().split(" ")[0]}`;
    verdictBox.replaceChildren(
      el("strong", { class: "tabular", text: scenario.verdict }),
      el("span", { text: scenario.summary })
    );

    steps.replaceChildren(
      ...KAGAZFLOW_PIPELINE.map((st, i) => {
        const status = scenario.steps[i];
        return el(
          "button",
          {
            type: "button",
            class: `lab-pipe-btn st-${status}${i === stepIdx ? " active" : ""}`,
            "aria-pressed": String(i === stepIdx),
            onClick: () => {
              stepIdx = i;
              update();
              playTick(620 + i * 35, 0.025);
            },
          },
          [
            el("div", { class: "lab-pipe-top" }, [
              el("span", { class: "lab-pipe-idx tabular", text: `0${i + 1}` }),
              el("span", { class: `gate-dot d-${status}`, text: status.toUpperCase() }),
            ]),
            el("span", { class: "lab-pipe-name", text: st.label }),
            el("code", { text: scenario.notes[i] }),
          ]
        );
      })
    );

    readout.replaceChildren(
      el("div", { class: "lab-pt-head" }, [
        el("h4", { text: s.title }),
        el("span", { class: "mono-badge", text: s.metric }),
      ]),
      el("p", { class: "lab-body-copy", text: s.body }),
      el("div", { class: "lab-metrics-strip" }, [
        el("div", {}, [el("span", { class: "meta-k", text: "Vision latency" }), el("strong", { class: "tabular", text: "2.57 s" })]),
        el("div", {}, [el("span", { class: "meta-k", text: "Region" }), el("strong", { class: "tabular", text: "bom1 (Mumbai)" })]),
        el("div", {}, [el("span", { class: "meta-k", text: "Security suite" }), el("strong", { class: "tabular", text: "25 / 25 passing" })]),
      ]),
      el("div", { class: "lab-foot-row" }, [
        el("span", { class: "demo-pill", text: "Simulated gate walkthrough" }),
        makeLabLink("Open KagazFlow", "https://kagazflow.vercel.app"),
      ])
    );
  }

  KAGAZFLOW_CASES.forEach((sc, i) => {
    caseBar.appendChild(
      el("button", {
        type: "button",
        class: "seg-pill",
        text: sc.label,
        onClick: () => {
          caseIdx = i;
          stepIdx = sc.steps.findIndex((x) => x === "block" || x === "warn");
          if (stepIdx < 0) stepIdx = 2;
          update();
          playTick(sc.verdict === "PASS" ? 740 : 420, 0.038);
        },
      })
    );
  });

  function computeLaplacianVariance(canvas, mode) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = mode === "lowlight" ? "#1e232c" : "#f4f6f8";
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    if (mode === "blur") ctx.filter = "blur(3.6px)";
    else if (mode === "lowlight") ctx.filter = "brightness(0.45) contrast(0.75)";
    ctx.fillStyle = mode === "lowlight" ? "#6c7684" : "#111827";
    ctx.fillRect(14, 14, w - 28, 12);
    ctx.font = "bold 18px monospace";
    ctx.fillText("PAN · SAMPLE CARD", 16, 48);
    ctx.font = "12px monospace";
    ctx.fillText("HOLDER: DEMO ONLY", 16, 68);
    ctx.fillText("ID: XXXXX0000X", 16, 86);
    ctx.restore();

    const data = ctx.getImageData(0, 0, w, h).data;
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      gray[i] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
    }
    let sum = 0, sumSq = 0, n = 0;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const c = y * w + x;
        const lap = -4 * gray[c] + gray[c - 1] + gray[c + 1] + gray[c - w] + gray[c + w];
        sum += lap; sumSq += lap * lap; n++;
      }
    }
    const mean = sum / Math.max(1, n);
    return Math.round(sumSq / Math.max(1, n) - mean * mean);
  }

  const cvCanvas = el("canvas", { width: "220", height: "100", class: "cv-canvas", "aria-label": "Synthetic sample frame for browser Laplacian blur variance test" });
  const cvScore = el("strong", { class: "tabular" });
  const cvBar = el("div", { class: "seg-row", role: "group", "aria-label": "Laplacian CV sample" });
  let cvMode = "sharp";
  function refreshCV() {
    cvBar.querySelectorAll("button").forEach((b) => { const a = b.dataset.cv === cvMode; b.classList.toggle("active", a); b.setAttribute("aria-pressed", String(a)); });
    const score = computeLaplacianVariance(cvCanvas, cvMode);
    const label = score > 300 ? "Sharp (Pass)" : "Blurry (Ask retake)";
    cvScore.textContent = `Laplacian variance: ${score} — ${label}`;
  }
  [["sharp", "Sharp frame"], ["blur", "Motion blur"], ["lowlight", "Low contrast"]].forEach(([m, lbl]) => {
    cvBar.appendChild(el("button", { type: "button", class: "seg-pill", dataset: { cv: m }, text: lbl, onClick: () => { cvMode = m; refreshCV(); playTick(m === "sharp" ? 740 : 440, 0.03); } }));
  });
  refreshCV();

  update();
  host.replaceChildren(
    el("div", { class: "lab-pipe-wrap" }, [
      caseBar,
      verdictBox,
      steps,
      el("div", { class: "cv-box" }, [
        cvCanvas,
        el("div", { class: "cv-meta" }, [
          el("span", { class: "meta-k", text: "Live browser-side Laplacian variance CV (real 3×3 convolution on canvas)" }),
          cvScore,
          cvBar,
        ]),
      ]),
      readout,
    ])
  );
}

/* 3. Trainify — seat-aware SVG corridor simulator */
function renderTrainifyLab(host) {
  let side = "left";
  let light = "golden";

  const sideGroup = el("div", { class: "seg-row", role: "group", "aria-label": "Coach window side" });
  const lightGroup = el("div", { class: "seg-row", role: "group", "aria-label": "Solar lighting" });
  const svgWrap = el("div", { class: "lab-svg-shell" });
  const summary = el("div", { class: "lab-summary-line", "aria-live": "polite" });

  let trainKm = 185;
  let playing = false;
  let trainTimer = null;
  const playBtn = el("button", {
    type: "button",
    class: "seg-pill",
    text: "Run live train",
    onClick: () => {
      playing = !playing;
      playBtn.textContent = playing ? "Pause train" : "Run live train";
      playBtn.classList.toggle("active", playing);
      if (playing) {
        trainTimer = setInterval(() => {
          trainKm = (trainKm + 5) % 526;
          svgWrap.replaceChildren(buildTrackSvg());
        }, 90);
      } else if (trainTimer) {
        clearInterval(trainTimer);
        trainTimer = null;
      }
      playTick(680, 0.03);
    },
  });

  function buildTrackSvg() {
    const svg = svgEl("svg", {
      viewBox: "0 0 720 190",
      role: "img",
      "aria-label": `Mandovi Express sample scenic corridor showing ${side} window view in ${light} lighting`,
      class: "lab-track-svg",
    });

    svg.appendChild(svgEl("rect", { x: "0", y: "0", width: "720", height: "190", rx: "14", fill: "#0b0d11" }));
    svg.appendChild(svgEl("line", { x1: "54", y1: "96", x2: "666", y2: "96", stroke: "#3b424c", "stroke-width": "3.5", "stroke-linecap": "round" }));
    svg.appendChild(
      svgEl("line", {
        x1: "54", y1: "96", x2: "666", y2: "96",
        stroke: light === "night" ? "#4b5563" : "#d9e6ff",
        "stroke-width": "2", "stroke-dasharray": "7 7",
        "stroke-opacity": light === "night" ? "0.45" : "0.85",
      })
    );

    CORRIDOR_SPOTS.forEach((s, idx) => {
      const x = 54 + (s.km / 525) * 612;
      const dimmed = light === "night" && s.kind === "spot";
      const isTunnel = s.kind === "tunnel";
      const above = idx % 2 === 0;

      svg.appendChild(
        svgEl("circle", {
          cx: String(x), cy: "96", r: s.kind === "spot" ? "7" : "5",
          fill: isTunnel ? "#6c7682" : dimmed ? "#2d333b" : "#f5f5f2",
          stroke: "#0b0d11", "stroke-width": "2",
        })
      );
      const t = svgEl("text", { x: String(x), y: above ? "68" : "130", "text-anchor": "middle", fill: dimmed ? "#5d6672" : "#f5f5f2", "font-size": "12", "font-family": "Inter, sans-serif", "font-weight": "600" });
      t.textContent = s.label;
      svg.appendChild(t);
      const sub = svgEl("text", { x: String(x), y: above ? "50" : "148", "text-anchor": "middle", fill: dimmed ? "#474f5a" : isTunnel ? "#9ea7b2" : "#c7dcff", "font-size": "10.5", "font-family": "JetBrains Mono, monospace" });
      sub.textContent = light === "night" && s.kind === "spot" ? "Skipped" : `${s.km} km`;
      svg.appendChild(sub);
    });
    const tx = 54 + (trainKm / 525) * 612;
    svg.appendChild(svgEl("circle", { cx: String(tx), cy: "96", r: "11", fill: "rgba(147,197,253,0.28)" }));
    svg.appendChild(svgEl("circle", { cx: String(tx), cy: "96", r: "4.5", fill: "#93c5fd", stroke: "#0b0d11", "stroke-width": "1.5" }));
    const kmTag = svgEl("text", { x: String(tx), y: "26", "text-anchor": "middle", fill: "#93c5fd", "font-size": "10", "font-family": "JetBrains Mono, monospace" });
    kmTag.textContent = `● ${trainKm} km`;
    svg.appendChild(kmTag);
    return svg;
  }

  function update() {
    sideGroup.querySelectorAll("button").forEach((b) => {
      const a = b.dataset.side === side;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
    lightGroup.querySelectorAll("button").forEach((b) => {
      const a = b.dataset.light === light;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
    svgWrap.replaceChildren(buildTrackSvg());
    if (light === "night") {
      summary.replaceChildren(el("strong", { text: "Night stretch skipped automatically. " }), "Dark segments (altitude < −6°) hide unless toggled; tunnels switch to GPS dead-reckoning.");
    } else {
      const picks = CORRIDOR_SPOTS.filter((s) => s.kind === "spot").map((s) => `${s.label}: ${side === "left" ? s.leftLit : s.rightLit}`);
      summary.replaceChildren(el("strong", { text: `${side === "left" ? "Left" : "Right"} window · ${light === "golden" ? "Golden hour" : "Front-lit"}: ` }), picks.join(" · "));
    }
  }

  [["left", "Left window"], ["right", "Right window"]].forEach(([val, lbl]) => {
    sideGroup.appendChild(el("button", { type: "button", class: "seg-pill", dataset: { side: val }, text: lbl, onClick: () => { side = val; update(); playTick(640, 0.025); } }));
  });
  [["golden", "Golden hour"], ["front", "Front-lit"], ["night", "Night skip"]].forEach(([val, lbl]) => {
    lightGroup.appendChild(el("button", { type: "button", class: "seg-pill", dataset: { light: val }, text: lbl, onClick: () => { light = val; update(); playTick(560, 0.025); } }));
  });

  update();
  host.replaceChildren(el("div", { class: "lab-trainify-wrap" }, [
    el("div", { class: "lab-controls-bar" }, [sideGroup, lightGroup, playBtn]),
    svgWrap, summary,
    el("div", { class: "lab-foot-row" }, [el("span", { class: "demo-pill", text: "Illustrative corridor strip (Mandovi Express sample)" }), makeLabLink("Open Trainify", "https://trainify-umber.vercel.app")]),
  ]));
}

/* 4. RailSetu Live */
function renderRailSetuLab(host) {
  let idx = 0;
  const switcher = el("div", { class: "seg-row", role: "group", "aria-label": "Sample waitlist route" });
  const body = el("div", { class: "lab-rs-body", "aria-live": "polite" });

  function update() {
    const sc = RAILSETU_SCENARIOS[idx];
    switcher.querySelectorAll("button").forEach((b, i) => {
      const a = i === idx;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
    body.replaceChildren(
      el("div", { class: "lab-rs-compare" }, [
        el("div", { class: "lab-rs-card muted" }, [
          el("span", { class: "meta-k", text: "Direct booking" }),
          el("strong", { class: "lab-rs-big", text: sc.directWaitlist }),
          el("p", { text: sc.directFare }),
          el("div", { class: "lab-bar-track" }, [el("span", { class: "lab-bar-fill dim", style: { width: `${sc.oddsDirect}%` } })]),
          el("span", { class: "lab-hint tabular", text: `Illustrative heuristic: ${sc.oddsDirect}%` }),
        ]),
        el("div", { class: "lab-rs-card featured" }, [
          el("span", { class: "meta-k", text: `Alternate · ${sc.altStation}` }),
          el("strong", { class: "lab-rs-big", text: sc.altWaitlist }),
          el("p", { text: sc.splitFare }),
          el("div", { class: "lab-bar-track" }, [el("span", { class: "lab-bar-fill", style: { width: `${sc.oddsAlt}%` } })]),
          el("span", { class: "lab-hint tabular", text: `Illustrative heuristic: ${sc.oddsAlt}%` }),
        ]),
      ]),
      el("p", { class: "lab-body-copy", text: sc.layoverNote }),
      el("div", { class: "lab-foot-row" }, [el("span", { class: "demo-pill", text: "Demo data only — not live IRCTC" }), makeLabLink("Open RailSetu Live", "https://railsetu-live.vercel.app")])
    );
  }

  RAILSETU_SCENARIOS.forEach((sc, i) => {
    switcher.appendChild(el("button", { type: "button", class: "seg-pill", text: sc.label, onClick: () => { idx = i; update(); playTick(620, 0.025); } }));
  });
  update();
  host.replaceChildren(el("div", { class: "lab-stack" }, [switcher, body]));
}

/* 5. SignBridge Live */
function renderSignBridgeLab(host) {
  let sampleIdx = 0;
  let lang = "en";
  const controls = el("div", { class: "lab-controls-bar" });
  const sampleGroup = el("div", { class: "seg-row", role: "group", "aria-label": "Sample lecture line" });
  const langGroup = el("div", { class: "seg-row", role: "group", "aria-label": "Caption language" });
  const stage = el("div", { class: "lab-sb-stage", "aria-live": "polite" });

  function update() {
    const s = SIGNBRIDGE_SAMPLES[sampleIdx];
    sampleGroup.querySelectorAll("button").forEach((b, i) => { const a = i === sampleIdx; b.classList.toggle("active", a); b.setAttribute("aria-pressed", String(a)); });
    langGroup.querySelectorAll("button").forEach((b) => { const a = b.dataset.lang === lang; b.classList.toggle("active", a); b.setAttribute("aria-pressed", String(a)); });
    stage.replaceChildren(
      el("div", { class: "lab-sb-caption", lang: lang === "hi" ? "hi" : "en" }, [
        el("span", { class: "meta-k", text: lang === "hi" ? "Shared caption · हिन्दी" : "Shared caption · English" }),
        el("p", { class: "lab-sb-quote", text: lang === "hi" ? s.hi : s.en }),
      ]),
      el("div", { class: "lab-sb-gloss" }, [el("span", { class: "meta-k", text: "Illustrative gesture sequence (546-entry cue dictionary)" }), el("code", { text: s.cue })]),
      el("div", { class: "lab-sb-qa" }, [el("span", { class: "meta-k", text: `Student asked: “${s.q}”` }), el("p", { text: s.answer })]),
      el("div", { class: "lab-foot-row" }, [el("span", { class: "demo-pill", text: "Illustrative only — not ISL translation" }), makeLabLink("Open SignBridge Live", "https://signbridge-live-xi.vercel.app")])
    );
  }

  ["Lesson: Chlorophyll", "Lesson: Water cycle"].forEach((lbl, i) => {
    sampleGroup.appendChild(el("button", { type: "button", class: "seg-pill", text: lbl, onClick: () => { sampleIdx = i; update(); playTick(620, 0.025); } }));
  });
  [["en", "English"], ["hi", "हिन्दी"]].forEach(([code, lbl]) => {
    langGroup.appendChild(el("button", { type: "button", class: "seg-pill", dataset: { lang: code }, text: lbl, onClick: () => { lang = code; update(); playTick(700, 0.025); } }));
  });
  controls.append(sampleGroup, langGroup);
  update();
  host.replaceChildren(el("div", { class: "lab-stack" }, [controls, stage]));
}

/* 6. FeeZap */
function renderFeeZapLab(host) {
  let members = 120;
  let fee = 1500;
  const membersVal = el("strong", { class: "tabular" });
  const feeVal = el("strong", { class: "tabular" });
  const monthlyOut = el("strong", { class: "lab-big-num tabular" });
  const annualOut = el("strong", { class: "lab-big-num tabular" });

  function update() {
    membersVal.textContent = String(members);
    feeVal.textContent = formatINR(fee);
    monthlyOut.textContent = formatINR(members * fee);
    annualOut.textContent = formatINR(members * fee * 12);
  }
  const mInput = el("input", { type: "range", id: "labFeeMembers", min: "20", max: "500", step: "10", value: String(members), onInput: (e) => { members = Number(e.target.value); update(); } });
  const fInput = el("input", { type: "range", id: "labFeeAmount", min: "500", max: "8000", step: "250", value: String(fee), onInput: (e) => { fee = Number(e.target.value); update(); } });
  update();
  host.replaceChildren(el("div", { class: "lab-stack" }, [
    el("div", { class: "lab-sliders" }, [
      el("label", { class: "lab-slider-field", for: "labFeeMembers" }, [el("span", { class: "lab-slider-top" }, [el("span", { text: "Active members" }), membersVal]), mInput]),
      el("label", { class: "lab-slider-field", for: "labFeeAmount" }, [el("span", { class: "lab-slider-top" }, [el("span", { text: "Monthly fee" }), feeVal]), fInput]),
    ]),
    el("div", { class: "lab-metrics-strip large" }, [
      el("div", {}, [el("span", { class: "meta-k", text: "Monthly tracked" }), monthlyOut]),
      el("div", {}, [el("span", { class: "meta-k", text: "Annual tracked" }), annualOut]),
      el("div", {}, [el("span", { class: "meta-k", text: "Surfaces" }), el("strong", { text: "Owner + Member PWA + APK" })]),
    ]),
    el("div", { class: "lab-foot-row" }, [el("span", { class: "demo-pill", text: "Illustrative calculator only" }), makeLabLink("Open FeeZap", "https://feezap.130-210-42-252.sslip.io/")]),
  ]));
}

/* 7. RideIt */
function renderRideItLab(host) {
  const ALLOWED = new Set(["cuchd.in", "cumail.in"]);
  const result = el("div", { class: "lab-gate-result", "aria-live": "polite" });
  const input = el("input", { type: "email", id: "labRideEmail", placeholder: "student@cuchd.in…", autocomplete: "off", spellcheck: "false", value: "ananya@cuchd.in" });

  function check() {
    const val = input.value.trim().toLowerCase();
    const parts = val.split("@");
    const domain = parts.length === 2 ? parts[1] : "";
    const ok = parts.length === 2 && parts[0].length > 0 && ALLOWED.has(domain);
    result.className = `lab-gate-result ${ok ? "pass" : "block"}`;
    result.replaceChildren(
      el("strong", { text: ok ? "Allowed — verified campus domain" : "Blocked — external domain rejected" }),
      el("p", { text: ok ? `Domain @${domain} matches RideIt's student allowlist.` : "Only @cuchd.in and @cumail.in university emails can create an account." })
    );
  }
  input.addEventListener("input", check);
  check();
  host.replaceChildren(el("div", { class: "lab-stack" }, [
    el("label", { class: "lab-text-label", for: "labRideEmail", text: "Test an email against RideIt’s domain gate" }),
    el("div", { class: "lab-gate-row" }, [
      input,
      el("button", { type: "button", class: "seg-pill", text: "Try gmail.com", onClick: () => { input.value = "guest@gmail.com"; check(); playTick(420, 0.03); } }),
      el("button", { type: "button", class: "seg-pill", text: "Try cumail.in", onClick: () => { input.value = "dev@cumail.in"; check(); playTick(740, 0.03); } }),
    ]),
    result,
    el("div", { class: "lab-foot-row" }, [el("span", { class: "lab-hint", text: "Runs locally in this preview — nothing is submitted." }), makeLabLink("Open RideIt", "https://ride-it-mauve.vercel.app")]),
  ]));
}

/* 8. YouPI-PG Support */
function renderYouPiLab(host) {
  const flow = el("ol", { class: "lab-youpi-flow" }, YOUPI_STAGES.map((st) => el("li", { class: "lab-youpi-step" }, [
    el("div", { class: "lab-pt-head" }, [el("span", { class: "lab-pipe-idx tabular", text: `0${st.step}` }), el("span", { class: "mono-badge", text: st.tag })]),
    el("h4", { text: st.title }),
    el("p", { text: st.detail }),
  ])));
  host.replaceChildren(el("div", { class: "lab-stack" }, [flow, el("div", { class: "lab-foot-row" }, [el("span", { class: "lab-hint", text: "Zero keys or payee UPI IDs stored in GitHub Pages." }), makeLabLink("Open Support Page", "https://kishankumar-in.github.io/support/")])]));
}

export const LAB_ITEMS = Object.freeze([
  { id: "papertrail", num: "01", title: "Papertrail", subtitle: "443 tools + live SHA-256", render: renderPapertrailLab },
  { id: "kagazflow", num: "02", title: "KagazFlow", subtitle: "4-scenario gate simulator", render: renderKagazFlowLab },
  { id: "trainify", num: "03", title: "Trainify", subtitle: "Seat-aware corridor SVG", render: renderTrainifyLab },
  { id: "railsetu", num: "04", title: "RailSetu Live", subtitle: "Waitlist & split demo", render: renderRailSetuLab },
  { id: "signbridge", num: "05", title: "SignBridge Live", subtitle: "EN/HI live captions", render: renderSignBridgeLab },
  { id: "feezap", num: "06", title: "FeeZap", subtitle: "INR fee estimator", render: renderFeeZapLab },
  { id: "rideit", num: "07", title: "RideIt", subtitle: "Campus domain gate", render: renderRideItLab },
  { id: "youpi", num: "08", title: "YouPI-PG Support", subtitle: "Zero-secret webhook flow", render: renderYouPiLab },
]);
