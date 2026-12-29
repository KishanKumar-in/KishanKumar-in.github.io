/**
 * Kishan Kumar v3.0 Futuristic Feature Suite
 * - Opt-in Web Audio API crystalline micro-synth (muted by default)
 * - Soft Light Palette switcher (Pearl | Sage | Sky | Blush — zero dark themes!)
 * - Real-time WebGL2 3D Engine controls (Geometry, PBR Material, Colour Grading, sliders, toggles, water ripple)
 * - Compact top-center Telemetry HUD strip (H key / button — live engine telemetry)
 * - Fullscreen Gallery Lightbox (click any showcase plate screenshot; arrows / Esc)
 * - Architecture Constellation with Auto-Tour / Pause mode
 * - Kinetic Proximity Letter Wave on split display name (Kishan / Kumar)
 * - Smart magnetic cursor pill + 3D spotlight tilt
 * - Live IST clock, Scroll-spy nav, and plain-text .txt summary export
 */
import {
  PROFILE,
  PROJECTS,
  SERVICES,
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

const PALETTES = {
  pearl: { label: "Pearl", themeColor: "#FCFCFA" },
  sage: { label: "Sage", themeColor: "#F5F8F6" },
  sky: { label: "Sky", themeColor: "#F3F7FC" },
  blush: { label: "Blush", themeColor: "#FBF5F7" },
};

export function initPaletteSwitcher(controllers, showToast) {
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const buttons = Array.from(document.querySelectorAll("[data-palette-btn]"));

  function applyPalette(next, announce = false) {
    const key = String(next || "").toLowerCase();
    const palette = key in PALETTES ? key : "pearl";
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.setAttribute("data-palette", palette);
    try {
      localStorage.setItem("kk-palette-v4", palette);
      localStorage.removeItem("kk-theme-v3");
    } catch { /* ignore */ }
    if (metaTheme) metaTheme.setAttribute("content", PALETTES[palette].themeColor);
    buttons.forEach((b) => {
      const active = b.dataset.paletteBtn === palette;
      b.setAttribute("aria-checked", String(active));
      b.classList.toggle("active", active);
      if (b.closest("#paletteSwitcher")) b.setAttribute("tabindex", active ? "0" : "-1");
    });
    controllers.forEach((ctrl) => {
      ctrl?.setDark?.(false);
      ctrl?.setPaletteTint?.(palette);
    });
    if (announce) {
      playTick(680 + Object.keys(PALETTES).indexOf(palette) * 65, 0.036);
      showToast(`${PALETTES[palette].label} soft light palette active`);
    }
    return palette;
  }

  const initial = document.documentElement.getAttribute("data-palette") || "pearl";
  applyPalette(initial, false);

  buttons.forEach((b) => {
    b.addEventListener("click", () => applyPalette(b.dataset.paletteBtn, true));
  });

  const headerGroup = document.getElementById("paletteSwitcher");
  if (headerGroup) {
    const hBtns = Array.from(headerGroup.querySelectorAll("[data-palette-btn]"));
    hBtns.forEach((b, i) => {
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const n = hBtns[(i + 1) % hBtns.length];
          applyPalette(n.dataset.paletteBtn, true);
          n.focus();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const p = hBtns[(i - 1 + hBtns.length) % hBtns.length];
          applyPalette(p.dataset.paletteBtn, true);
          p.focus();
        }
      });
    });
  }

  return applyPalette;
}

const MAT_DEFAULTS = {
  titanium: { metalness: 0.96, roughness: 0.16 },
  glass: { metalness: 0.12, roughness: 0.06 },
  obsidian: { metalness: 0.55, roughness: 0.11 },
  copper: { metalness: 0.96, roughness: 0.22 },
};
const ENGINE_DEFAULTS = {
  bloom: 0.22,
  exposure: 1.02,
  waveHeight: 0.68,
  chroma: 0.18,
  shadows: true,
  particles: true,
};
const GEO_LABELS = { knot: "Knot", crystal: "Crystal", gyro: "Gyro" };
const MAT_LABELS = { titanium: "Titanium", glass: "Glass", obsidian: "Obsidian", copper: "Copper" };
const GRADE_LABELS = { cobalt: "Cobalt", tealAmber: "Teal/Amber", noir: "Noir", prism: "Prism", pearl: "Pearl" };
const QUALITY_LABELS = { auto: "Auto", ultra: "Ultra", balanced: "Balanced", lite: "Lite" };

