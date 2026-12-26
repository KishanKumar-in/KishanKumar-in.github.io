/**
 * Kishan Kumar v2.0 Futuristic Feature Suite
 * - Opt-in Web Audio API crystalline micro-synth (muted by default)
 * - Theme polarity toggle (Swiss Gallery Light <-> Obsidian Studio Dark)
 * - Interactive Architecture Constellation SVG graph
 * - Multi-screen plate switchers (RailSetu + SignBridge real screenshots)
 * - Kishan OS interactive terminal modal (~ / button, instant, zero eval/innerHTML)
 * - Smart magnetic cursor pill ([data-cursor]) + 3D spotlight tilt cards
 * - Live IST clock + Scroll-spy nav/dock + Recruiter summary .txt export
 */
import {
  PROFILE,
  PROJECTS,
  ARCH_LAYERS,
  ARCH_NODES,
  ARCH_EDGES,
  buildPlainTextSummary,
  el,
  svgEl,
} from "./data.js";

const REDUCED = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE_POINTER = () =>
  window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* -------------------------------------------------------------------
   1. Opt-In Web Audio Micro-Synth (OFF by default, lazy AudioContext)
------------------------------------------------------------------- */
let audioCtx = null;
let soundEnabled = false;

export function isSoundOn() {
  return soundEnabled;
}

export function playTick(freq = 640, dur = 0.038) {
  if (!soundEnabled || REDUCED()) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + dur);
    gain.gain.setValueAtTime(0.024, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.005);
  } catch {
    /* ignore audio errors */
  }
}

export function initSoundToggle(showToast) {
  const buttons = document.querySelectorAll("[data-toggle-sound]");
  function sync() {
    buttons.forEach((b) => {
      b.setAttribute("aria-pressed", String(soundEnabled));
      const label = b.querySelector(".sound-label");
      if (label) label.textContent = soundEnabled ? "Sound on" : "Sound";
      b.classList.toggle("is-on", soundEnabled);
    });
  }
  buttons.forEach((b) => {
    b.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      sync();
      if (soundEnabled) {
        playTick(720, 0.05);
        showToast("Tactile UI audio enabled");
      } else {
        showToast("UI audio muted");
      }
    });
  });
  sync();
}

/* -------------------------------------------------------------------
   2. Theme Polarity Toggle (Swiss Gallery Light <-> Obsidian Studio)
------------------------------------------------------------------- */
export function initThemeToggle(orbControllers, showToast) {
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const buttons = document.querySelectorAll("[data-toggle-theme]");

  function applyTheme(next, announce = false) {
    const theme = next === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("kk-theme", theme);
    } catch {
      /* ignore storage blocked */
    }
    if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#050608" : "#f4f4f1");
    buttons.forEach((b) => {
      b.setAttribute("aria-pressed", String(theme === "dark"));
      const lbl = b.querySelector(".theme-label");
      if (lbl) lbl.textContent = theme === "dark" ? "Light" : "Dark";
      b.setAttribute("aria-label", theme === "dark" ? "Switch to Swiss light mode" : "Switch to Obsidian dark mode");
    });
    orbControllers.forEach((ctrl) => ctrl?.setDark?.(theme === "dark"));
    if (announce) {
      playTick(theme === "dark" ? 420 : 780, 0.045);
      showToast(theme === "dark" ? "Obsidian Studio mode active" : "Swiss Gallery mode active");
    }
    return theme;
  }

  const initial = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(initial, false);

  buttons.forEach((b) => {
    b.addEventListener("click", () => {
      const curr = document.documentElement.getAttribute("data-theme");
      applyTheme(curr === "dark" ? "light" : "dark", true);
    });
  });

  return applyTheme;
}

