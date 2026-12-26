/**
 * Kishan Kumar v3.0 Futuristic Feature Suite
 * - Opt-in Web Audio API crystalline micro-synth (muted by default)
 * - Dual polarity toggle (default Obsidian Studio Dark <-> Swiss Gallery Light)
 * - 4-mode sculpture switcher (Glass / Chrome / Prism / Gyro Knot)
 * - Holographic HUD telemetry overlay (H key / button — live FPS, uMouse, uMode, uScroll)
 * - Fullscreen Gallery Lightbox (click any showcase plate screenshot; arrows / Esc)
 * - Architecture Constellation with Auto-Tour / Pause mode
 * - Kinetic Proximity Letter Wave on split display name (Kishan / Kumar)
 * - Smart magnetic cursor pill + 3D spotlight tilt
 * - Live IST clock, Scroll-spy nav, and plain-text .txt summary export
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
import { SHADER_TELEMETRY } from "./shader.js";

const REDUCED = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE_POINTER = () =>
  window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

let audioCtx = null;
let soundEnabled = false;

export function playTick(freq = 640, dur = 0.036) {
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
  } catch { /* ignore */ }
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
      if (soundEnabled) { playTick(740, 0.048); showToast("Tactile UI audio enabled"); }
      else showToast("UI audio muted");
    });
  });
  sync();
}

export function initThemeToggle(controllers, showToast) {
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const buttons = document.querySelectorAll("[data-toggle-theme]");

  function applyTheme(next, announce = false) {
    const theme = next === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("kk-theme-v3", theme); } catch { /* ignore */ }
    if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#05060b" : "#f4f4f1");
    buttons.forEach((b) => {
      b.setAttribute("aria-pressed", String(theme === "dark"));
      const lbl = b.querySelector(".theme-label");
      if (lbl) lbl.textContent = theme === "dark" ? "Light" : "Dark";
      b.setAttribute("aria-label", theme === "dark" ? "Switch to Swiss light mode" : "Switch to Obsidian dark mode");
    });
    controllers.forEach((ctrl) => ctrl?.setDark?.(theme === "dark"));
    if (announce) {
      playTick(theme === "dark" ? 420 : 780, 0.042);
      showToast(theme === "dark" ? "Obsidian Studio mode active" : "Swiss Gallery Light active");
    }
    return theme;
  }

  applyTheme(document.documentElement.getAttribute("data-theme") || "dark", false);
  buttons.forEach((b) => {
    b.addEventListener("click", () => {
      const curr = document.documentElement.getAttribute("data-theme");
      applyTheme(curr === "dark" ? "light" : "dark", true);
    });
  });
  return applyTheme;
}

export function initOrbSwitcher(heroOrb, showToast) {
  const group = document.getElementById("orbSwitcher");
  if (!group || !heroOrb) return () => false;
  const NAMES = ["Iridescent Glass", "Liquid Mercury", "Obsidian Prism", "Gyro Torus Core"];

  function setMode(modeIdx, announce = false) {
    const idx = Math.max(0, Math.min(3, Number(modeIdx) || 0));
    heroOrb.setMode(idx);
    group.querySelectorAll("button").forEach((b) => {
      const active = Number(b.dataset.orbMode) === idx;
      b.setAttribute("aria-checked", String(active));
      b.setAttribute("tabindex", active ? "0" : "-1");
      b.classList.toggle("active", active);
    });
    if (announce) {
      playTick(520 + idx * 115, 0.04);
      showToast(`Sculpture: ${NAMES[idx]}`);
    }
  }

  const buttons = Array.from(group.querySelectorAll("button"));
  buttons.forEach((b, i) => {
    b.addEventListener("click", () => setMode(Number(b.dataset.orbMode), true));
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); const n = (i + 1) % buttons.length; setMode(n, true); buttons[n].focus(); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); const n = (i - 1 + buttons.length) % buttons.length; setMode(n, true); buttons[n].focus(); }
    });
  });

  return (nameOrIdx) => {
    if (typeof nameOrIdx === "string") {
      const map = { glass: 0, chrome: 1, mercury: 1, prism: 2, obsidian: 2, gyro: 3, knot: 3 };
      if (nameOrIdx.toLowerCase() in map) { setMode(map[nameOrIdx.toLowerCase()], true); return true; }
      return false;
    }
    setMode(nameOrIdx, true);
    return true;
  };
}