export function applyQualityTierUi(tier, mode) {
  const safeTier = tier === "lite" || tier === "balanced" ? tier : "ultra";
  document.documentElement.setAttribute("data-perf", safeTier);
  const tierLabel = QUALITY_LABELS[safeTier] || "Ultra";
  const badgeText = mode === "auto" ? `Auto · ${tierLabel}` : tierLabel;
  document.querySelectorAll("[data-quality-badge]").forEach((n) => {
    n.textContent = badgeText;
    n.setAttribute("data-tier", safeTier);
  });
}

function wireRadioGroup(container, attr, onPick) {
  if (!container) return () => {};
  const buttons = Array.from(container.querySelectorAll(`button[${attr}]`));
  function sync(value) {
    buttons.forEach((b) => {
      const active = b.getAttribute(attr) === value;
      b.setAttribute("aria-checked", String(active));
      b.setAttribute("tabindex", active ? "0" : "-1");
      b.classList.toggle("active", active);
    });
  }
  buttons.forEach((b, i) => {
    b.addEventListener("click", () => onPick(b.getAttribute(attr), true));
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const next = buttons[(i + 1) % buttons.length];
        onPick(next.getAttribute(attr), true);
        next.focus();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const prev = buttons[(i - 1 + buttons.length) % buttons.length];
        onPick(prev.getAttribute(attr), true);
        prev.focus();
      }
    });
  });
  return sync;
}