/* -------------------------------------------------------------------
   3. Hero Orb Material Switcher (Glass / Chrome / Prism)
------------------------------------------------------------------- */
export function initOrbSwitcher(heroOrb, showToast) {
  const group = document.getElementById("orbSwitcher");
  if (!group || !heroOrb) return () => {};
  const NAMES = ["Iridescent Glass", "Liquid Chrome", "Obsidian Prism"];

  function setMode(modeIdx, announce = false) {
    const idx = Math.max(0, Math.min(2, Number(modeIdx) || 0));
    heroOrb.setMode(idx);
    group.querySelectorAll("button").forEach((b) => {
      const active = Number(b.dataset.orbMode) === idx;
      b.setAttribute("aria-checked", String(active));
      b.setAttribute("tabindex", active ? "0" : "-1");
      b.classList.toggle("active", active);
    });
    if (announce) {
      playTick(540 + idx * 140, 0.042);
      showToast(`Sculpture: ${NAMES[idx]}`);
    }
  }

  const buttons = Array.from(group.querySelectorAll("button"));
  buttons.forEach((b, i) => {
    b.addEventListener("click", () => setMode(Number(b.dataset.orbMode), true));
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const next = (i + 1) % buttons.length;
        setMode(next, true);
        buttons[next].focus();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const next = (i - 1 + buttons.length) % buttons.length;
        setMode(next, true);
        buttons[next].focus();
      }
    });
  });

  return (nameOrIdx) => {
    if (typeof nameOrIdx === "string") {
      const map = { glass: 0, chrome: 1, prism: 2, obsidian: 2 };
      if (nameOrIdx.toLowerCase() in map) {
        setMode(map[nameOrIdx.toLowerCase()], true);
        return true;
      }
      return false;
    }
    setMode(nameOrIdx, true);
    return true;
  };
}

/* -------------------------------------------------------------------
   4. Interactive Multi-Screen Gallery Switchers (RailSetu + SignBridge)
------------------------------------------------------------------- */
export function initPlateGalleries() {
  document.querySelectorAll("[data-gallery-for]").forEach((bar) => {
    const projectId = bar.dataset.galleryFor;
    const project = PROJECTS.find((p) => p.id === projectId);
    const frame = bar.closest(".plate-browser")?.querySelector(".plate-img");
    if (!project?.screens || !frame) return;

    const img = frame.querySelector("img");
    if (!img) return;

    bar.replaceChildren(
      ...project.screens.map((sc, i) =>
        el("button", {
          type: "button",
          class: `screen-tab${i === 0 ? " active" : ""}`,
          "aria-pressed": String(i === 0),
          text: sc.label,
          onClick: () => {
            bar.querySelectorAll("button").forEach((b, bi) => {
              const a = bi === i;
              b.classList.toggle("active", a);
              b.setAttribute("aria-pressed", String(a));
            });
            img.classList.add("swapping");
            setTimeout(() => {
              img.src = sc.src;
              img.alt = sc.alt;
              img.classList.remove("swapping");
            }, 110);
            playTick(680, 0.03);
          },
        })
      )
    );
  });
}