/* Holographic Engineering HUD Overlay (`H` key or button) */
export function initHudOverlay(showToast) {
  const hud = document.getElementById("hudOverlay");
  const btns = document.querySelectorAll("[data-toggle-hud]");
  if (!hud) return () => {};
  let active = false;
  let timer = null;
  const MODE_NAMES = ["Glass", "Mercury", "Prism", "Gyro"];

  const fFps = document.getElementById("hudFps");
  const fMode = document.getElementById("hudMode");
  const fMouse = document.getElementById("hudMouse");
  const fScroll = document.getElementById("hudScroll");
  const fView = document.getElementById("hudViewport");
  const fEng = document.getElementById("hudEngine");

  function update() {
    if (fFps) fFps.textContent = `${SHADER_TELEMETRY.fps} fps`;
    if (fMode) fMode.textContent = `${SHADER_TELEMETRY.mode} (${MODE_NAMES[SHADER_TELEMETRY.mode] || "Glass"})`;
    if (fMouse) fMouse.textContent = `${SHADER_TELEMETRY.mx.toFixed(2)}, ${SHADER_TELEMETRY.my.toFixed(2)}`;
    if (fScroll) fScroll.textContent = `${Math.round(SHADER_TELEMETRY.scroll * 100)}%`;
    if (fView) fView.textContent = `${window.innerWidth}×${window.innerHeight}`;
    if (fEng) fEng.textContent = SHADER_TELEMETRY.renderer;
  }

  function setHud(next, announce = false) {
    active = Boolean(next);
    hud.classList.toggle("open", active);
    hud.setAttribute("aria-hidden", String(!active));
    document.body.classList.toggle("hud-grid-on", active);
    btns.forEach((b) => {
      b.setAttribute("aria-pressed", String(active));
      b.classList.toggle("is-on", active);
    });
    if (active) { update(); timer = setInterval(update, 220); }
    else if (timer) { clearInterval(timer); timer = null; }
    if (announce) {
      playTick(active ? 820 : 460, 0.038);
      showToast(active ? "Telemetry HUD online (press H to hide)" : "Telemetry HUD hidden");
    }
  }

  btns.forEach((b) => b.addEventListener("click", () => setHud(!active, true)));
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key.toLowerCase() === "h" && !e.metaKey && !e.ctrlKey && !e.altKey) setHud(!active, true);
  });
  return setHud;
}

/* Kinetic Proximity Letter Wave on Kishan / Kumar */
export function initKineticName() {
  if (REDUCED()) return;
  document.querySelectorAll(".hero-split-word").forEach((wordEl) => {
    const text = wordEl.textContent || "";
    const chars = Array.from(text).map((ch) =>
      el("span", { class: "k-char", "aria-hidden": "true", text: ch })
    );
    wordEl.setAttribute("aria-label", text);
    wordEl.replaceChildren(...chars);
  });

  if (!FINE_POINTER()) return;
  const charEls = Array.from(document.querySelectorAll(".k-char"));
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      for (const ch of charEls) {
        const r = ch.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width * 0.5);
        const dy = e.clientY - (r.top + r.height * 0.5);
        const dist = Math.hypot(dx, dy);
        if (dist < 170) {
          const pull = (1 - dist / 170);
          ch.style.transform = `translate3d(0, ${(-pull * 11).toFixed(1)}px, 0)`;
          ch.style.opacity = (0.72 + pull * 0.28).toFixed(2);
        } else {
          ch.style.transform = "";
          ch.style.opacity = "";
        }
      }
    },
    { passive: true }
  );
}