export function initEngineControls(engine, showToast) {
  const geoGroup = document.getElementById("engGeoGroup");
  const matGroup = document.getElementById("engMatGroup");
  const gradeGroup = document.getElementById("engGradeGroup");
  const qualityGroup = document.getElementById("engQualityGroup");
  const drawer = document.getElementById("engineLabDrawer");
  const labTriggers = document.querySelectorAll("[data-toggle-engine-lab]");
  const resetBtn = document.getElementById("engResetBtn");
  const heroSurface = document.getElementById("heroSurface");
  const swShadows = document.getElementById("engToggleShadows");
  const swParticles = document.getElementById("engToggleParticles");

  const statInst = document.getElementById("engStatInstances");
  const statPts = document.getElementById("engStatParticles");
  const statDraws = document.getElementById("engStatDraws");
  const statFps = document.getElementById("engStatFps");
  const statHdr = document.getElementById("engStatHdr");

  const sliderKeys = ["metalness", "roughness", "bloom", "exposure", "waveHeight", "chroma"];
  const sliders = Object.fromEntries(
    sliderKeys.map((k) => [k, document.querySelector(`[data-eng-param="${k}"]`)])
  );
  const outputs = {
    metalness: document.getElementById("engMetalnessOut"),
    roughness: document.getElementById("engRoughnessOut"),
    bloom: document.getElementById("engBloomOut"),
    exposure: document.getElementById("engExposureOut"),
    waveHeight: document.getElementById("engWaveHeightOut"),
    chroma: document.getElementById("engChromaOut"),
  };

  let currGeo = "knot";
  let currMat = "titanium";
  let currGrade = "pearl";
  let currQuality = "auto";
  let shadowsOn = true;
  let particlesOn = true;
  let labOpen = false;
  let statsTimer = null;

  const setSliderUi = (key, val) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return;
    if (sliders[key]) sliders[key].value = String(num);
    if (outputs[key]) outputs[key].textContent = num.toFixed(2);
  };

  const setSwitchUi = (btn, on) => {
    if (!btn) return;
    btn.setAttribute("aria-checked", String(on));
    btn.classList.toggle("is-on", on);
  };

  function updateStats() {
    const t = engine?.getTelemetry?.();
    if (!t) return;
    if (statInst) statInst.textContent = String(t.instances ?? 128);
    if (statPts) statPts.textContent = Number(t.particles ?? 2000).toLocaleString("en-US");
    if (statDraws) statDraws.textContent = String(t.drawCalls ?? "—");
    if (statFps) statFps.textContent = String(t.fps ?? 60);
    if (statHdr) statHdr.textContent = t.hdr ? "HDR" : (t.renderer === "Canvas2D" ? "2D" : "LDR");
    if (t.effectiveQuality) applyQualityTierUi(t.effectiveQuality, t.qualityMode || currQuality);
  }

  function setQuality(mode, announce = false) {
    const key = String(mode || "").toLowerCase();
    if (!(key in QUALITY_LABELS)) return false;
    currQuality = key;
    syncQuality(key);
    engine?.setQuality?.(key);
    const t = engine?.getTelemetry?.();
    const eff = t?.effectiveQuality || (key === "auto" ? (document.documentElement.getAttribute("data-perf") || "ultra") : key);
    applyQualityTierUi(eff, key);
    if (typeof t?.shadows === "boolean") { shadowsOn = t.shadows; setSwitchUi(swShadows, shadowsOn); }
    if (announce) {
      playTick(key === "lite" ? 490 : key === "ultra" ? 780 : 620, 0.034);
      showToast(key === "auto" ? `Quality: Auto (${QUALITY_LABELS[eff] || eff})` : `Quality: ${QUALITY_LABELS[key]}`);
    }
    updateStats();
    return true;
  }

  function setGeometry(name, announce = false) {
    const key = String(name || "").toLowerCase();
    const alias = key === "torus" || key === "torusknot" ? "knot" : key;
    if (!(alias in GEO_LABELS)) return false;
    currGeo = alias;
    syncGeo(alias);
    engine?.setGeometry?.(alias);
    if (announce) {
      playTick(540 + Object.keys(GEO_LABELS).indexOf(alias) * 110, 0.036);
      showToast(`Geometry: ${GEO_LABELS[alias]}`);
    }
    updateStats();
    return true;
  }

  function setMaterial(name, announce = false) {
    const key = String(name || "").toLowerCase();
    const alias = key === "chrome" || key === "mercury" ? "titanium" : key;
    if (!(alias in MAT_LABELS)) return false;
    currMat = alias;
    syncMat(alias);
    engine?.setMaterial?.(alias);
    const matDefaults = MAT_DEFAULTS[alias];
    if (matDefaults) {
      setSliderUi("metalness", matDefaults.metalness);
      setSliderUi("roughness", matDefaults.roughness);
      engine?.setParams?.({ metalness: matDefaults.metalness, roughness: matDefaults.roughness });
    }
    if (announce) {
      playTick(620 + Object.keys(MAT_LABELS).indexOf(alias) * 70, 0.036);
      showToast(`Material: ${MAT_LABELS[alias]}`);
    }
    updateStats();
    return true;
  }

  function setGrade(name, announce = false) {
    const raw = String(name || "").trim();
    const lower = raw.toLowerCase();
    const matched = Object.keys(GRADE_LABELS).find((g) => g.toLowerCase() === lower || (lower === "teal-amber" || lower === "teal" ? g === "tealAmber" : false));
    if (!matched) return false;
    currGrade = matched;
    syncGrade(matched);
    engine?.setGrade?.(matched);
    if (announce) {
      playTick(700, 0.034);
      showToast(`Grade: ${GRADE_LABELS[matched]}`);
    }
    updateStats();
    return true;
  }

  function setLabOpen(next, announce = false) {
    labOpen = Boolean(next);
    if (drawer) {
      drawer.classList.toggle("open", labOpen);
      drawer.setAttribute("aria-hidden", String(!labOpen));
    }
    labTriggers.forEach((b) => {
      b.setAttribute("aria-expanded", String(labOpen));
      b.classList.toggle("is-on", labOpen);
    });
    if (labOpen) {
      updateStats();
      if (!statsTimer) statsTimer = setInterval(updateStats, 260);
    } else if (statsTimer) {
      clearInterval(statsTimer);
      statsTimer = null;
    }
    if (announce) {
      playTick(labOpen ? 760 : 480, 0.034);
      showToast(labOpen ? "3D Engine Lab opened" : "3D Engine Lab closed");
    }
  }

  function resetParams() {
    const matDef = MAT_DEFAULTS[currMat] || MAT_DEFAULTS.titanium;
    const next = { ...ENGINE_DEFAULTS, ...matDef };
    shadowsOn = true;
    particlesOn = true;
    Object.entries(next).forEach(([k, v]) => { if (k in sliders) setSliderUi(k, v); });
    setSwitchUi(swShadows, true);
    setSwitchUi(swParticles, true);
    engine?.setParams?.(next);
    updateStats();
    playTick(580, 0.032);
    showToast("Engine optical defaults restored");
  }

  function syncFromTelemetry() {
    const t = engine?.getTelemetry?.();
    if (!t) return;
    const geo = t.mode in GEO_LABELS ? t.mode : currGeo;
    const mat = t.material in MAT_LABELS ? t.material : currMat;
    const gr = t.grade in GRADE_LABELS ? t.grade : currGrade;
    const qm = t.qualityMode in QUALITY_LABELS ? t.qualityMode : currQuality;
    currGeo = geo;
    currMat = mat;
    currGrade = gr;
    currQuality = qm;
    syncGeo(geo);
    syncMat(mat);
    syncGrade(gr);
    syncQuality(qm);
    if (t.effectiveQuality) applyQualityTierUi(t.effectiveQuality, qm);
    if (typeof t.shadows === "boolean") { shadowsOn = t.shadows; setSwitchUi(swShadows, shadowsOn); }
    updateStats();
  }

  const syncGeo = wireRadioGroup(geoGroup, "data-eng-geo", setGeometry);
  const syncMat = wireRadioGroup(matGroup, "data-eng-mat", setMaterial);
  const syncGrade = wireRadioGroup(gradeGroup, "data-eng-grade", setGrade);
  const syncQuality = wireRadioGroup(qualityGroup, "data-eng-quality", setQuality);

  labTriggers.forEach((b) => b.addEventListener("click", () => setLabOpen(!labOpen, false)));
  resetBtn?.addEventListener("click", resetParams);

  sliderKeys.forEach((key) => {
    const input = sliders[key];
    if (!input) return;
    input.addEventListener("input", () => {
      const val = Number(input.value);
      if (outputs[key]) outputs[key].textContent = val.toFixed(2);
      engine?.setParams?.({ [key]: val });
    });
  });

  swShadows?.addEventListener("click", () => {
    shadowsOn = !shadowsOn;
    setSwitchUi(swShadows, shadowsOn);
    engine?.setParams?.({ shadows: shadowsOn });
    playTick(shadowsOn ? 690 : 450, 0.028);
    updateStats();
  });

  swParticles?.addEventListener("click", () => {
    particlesOn = !particlesOn;
    setSwitchUi(swParticles, particlesOn);
    engine?.setParams?.({ particles: particlesOn });
    playTick(particlesOn ? 720 : 430, 0.028);
    updateStats();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !labOpen) return;
    if (
      document.getElementById("cmdPalette")?.classList.contains("open") ||
      document.getElementById("termModal")?.classList.contains("open") ||
      document.getElementById("drawerBackdrop")?.classList.contains("open") ||
      document.getElementById("lightboxModal")?.classList.contains("open")
    ) return;
    setLabOpen(false, false);
  });

  // Click open hero space to send real radial ripples across the Gerstner water plane (skip drags > 4px!)
  let rippleDownX = 0;
  let rippleDownY = 0;
  let ripplePointerDown = false;
  heroSurface?.addEventListener("pointerdown", (e) => {
    ripplePointerDown = false;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest("a, button, input, select, textarea, label, summary, .engine-pill-bar, .v5-cam-bar, .v5-status-pill, .engine-lab-drawer, .hud-overlay, .hero-vault, .hero-cta-row, .hero-telemetry, .hero-disciplines, .hero-pitch")) {
      return;
    }
    ripplePointerDown = true;
    rippleDownX = e.clientX;
    rippleDownY = e.clientY;
  });
  window.addEventListener("pointerup", (e) => {
    if (!ripplePointerDown) return;
    ripplePointerDown = false;
    if (Math.hypot(e.clientX - rippleDownX, e.clientY - rippleDownY) > 4) return;
    const r = heroSurface.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const normX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const normY = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    engine?.triggerRipple?.(normX, normY);
    playTick(320, 0.03);
  });
  window.addEventListener("pointercancel", () => { ripplePointerDown = false; });

  syncFromTelemetry();
  return { setGeometry, setMaterial, setGrade, setQuality, setLabOpen, resetParams, syncFromTelemetry };
}