/* -------------------------------------------------------------------
   5. Interactive Architecture Constellation (#constellation)
------------------------------------------------------------------- */
export function initConstellation(openCaseDrawer) {
  const svg = document.getElementById("constellationSvg");
  const info = document.getElementById("constellationInfo");
  if (!svg || !info) return;

  const nodeMap = new Map(ARCH_NODES.map((n) => [n.id, n]));
  const adj = new Map();
  ARCH_NODES.forEach((n) => adj.set(n.id, new Set()));
  ARCH_EDGES.forEach(([a, b]) => {
    adj.get(a)?.add(b);
    adj.get(b)?.add(a);
  });

  let activeId = "kagazflow";

  const layerGroup = svgEl("g", { class: "const-layers", "aria-hidden": "true" });
  ARCH_LAYERS.forEach((l) => {
    const line = svgEl("line", {
      x1: String(l.x),
      y1: "48",
      x2: String(l.x),
      y2: "400",
      stroke: "rgba(255,255,255,0.08)",
      "stroke-dasharray": "4 6",
    });
    const txt = svgEl("text", {
      x: String(l.x),
      y: "32",
      "text-anchor": "middle",
      fill: l.color,
      "font-size": "12",
      "font-family": "JetBrains Mono, monospace",
    });
    txt.textContent = l.label;
    layerGroup.append(line, txt);
  });

  const edgeEls = [];
  const edgeGroup = svgEl("g", { class: "const-edges", "aria-hidden": "true" });
  ARCH_EDGES.forEach(([aId, bId]) => {
    const a = nodeMap.get(aId);
    const b = nodeMap.get(bId);
    if (!a || !b) return;
    const ax = ARCH_LAYERS[a.col].x;
    const bx = ARCH_LAYERS[b.col].x;
    const cx = (ax + bx) * 0.5;
    const d = `M ${ax} ${a.y} C ${cx} ${a.y}, ${cx} ${b.y}, ${bx} ${b.y}`;
    const base = svgEl("path", { d, fill: "none", class: "const-edge", "data-a": aId, "data-b": bId });
    const pulse = svgEl("path", { d, fill: "none", class: "const-pulse", "data-a": aId, "data-b": bId });
    edgeEls.push({ aId, bId, base, pulse });
    edgeGroup.append(base, pulse);
  });

  const nodeEls = new Map();
  const nodeGroup = svgEl("g", { class: "const-nodes" });
  ARCH_NODES.forEach((n) => {
    const x = ARCH_LAYERS[n.col].x;
    const color = ARCH_LAYERS[n.col].color;
    const g = svgEl("g", {
      class: "const-node",
      tabindex: "0",
      role: "button",
      "aria-label": `${n.label}: ${n.desc}`,
      transform: `translate(${x}, ${n.y})`,
      "data-node": n.id,
    });
    g.append(
      svgEl("rect", { x: "-76", y: "-28", width: "152", height: "56", rx: "14", class: "const-box" }),
      svgEl("circle", { cx: "-56", cy: "0", r: "4.5", fill: color })
    );
    const t1 = svgEl("text", { x: "-44", y: "-3", fill: "#f5f5f2", "font-size": "13", "font-weight": "600", "font-family": "Space Grotesk, sans-serif" });
    t1.textContent = n.label;
    const t2 = svgEl("text", { x: "-44", y: "14", fill: "#9ea7b2", "font-size": "10", "font-family": "JetBrains Mono, monospace" });
    t2.textContent = n.sub;
    g.append(t1, t2);

    const activate = () => {
      activeId = n.id;
      update();
      playTick(600 + n.col * 80, 0.028);
    };
    g.addEventListener("mouseenter", activate);
    g.addEventListener("click", activate);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
    nodeEls.set(n.id, g);
    nodeGroup.appendChild(g);
  });

  svg.replaceChildren(layerGroup, edgeGroup, nodeGroup);

  function update() {
    const active = nodeMap.get(activeId);
    const neighbors = adj.get(activeId) || new Set();
    edgeEls.forEach(({ aId, bId, base, pulse }) => {
      const lit = aId === activeId || bId === activeId;
      base.classList.toggle("lit", lit);
      pulse.classList.toggle("lit", lit);
    });
    nodeEls.forEach((g, id) => {
      g.classList.toggle("active", id === activeId);
      g.classList.toggle("neighbor", neighbors.has(id));
      g.classList.toggle("dim", id !== activeId && !neighbors.has(id));
    });

    if (!active) return;
    const proj = PROJECTS.find((p) => p.id === active.id);
    const children = [
      el("div", { class: "const-info-copy" }, [
        el("span", { class: "mono-badge dark-badge", text: ARCH_LAYERS[active.col].label }),
        el("h3", { text: `${active.label} — ${active.sub}` }),
        el("p", { text: active.desc }),
      ]),
    ];
    if (proj) {
      children.push(
        el("button", {
          type: "button",
          class: "pill-btn pill-light pill-sm",
          text: `Inspect ${proj.name} case`,
          onClick: () => openCaseDrawer(proj.id, null),
        })
      );
    }
    info.replaceChildren(...children);
  }

  update();
}