/* Fullscreen Gallery Lightbox (keyboard arrows + Esc) */
export function initLightbox() {
  const modal = document.getElementById("lightboxModal");
  const img = document.getElementById("lightboxImg");
  const cap = document.getElementById("lightboxCap");
  const count = document.getElementById("lightboxCount");
  if (!modal || !img || !cap || !count) return { open() {} };

  let slides = [];
  let idx = 0;
  let prevFocus = null;

  function render() {
    const s = slides[idx];
    if (!s) return;
    img.src = s.src;
    img.alt = s.alt;
    cap.textContent = s.label ? `${s.title} — ${s.label}` : s.title;
    count.textContent = `${idx + 1} / ${slides.length}`;
  }
  function open(list, startIdx = 0) {
    slides = list;
    idx = Math.max(0, Math.min(list.length - 1, startIdx));
    prevFocus = document.activeElement;
    render();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.getElementById("lightboxClose")?.focus();
    playTick(700, 0.03);
  }
  function close() {
    if (!modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
  }
  function step(delta) {
    if (slides.length < 2) return;
    idx = (idx + delta + slides.length) % slides.length;
    render();
    playTick(620, 0.025);
  }

  document.getElementById("lightboxClose")?.addEventListener("click", close);
  document.getElementById("lightboxPrev")?.addEventListener("click", () => step(-1));
  document.getElementById("lightboxNext")?.addEventListener("click", () => step(1));
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.addEventListener("keydown", (e) => {
    if (!modal.classList.contains("open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
  });

  // Wire all showcase plate images to open fullscreen Lightbox
  document.querySelectorAll(".plate-img img").forEach((imgEl) => {
    imgEl.parentElement?.classList.add("zoomable");
    imgEl.parentElement?.addEventListener("click", () => {
      const card = imgEl.closest(".plate");
      const title = card?.querySelector("h3")?.textContent || "Preview";
      const galleryBar = card?.querySelector("[data-gallery-for]");
      const pid = galleryBar?.dataset?.galleryFor;
      const proj = PROJECTS.find((p) => p.id === pid);
      if (proj?.screens) {
        const currentIdx = Math.max(0, proj.screens.findIndex((s) => imgEl.getAttribute("src")?.endsWith(s.src.replace("./", ""))));
        open(proj.screens.map((s) => ({ ...s, title: proj.name })), currentIdx);
      } else {
        open([{ src: imgEl.getAttribute("src") || "", alt: imgEl.alt, title, label: "" }], 0);
      }
    });
  });
  return { open, close };
}

export function initPlateGalleries() {
  document.querySelectorAll("[data-gallery-for]").forEach((bar) => {
    const project = PROJECTS.find((p) => p.id === bar.dataset.galleryFor);
    const img = bar.closest(".plate-browser")?.querySelector(".plate-img img");
    if (!project?.screens || !img) return;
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
            setTimeout(() => { img.src = sc.src; img.alt = sc.alt; img.classList.remove("swapping"); }, 110);
            playTick(680, 0.028);
          },
        })
      )
    );
  });
}