/* Compact Top-Center Telemetry HUD Strip (`H` key or button) */
export function initHudOverlay(showToast, getTelemetry) {
  const hud = document.getElementById("hudOverlay");
  const btns = document.querySelectorAll("[data-toggle-hud]");
  if (!hud) return () => {};
  let active = false;
  let timer = null;

  const fFps = document.getElementById("hudFps");
  const fEng = document.getElementById("hudEngine");
  const fGeo = document.getElementById("hudGeo");
  const fMat = document.getElementById("hudMat");
  const fGrade = document.getElementById("hudGrade");
  const fDraws = document.getElementById("hudDraws");
  const fMouse = document.getElementById("hudMouse");
  const fScroll = document.getElementById("hudScroll");

  function update() {
    const t = getTelemetry?.();
    if (t) {
      if (fFps) fFps.textContent = String(t.fps ?? 60);
      if (fEng) fEng.textContent = t.renderer || (t.hdr ? "WebGL2-HDR" : "WebGL2");
      if (fGeo) fGeo.textContent = GEO_LABELS[t.mode] || String(t.mode || "Knot");
      if (fMat) fMat.textContent = MAT_LABELS[t.material] || String(t.material || "Titanium");
      if (fGrade) fGrade.textContent = GRADE_LABELS[t.grade] || String(t.grade || "Cobalt");
      if (fDraws) fDraws.textContent = String(t.drawCalls ?? "—");
      if (fMouse) fMouse.textContent = `${Number(t.mx ?? 0).toFixed(2)}, ${Number(t.my ?? 0).toFixed(2)}`;
      if (fScroll) fScroll.textContent = `${Math.round(Number(t.scroll ?? 0) * 100)}%`;
      return;
    }
    if (fFps) fFps.textContent = String(SHADER_TELEMETRY.fps);
    if (fEng) fEng.textContent = SHADER_TELEMETRY.renderer;
    if (fMouse) fMouse.textContent = `${SHADER_TELEMETRY.mx.toFixed(2)}, ${SHADER_TELEMETRY.my.toFixed(2)}`;
    if (fScroll) fScroll.textContent = `${Math.round(SHADER_TELEMETRY.scroll * 100)}%`;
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
    const line = svgEl("line", { x1: String(l.x), y1: "48", x2: String(l.x), y2: "400", stroke: "rgba(28,35,48,0.12)", "stroke-dasharray": "4 6" });
    const txt = svgEl("text", { x: String(l.x), y: "32", "text-anchor": "middle", fill: "#3B4A62", "font-size": "12", "font-weight": "600", "font-family": "JetBrains Mono, monospace" });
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

  const LIGHT_LAYER_DOTS = ["#4F6FA8", "#3D8070", "#7D62A8", "#B06D7E"];
  const nodeEls = new Map();
  const nodeGroup = svgEl("g", { class: "const-nodes" });
  ARCH_NODES.forEach((n) => {
    const x = ARCH_LAYERS[n.col].x, color = LIGHT_LAYER_DOTS[n.col] || "#4F6FA8";
    const g = svgEl("g", { class: "const-node", tabindex: "0", role: "button", "aria-label": `${n.label}: ${n.desc}`, transform: `translate(${x}, ${n.y})` });
    g.append(svgEl("rect", { x: "-76", y: "-28", width: "152", height: "56", rx: "14", class: "const-box" }), svgEl("circle", { cx: "-56", cy: "0", r: "4.5", fill: color }));
    const t1 = svgEl("text", { x: "-44", y: "-3", fill: "#1C2330", "font-size": "13", "font-weight": "600", "font-family": "Space Grotesk, sans-serif" });
    t1.textContent = n.label;
    const t2 = svgEl("text", { x: "-44", y: "14", fill: "#515B6A", "font-size": "10", "font-family": "JetBrains Mono, monospace" });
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

export function initTerminal({ openCaseDrawer, setPalette, engineControls, setHud, triggerRipple, v5, showToast, rendererName }) {
  const modal = document.getElementById("termModal");
  const out = document.getElementById("termOutput");
  const form = document.getElementById("termForm");
  const input = document.getElementById("termInput");
  if (!modal || !out || !form || !input) return { open() {}, close() {} };
  let prevFocus = null;
  const print = (line, cls = "term-line") => { out.appendChild(el("div", { class: cls, text: line })); out.scrollTop = out.scrollHeight; };

  function greet() {
    out.replaceChildren();
    print(`KISHAN OS v3.1 · Real-Time 3D Engine (${rendererName})`, "term-line term-accent");
    print("Type 'help' for commands. Try 'geo crystal', 'mat copper', 'grade tealAmber', or 'lab on'.");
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
        print("whoami | services | ls | inspect <id> | stack | metrics | links | palette [pearl|sage|sky|blush] | cam [hero|aerial|macro|horizon] | geo [knot|crystal|gyro] | mat [titanium|glass|obsidian|copper] | grade [pearl|cobalt|tealAmber|noir|prism] | quality [auto|ultra|balanced|lite] | lab [on|off] | ripple | share | spark | ambient | hud [on|off] | summary | clear | exit");
        break;
      case "whoami":
        print(`${PROFILE.legalLine} — ${PROFILE.role} (${PROFILE.location})`);
        break;
      case "services": case "pricing":
        SERVICES.forEach((s) => print(`${s.index}  ${s.title.padEnd(32, " ")} ${s.price} (${s.milestone})`));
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
        print("Frontend : Next.js 16, React 19, TypeScript, WebGL2 PBR/HDR, Canvas2D");
        print("Backend  : Node.js, PostgreSQL/Supabase + PostGIS, Upstash Redis (bom1)");
        print("AI / Sec : Gemini 3.5 Flash-Lite, Laplacian CV, PII regex, HMAC-SHA256, CSP");
        break;
      case "metrics":
        print("8 live products · 443 local tools · 2.57 s JSON latency · 25/25 security tests · 546 gesture cues");
        break;
      case "links":
        print(`Brand: ${PROFILE.legalLine}\nPhone: ${PROFILE.phone}\nEmail: ${PROFILE.email}\nAddress: ${PROFILE.address}\nGitHub: ${PROFILE.github}\nLinkedIn: ${PROFILE.linkedin}`);
        break;
      case "palette": case "theme": {
        const order = ["pearl", "sage", "sky", "blush"];
        const curr = document.documentElement.getAttribute("data-palette") || "pearl";
        const next = order.includes(arg) ? arg : order[(order.indexOf(curr) + 1) % order.length];
        setPalette?.(next, true);
        print(`Palette -> ${next} (soft light)`);
        break;
      }
      case "geo":
        if (!engineControls?.setGeometry(arg, true)) print("Usage: geo knot | crystal | gyro", "term-line term-warn");
        else print(`Geometry -> ${arg}`);
        break;
      case "mat": case "orb":
        if (!engineControls?.setMaterial(arg, true)) print("Usage: mat titanium | glass | obsidian | copper", "term-line term-warn");
        else print(`Material -> ${arg}`);
        break;
      case "grade":
        if (!engineControls?.setGrade(arg, true)) print("Usage: grade cobalt | tealAmber | noir | prism | pearl", "term-line term-warn");
        else print(`Grade -> ${arg}`);
        break;
      case "lab": {
        const next = arg === "on" ? true : arg === "off" ? false : !document.getElementById("engineLabDrawer")?.classList.contains("open");
        engineControls?.setLabOpen(next, true);
        print(`Engine Lab -> ${next ? "OPEN" : "CLOSED"}`);
        break;
      }
      case "quality": case "perf":
        if (!engineControls?.setQuality?.(arg || "auto", true)) print("Usage: quality auto | ultra | balanced | lite", "term-line term-warn");
        else print(`Quality -> ${arg || "auto"}`);
        break;
      case "cam":
        if (!v5?.setCamPreset?.(arg || "hero")) print("Usage: cam hero | aerial | macro | horizon", "term-line term-warn");
        else print(`Camera -> ${arg || "hero"}`);
        break;
      case "share":
        close();
        v5?.openShare?.();
        break;
      case "spark":
        v5?.triggerSpark?.();
        print("Spark saved locally.");
        break;
      case "ambient":
        v5?.toggleAmbient?.();
        print("Toggled ambient pastel pad.");
        break;
      case "ripple":
        triggerRipple?.(0.5, 0.56);
        print("Ripple dispatched across Gerstner water plane.");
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