/* -------------------------------------------------------------------
   6. Smart Cursor Pill + 3D Spotlight Tilt Cards
------------------------------------------------------------------- */
export function initSmartCursorAndTilt() {
  if (!FINE_POINTER() || REDUCED()) return;

  const cursorLabel = document.getElementById("reticleLabel");
  const reticle = document.getElementById("reticle");

  document.addEventListener("pointerover", (e) => {
    const target = e.target.closest("[data-cursor]");
    if (cursorLabel && reticle) {
      const label = target?.dataset?.cursor || "";
      cursorLabel.textContent = label;
      reticle.classList.toggle("labeled", Boolean(label));
    }
  });

  // Subtle GPU-composited radial spotlight & ±2.5deg tilt on showcase/vault cards
  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / Math.max(1, r.width);
      const py = (e.clientY - r.top) / Math.max(1, r.height);
      const rx = (0.5 - py) * 3.8;
      const ry = (px - 0.5) * 3.8;
      card.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -2px, 0)`;
      card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}

/* -------------------------------------------------------------------
   7. Recruiter Plain-Text Summary Export (Safe Blob + deferred revoke)
------------------------------------------------------------------- */
export function downloadSummaryFile(showToast) {
  const txt = buildPlainTextSummary();
  const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "kishan-kumar-portfolio-summary.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  playTick(760, 0.045);
  showToast("Downloaded kishan-kumar-portfolio-summary.txt");
}

/* -------------------------------------------------------------------
   8. Kishan OS Interactive Terminal Modal (`~` or button, zero eval!)
------------------------------------------------------------------- */
export function initTerminal({ openCaseDrawer, setTheme, setOrb, showToast, rendererName }) {
  const modal = document.getElementById("termModal");
  const out = document.getElementById("termOutput");
  const form = document.getElementById("termForm");
  const input = document.getElementById("termInput");
  if (!modal || !out || !form || !input) return { open() {}, close() {} };

  let prevFocus = null;

  function print(line, cls = "term-line") {
    out.appendChild(el("div", { class: cls, text: line }));
    out.scrollTop = out.scrollHeight;
  }

  function greet() {
    out.replaceChildren();
    print(`KISHAN OS v2.0 · Static ES Runtime (${rendererName})`, "term-line term-accent");
    print("Type 'help' for verified commands. All data runs locally — zero backend calls.");
    print("────────────────────────────────────────────────────────────────────────────");
  }

  function runCmd(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    print(`$ ${trimmed}`, "term-line term-cmd");
    const [cmdRaw, ...rest] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = rest.join(" ").toLowerCase();

    switch (cmd) {
      case "help":
        print("Commands: whoami | ls | inspect <id> | stack | metrics | links | theme [light|dark] | orb [glass|chrome|prism] | summary | clear | exit");
        break;
      case "whoami":
        print(`${PROFILE.name} — ${PROFILE.role} (${PROFILE.location})`);
        print("Focus: browser-local tools, AI WhatsApp automation, transit software, UPI systems.");
        break;
      case "ls":
      case "projects":
        PROJECTS.forEach((p, i) => print(`0${i + 1}  ${p.id.padEnd(14, " ")} ${p.category.padEnd(20, " ")} ${p.status}`));
        break;
      case "inspect": {
        const p = PROJECTS.find((x) => x.id === arg || x.name.toLowerCase().includes(arg));
        if (!p || !arg) {
          print("Usage: inspect <id>  (e.g. kagazflow, railsetu, signbridge, papertrail)", "term-line term-warn");
        } else {
          print(`Opening case notes for ${p.name}…`, "term-line term-accent");
          close();
          openCaseDrawer(p.id, null);
        }
        break;
      }
      case "stack":
        print("Frontend  : Next.js 16, React 19, TypeScript, Tailwind, WebGL2/GLSL, Canvas2D");
        print("Backend   : Node.js, PostgreSQL/Supabase + PostGIS, Upstash Redis (bom1)");
        print("AI / Sec  : Gemini 3.5 Flash-Lite JSON, PII regex, HMAC-SHA256, CSP");
        print("Offline   : PWAs, IndexedDB packs, GPS dead-reckoning, Android APK");
        break;
      case "metrics":
        print("8         verified public live products");
        print("443       browser-local tools inside Papertrail");
        print("2.57 s    KagazFlow live Gemini Vision JSON latency");
        print("25 / 25   KagazFlow unit & negative security tests passing");
        print("546       SignBridge illustrative gesture dictionary entries");
        break;
      case "links":
        print(`Email     : ${PROFILE.email}`);
        print(`GitHub    : ${PROFILE.github}`);
        print(`LinkedIn  : ${PROFILE.linkedin}`);
        print(`UPI Tip   : ${PROFILE.upiSupport}`);
        break;
      case "theme": {
        const curr = document.documentElement.getAttribute("data-theme");
        const next = arg === "dark" || arg === "light" ? arg : curr === "dark" ? "light" : "dark";
        setTheme(next, true);
        print(`Polarity switched -> ${next}`);
        break;
      }
      case "orb": {
        if (!setOrb(arg || 0)) {
          print("Usage: orb glass | chrome | prism", "term-line term-warn");
        } else {
          print(`Sculpture shader material -> ${arg || "glass"}`);
        }
        break;
      }
      case "summary":
        downloadSummaryFile(showToast);
        print("Exported kishan-kumar-portfolio-summary.txt");
        break;
      case "clear":
        out.replaceChildren();
        break;
      case "exit":
      case "quit":
        close();
        break;
      default:
        print(`Unknown command: '${cmd}'. Type 'help' to list commands.`, "term-line term-warn");
    }
    playTick(520, 0.025);
  }

  function open() {
    if (modal.classList.contains("open")) return;
    prevFocus = document.activeElement;
    if (!out.childElementCount) greet();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    input.value = "";
    input.focus();
  }

  function close() {
    if (!modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    runCmd(input.value);
    input.value = "";
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });

  document.querySelectorAll("[data-open-term]").forEach((b) => b.addEventListener("click", open));
  document.getElementById("termClose")?.addEventListener("click", close);

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (e.key === "`" && !typing && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      if (modal.classList.contains("open")) close();
      else open();
    } else if (e.key === "Escape" && modal.classList.contains("open")) {
      close();
    }
  });

  return { open, close };
}