/* Interactive Architecture Constellation with Auto-Tour */
export function initConstellation(openCaseDrawer) {
  const svg = document.getElementById("constellationSvg");
  const info = document.getElementById("constellationInfo");
  const tourBtn = document.getElementById("constellationTourBtn");
  if (!svg || !info) return;

  const nodeMap = new Map(ARCH_NODES.map((n) => [n.id, n]));
  const adj = new Map();
  ARCH_NODES.forEach((n) => adj.set(n.id, new Set()));
  ARCH_EDGES.forEach(([a, b]) => { adj.get(a)?.add(b); adj.get(b)?.add(a); });

  let activeId = "kagazflow";
  let tourTimer = null;
  let tourIdx = ARCH_NODES.findIndex((n) => n.id === activeId);

  const layerGroup = svgEl("g", { class: "const-layers", "aria-hidden": "true" });
  ARCH_LAYERS.forEach((l) => {
    const line = svgEl("line", { x1: String(l.x), y1: "48", x2: String(l.x), y2: "400", stroke: "rgba(255,255,255,0.08)", "stroke-dasharray": "4 6" });
    const txt = svgEl("text", { x: String(l.x), y: "32", "text-anchor": "middle", fill: l.color, "font-size": "12", "font-family": "JetBrains Mono, monospace" });
    txt.textContent = l.label;
    layerGroup.append(line, txt);
  });

  const edgeEls = [];
  const edgeGroup = svgEl("g", { class: "const-edges", "aria-hidden": "true" });
  ARCH_EDGES.forEach(([aId, bId]) => {
    const a = nodeMap.get(aId), b = nodeMap.get(bId);
    if (!a || !b) return;
    const ax = ARCH_LAYERS[a.col].x, bx = ARCH_LAYERS[b.col].x, cx = (ax + bx) * 0.5;
    const d = `M ${ax} ${a.y} C ${cx} ${a.y}, ${cx} ${b.y}, ${bx} ${b.y}`;
    const base = svgEl("path", { d, fill: "none", class: "const-edge" });
    const pulse = svgEl("path", { d, fill: "none", class: "const-pulse" });
    edgeEls.push({ aId, bId, base, pulse });
    edgeGroup.append(base, pulse);
  });

  const nodeEls = new Map();
  const nodeGroup = svgEl("g", { class: "const-nodes" });
  ARCH_NODES.forEach((n) => {
    const x = ARCH_LAYERS[n.col].x, color = ARCH_LAYERS[n.col].color;
    const g = svgEl("g", { class: "const-node", tabindex: "0", role: "button", "aria-label": `${n.label}: ${n.desc}`, transform: `translate(${x}, ${n.y})` });
    g.append(svgEl("rect", { x: "-76", y: "-28", width: "152", height: "56", rx: "14", class: "const-box" }), svgEl("circle", { cx: "-56", cy: "0", r: "4.5", fill: color }));
    const t1 = svgEl("text", { x: "-44", y: "-3", fill: "#f5f5f2", "font-size": "13", "font-weight": "600", "font-family": "Space Grotesk, sans-serif" });
    t1.textContent = n.label;
    const t2 = svgEl("text", { x: "-44", y: "14", fill: "#9ea7b2", "font-size": "10", "font-family": "JetBrains Mono, monospace" });
    t2.textContent = n.sub;
    g.append(t1, t2);
    const pick = () => { stopTour(); activeId = n.id; update(); playTick(600 + n.col * 80, 0.028); };
    g.addEventListener("mouseenter", pick);
    g.addEventListener("click", pick);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    nodeEls.set(n.id, g);
    nodeGroup.appendChild(g);
  });
  svg.replaceChildren(layerGroup, edgeGroup, nodeGroup);

  function stopTour() {
    if (tourTimer) { clearInterval(tourTimer); tourTimer = null; }
    if (tourBtn) { tourBtn.textContent = "Auto-tour"; tourBtn.setAttribute("aria-pressed", "false"); }
  }
  tourBtn?.addEventListener("click", () => {
    if (tourTimer) { stopTour(); return; }
    tourBtn.textContent = "Pause tour";
    tourBtn.setAttribute("aria-pressed", "true");
    tourTimer = setInterval(() => {
      tourIdx = (tourIdx + 1) % ARCH_NODES.length;
      activeId = ARCH_NODES[tourIdx].id;
      update();
    }, 1800);
  });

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
    const nodes = [
      el("div", { class: "const-info-copy" }, [
        el("span", { class: "mono-badge dark-badge", text: ARCH_LAYERS[active.col].label }),
        el("h3", { text: `${active.label} — ${active.sub}` }),
        el("p", { text: active.desc }),
      ]),
    ];
    if (proj) nodes.push(el("button", { type: "button", class: "pill-btn pill-light pill-sm", text: `Inspect ${proj.name} case`, onClick: () => openCaseDrawer(proj.id, null) }));
    info.replaceChildren(...nodes);
  }
  update();
}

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
  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / Math.max(1, r.width);
      const py = (e.clientY - r.top) / Math.max(1, r.height);
      card.style.transform = `perspective(1100px) rotateX(${((0.5 - py) * 3.8).toFixed(2)}deg) rotateY(${((px - 0.5) * 3.8).toFixed(2)}deg) translate3d(0, -2px, 0)`;
      card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    });
    card.addEventListener("pointerleave", () => { card.style.transform = ""; });
  });
}