/* -------------------------------------------------------------------
   9. Live IST Clock + Renderer Telemetry + Scroll-Spy Active Nav
------------------------------------------------------------------- */
export function initTelemetryAndSpy(rendererName) {
  const clockEls = document.querySelectorAll("[data-ist-clock]");
  const fmt = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  function tickClock() {
    const txt = `${fmt.format(new Date())} IST`;
    clockEls.forEach((n) => (n.textContent = txt));
  }
  tickClock();
  setInterval(tickClock, 1000);

  document.querySelectorAll("[data-renderer-badge]").forEach((n) => {
    n.textContent = rendererName;
  });

  // Scroll-spy for desktop top nav links
  const sectionIds = ["work", "architecture", "labs", "capabilities", "index", "contact"];
  const navLinks = Array.from(document.querySelectorAll(".top-nav a"));
  const io = new IntersectionObserver(
    (entries) => {
      const hit = entries.find((en) => en.isIntersecting);
      if (!hit) return;
      navLinks.forEach((a) => {
        a.classList.toggle("spy-active", a.getAttribute("href") === `#${hit.target.id}`);
      });
    },
    { rootMargin: "-32% 0px -58% 0px" }
  );
  sectionIds.forEach((id) => {
    const sec = document.getElementById(id);
    if (sec) io.observe(sec);
  });
}