export function downloadSummaryFile(showToast) {
  const blob = new Blob([buildPlainTextSummary()], { type: "text/plain;charset=utf-8" });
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

export function initTerminal({ openCaseDrawer, setTheme, setOrb, setHud, showToast, rendererName }) {
  const modal = document.getElementById("termModal");
  const out = document.getElementById("termOutput");
  const form = document.getElementById("termForm");
  const input = document.getElementById("termInput");
  if (!modal || !out || !form || !input) return { open() {}, close() {} };
  let prevFocus = null;
  const print = (line, cls = "term-line") => { out.appendChild(el("div", { class: cls, text: line })); out.scrollTop = out.scrollHeight; };

  function greet() {
    out.replaceChildren();
    print(`KISHAN OS v3.0 · Spatial Runtime (${rendererName})`, "term-line term-accent");
    print("Type 'help' for commands. Try 'orb gyro', 'hud on', or 'inspect kagazflow'.");
    print("─────────────────────────────────────────────────────────────────────────");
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
        print("whoami | ls | inspect <id> | stack | metrics | links | theme [dark|light] | orb [glass|chrome|prism|gyro] | hud [on|off] | summary | clear | exit");
        break;
      case "whoami":
        print(`${PROFILE.name} — ${PROFILE.role} (${PROFILE.location})`);
        break;
      case "ls": case "projects":
        PROJECTS.forEach((p, i) => print(`0${i + 1}  ${p.id.padEnd(14, " ")} ${p.category.padEnd(20, " ")} ${p.status}`));
        break;
      case "inspect": {
        const p = PROJECTS.find((x) => x.id === arg || x.name.toLowerCase().includes(arg));
        if (!p || !arg) print("Usage: inspect <id>", "term-line term-warn");
        else { print(`Opening ${p.name}…`, "term-line term-accent"); close(); openCaseDrawer(p.id, null); }
        break;
      }
      case "stack":
        print("Frontend : Next.js 16, React 19, TypeScript, WebGL2/GLSL, Canvas2D");
        print("Backend  : Node.js, PostgreSQL/Supabase + PostGIS, Upstash Redis (bom1)");
        print("AI / Sec : Gemini 3.5 Flash-Lite, Laplacian CV, PII regex, HMAC-SHA256, CSP");
        break;
      case "metrics":
        print("8 live products · 443 local tools · 2.57 s JSON latency · 25/25 security tests · 546 gesture cues");
        break;
      case "links":
        print(`Email: ${PROFILE.email}\nGitHub: ${PROFILE.github}\nLinkedIn: ${PROFILE.linkedin}\nUPI: ${PROFILE.upiSupport}`);
        break;
      case "theme": {
        const curr = document.documentElement.getAttribute("data-theme");
        const next = arg === "dark" || arg === "light" ? arg : curr === "dark" ? "light" : "dark";
        setTheme(next, true);
        print(`Polarity -> ${next}`);
        break;
      }
      case "orb":
        if (!setOrb(arg || 0)) print("Usage: orb glass | chrome | prism | gyro", "term-line term-warn");
        else print(`Sculpture -> ${arg || "glass"}`);
        break;
      case "hud": {
        const next = arg === "on" ? true : arg === "off" ? false : !document.body.classList.contains("hud-grid-on");
        setHud(next, true);
        print(`Telemetry HUD -> ${next ? "ON" : "OFF"}`);
        break;
      }
      case "summary":
        downloadSummaryFile(showToast);
        print("Exported kishan-kumar-portfolio-summary.txt");
        break;
      case "clear": out.replaceChildren(); break;
      case "exit": case "quit": close(); break;
      default: print(`Unknown command: '${cmd}'. Type 'help'.`, "term-line term-warn");
    }
    playTick(540, 0.025);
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
  form.addEventListener("submit", (e) => { e.preventDefault(); runCmd(input.value); input.value = ""; });
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.querySelectorAll("[data-open-term]").forEach((b) => b.addEventListener("click", open));
  document.getElementById("termClose")?.addEventListener("click", close);
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if ((tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") && e.key !== "Escape") return;
    if (e.key === "`" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); modal.classList.contains("open") ? close() : open(); }
    else if (e.key === "Escape" && modal.classList.contains("open")) close();
  });
  return { open, close };
}

export function initTelemetryAndSpy(rendererName) {
  const clockEls = document.querySelectorAll("[data-ist-clock]");
  const fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const tickClock = () => { const t = `${fmt.format(new Date())} IST`; clockEls.forEach((n) => (n.textContent = t)); };
  tickClock(); setInterval(tickClock, 1000);
  document.querySelectorAll("[data-renderer-badge]").forEach((n) => (n.textContent = rendererName));
  const ids = ["work", "architecture", "labs", "capabilities", "index", "contact"];
  const links = Array.from(document.querySelectorAll(".top-nav a"));
  const io = new IntersectionObserver((en) => {
    const hit = en.find((x) => x.isIntersecting);
    if (!hit) return;
    links.forEach((a) => a.classList.toggle("spy-active", a.getAttribute("href") === `#${hit.target.id}`));
  }, { rootMargin: "-32% 0px -58% 0px" });
  ids.forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}
