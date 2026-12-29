/**
 * Kishan Kumar v5.0 — Kinetic Gen-Z Editorial Polish Layer
 * Zero dependencies · Strict ESM · Strict CSP compliant · 100% soft light luxury.
 * Factual only: zero synthetic counters, zero external audio/assets, zero unsafe DOM sinks.
 */

const IST_HOUR_FMT = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  hour12: false,
});

const IST_TIME_FMT = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const SPARK_STORAGE_KEY = "kk-local-sparks";
const SPARK_MAX = 999999;
const SHARE_W = 1200;
const SHARE_H = 630;
const DEFAULT_SITE_URL = "https://kishankumar-in.github.io/";

const CAMERA_PRESETS = Object.freeze([
  { id: "hero", label: "Hero" },
  { id: "aerial", label: "Aerial" },
  { id: "macro", label: "Macro" },
  { id: "horizon", label: "Horizon" },
]);
const CAMERA_PRESET_IDS = new Set(CAMERA_PRESETS.map((p) => p.id));

const RAIL_SECTIONS = Object.freeze([
  { href: "#top", observeId: "heroTrack", fallbackId: "top", label: "Top" },
  { href: "#work", observeId: "work", label: "Work" },
  { href: "#architecture", observeId: "architecture", label: "Systems" },
  { href: "#vision", observeId: "vision", label: "Vision" },
  { href: "#labs", observeId: "labs", label: "Labs" },
  { href: "#capabilities", observeId: "capabilities", label: "Services" },
  { href: "#impact", observeId: "impact", label: "Impact" },
  { href: "#index", observeId: "index", label: "Index" },
  { href: "#faq", observeId: "faq", label: "FAQ" },
  { href: "#contact", observeId: "contact", label: "Contact" },
]);

const PALETTE_THEMES = Object.freeze({
  pearl: {
    name: "Pearl",
    subtitle: "Warm Porcelain",
    bgA: "#fcfcfa",
    bgB: "#eef2f7",
    bgC: "#f7f1f3",
    washA: "rgba(122, 162, 220, 0.28)",
    washB: "rgba(196, 174, 226, 0.24)",
    washC: "rgba(232, 186, 204, 0.24)",
    cardBg: "rgba(255, 255, 255, 0.84)",
    cardBorder: "rgba(28, 35, 48, 0.11)",
    ink: "#1c2330",
    inkSoft: "#4c5666",
    inkFaint: "#647082",
    accent: "#4b699e",
    accentSoft: "#dce6f5",
    badgeBg: "rgba(220, 230, 245, 0.82)",
    swatch: "#8ca9d8",
    padCutoff: 680,
    padSweep: 160,
    padDetuneMul: 1.0,
    confetti: ["#7aa2dc", "#b09de3", "#ebd09b", "#e6a4bd", "#8cc7b1", "#ffffff"],
  },
  sage: {
    name: "Sage",
    subtitle: "Botanical Mist",
    bgA: "#f9fbf9",
    bgB: "#e6efe9",
    bgC: "#f2f1ea",
    washA: "rgba(92, 154, 135, 0.26)",
    washB: "rgba(156, 198, 178, 0.28)",
    washC: "rgba(218, 204, 168, 0.24)",
    cardBg: "rgba(255, 255, 255, 0.84)",
    cardBorder: "rgba(27, 40, 36, 0.11)",
    ink: "#1b2824",
    inkSoft: "#455952",
    inkFaint: "#586c65",
    accent: "#3d7061",
    accentSoft: "#d5e6df",
    badgeBg: "rgba(213, 230, 223, 0.85)",
    swatch: "#639c8a",
    padCutoff: 570,
    padSweep: 130,
    padDetuneMul: 0.85,
    confetti: ["#6ea895", "#9bc7b4", "#dfd5ad", "#8bb3c7", "#c4d6bf", "#ffffff"],
  },
  sky: {
    name: "Sky",
    subtitle: "Nordic Cloud",
    bgA: "#f8fbfe",
    bgB: "#e4edf8",
    bgC: "#f1eef8",
    washA: "rgba(99, 143, 209, 0.30)",
    washB: "rgba(158, 143, 216, 0.24)",
    washC: "rgba(130, 196, 214, 0.24)",
    cardBg: "rgba(255, 255, 255, 0.84)",
    cardBorder: "rgba(24, 35, 52, 0.11)",
    ink: "#182334",
    inkSoft: "#43556d",
    inkFaint: "#566882",
    accent: "#3d639b",
    accentSoft: "#d5e3f7",
    badgeBg: "rgba(213, 227, 247, 0.86)",
    swatch: "#6c96d4",
    padCutoff: 800,
    padSweep: 190,
    padDetuneMul: 1.15,
    confetti: ["#6c98d8", "#94b4e6", "#b19ce2", "#7dc4d6", "#e4d8ba", "#ffffff"],
  },
  blush: {
    name: "Blush",
    subtitle: "Rose Quartz",
    bgA: "#fdfafb",
    bgB: "#f2e8ed",
    bgC: "#eeeaf6",
    washA: "rgba(201, 134, 163, 0.28)",
    washB: "rgba(178, 142, 201, 0.22)",
    washC: "rgba(223, 170, 151, 0.26)",
    cardBg: "rgba(255, 255, 255, 0.84)",
    cardBorder: "rgba(43, 32, 42, 0.11)",
    ink: "#2b202a",
    inkSoft: "#5c4c59",
    inkFaint: "#705e6d",
    accent: "#8f5670",
    accentSoft: "#f0dbe4",
    badgeBg: "rgba(240, 219, 228, 0.86)",
    swatch: "#c785a2",
    padCutoff: 630,
    padSweep: 150,
    padDetuneMul: 1.25,
    confetti: ["#d491ae", "#bfa0dc", "#e8c4a8", "#99b3db", "#f2d2df", "#ffffff"],
  },
});

const DECODE_UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DECODE_LOWER = "acdeghjklmnoprstuvwxyz";
const DECODE_DIGIT = "0123456789";

function getReducedMotion() {
  return Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function getFinePointer() {
  return Boolean(
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

function getActivePaletteKey() {
  const raw = (document.documentElement.getAttribute("data-palette") || "pearl").toLowerCase();
  return raw in PALETTE_THEMES ? raw : "pearl";
}

function getActivePalette() {
  return PALETTE_THEMES[getActivePaletteKey()];
}

function getIstHourAndTime(date = new Date()) {
  const rawHour = Number.parseInt(IST_HOUR_FMT.format(date), 10);
  const hour = Number.isFinite(rawHour) ? rawHour % 24 : 12;
  const timeText = IST_TIME_FMT.format(date);
  return { hour, timeText };
}

function greetingForHour(hour) {
  if (hour >= 5 && hour < 12) return "Good morning from India";
  if (hour >= 12 && hour < 17) return "Good afternoon from India";
  if (hour >= 17 && hour < 22) return "Good evening from India";
  return "Late night from India";
}

function readLocalSparks() {
  try {
    const raw = localStorage.getItem(SPARK_STORAGE_KEY);
    if (!raw) return 0;
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(SPARK_MAX, n);
  } catch {
    return 0;
  }
}

function writeLocalSparks(count) {
  try {
    localStorage.setItem(SPARK_STORAGE_KEY, String(count));
  } catch {
    /* ignore quota/storage blocks */
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function isOtherModalOpen(excludeId) {
  const ids = ["drawerBackdrop", "cmdPalette", "termModal", "lightboxModal", "v5ShareModal"];
  return ids.some((id) => {
    if (id === excludeId) return false;
    const el = document.getElementById(id);
    return Boolean(el && el.classList.contains("open"));
  });
}

function syncPageInert(shouldBeInert, excludeId) {
  if (!shouldBeInert && isOtherModalOpen(excludeId)) return;
  ["siteHeader", "mainContent", "siteFooter", "floatingDock"].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.inert = shouldBeInert;
  });
}

function getFocusableInside(root) {
  if (!root) return [];
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");
  return Array.from(root.querySelectorAll(selector)).filter((node) => {
    const style = window.getComputedStyle(node);
    return style.visibility !== "hidden" && style.display !== "none";
  });
}

/* 1. Live IST Greeting + Status Pill */
function initIstGreeting(cleanups) {
  const hosts = Array.from(document.querySelectorAll("[data-v5-greeting]"));
  if (!hosts.length) return;

  function render() {
    const { hour, timeText } = getIstHourAndTime();
    const greeting = greetingForHour(hour);
    const fullLabel = `${greeting} · ${timeText} IST`;
    hosts.forEach((host) => {
      const greetingEl = host.querySelector("[data-v5-greeting-text], .v5-status-greeting, .v5-greeting-text");
      const timeEl = host.querySelector("[data-v5-greeting-time], .v5-status-meta, .v5-status-mono");
      if (greetingEl && timeEl) {
        greetingEl.textContent = greeting;
        timeEl.textContent = `${timeText} IST`;
      } else if (greetingEl) {
        greetingEl.textContent = fullLabel;
      } else if (host.children.length === 0) {
        host.textContent = fullLabel;
      } else {
        const span = document.createElement("span");
        span.dataset.v5GreetingText = "1";
        span.textContent = fullLabel;
        host.appendChild(span);
      }
      host.dataset.istHour = String(hour);
      host.setAttribute("title", `Local time in India (Asia/Kolkata): ${timeText} IST`);
    });
  }

  render();
  const timer = window.setInterval(render, 60_000);
  cleanups.push(() => window.clearInterval(timer));
}

/* 2. Optical Glyph-Decode / Scramble Reveal */
function initOpticalDecode(cleanups) {
  const headings = Array.from(document.querySelectorAll(".section-h2, .work-giant"));
  if (!headings.length) return;

  const doneSet = new WeakSet();
  const activeCancels = new Set();

  function pickGlyph(ch) {
    if (ch >= "A" && ch <= "Z") {
      return DECODE_UPPER[Math.floor(Math.random() * DECODE_UPPER.length)];
    }
    if (ch >= "a" && ch <= "z") {
      return DECODE_LOWER[Math.floor(Math.random() * DECODE_LOWER.length)];
    }
    if (ch >= "0" && ch <= "9") {
      return DECODE_DIGIT[Math.floor(Math.random() * DECODE_DIGIT.length)];
    }
    return ch;
  }

  function decodeHeading(heading) {
    if (doneSet.has(heading) || getReducedMotion()) return;
    doneSet.add(heading);

    const accessibleText = (heading.getAttribute("aria-label") || heading.textContent || "")
      .trim()
      .replace(/\s+/g, " ");
    if (!accessibleText) return;

    const textNodes = [];
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    let totalChars = 0;
    while (current) {
      const value = current.nodeValue || "";
      if (value.trim().length > 0) {
        textNodes.push({ node: current, original: value, offset: totalChars });
        totalChars += value.length;
      }
      current = walker.nextNode();
    }
    if (!textNodes.length || totalChars === 0) return;

    heading.setAttribute("aria-label", accessibleText);
    heading.classList.add("v5-scrambling");
    heading.classList.remove("v5-scramble-done");

    const duration = 340;
    const start = performance.now();
    let rafId = null;
    let lastFrame = 0;
    let finished = false;

    const restore = () => {
      if (finished) return;
      finished = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      textNodes.forEach(({ node, original }) => {
        node.nodeValue = original;
      });
      heading.classList.remove("v5-scrambling");
      heading.classList.add("v5-scramble-done");
      activeCancels.delete(restore);
    };
    activeCancels.add(restore);

    const step = (now) => {
      if (finished) return;
      if (getReducedMotion()) {
        restore();
        return;
      }
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      if (progress >= 1) {
        restore();
        return;
      }
      if (now - lastFrame >= 28) {
        lastFrame = now;
        const settledLimit = progress * (totalChars + 4) - 1.5;
        textNodes.forEach(({ node, original, offset }) => {
          let out = "";
          for (let i = 0; i < original.length; i += 1) {
            const ch = original[i];
            const globalIdx = offset + i;
            if (globalIdx <= settledLimit || !/[A-Za-z0-9]/.test(ch)) {
              out += ch;
            } else {
              out += pickGlyph(ch);
            }
          }
          node.nodeValue = out;
        });
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
  }

  if (getReducedMotion() || typeof IntersectionObserver !== "function") return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        decodeHeading(entry.target);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -4% 0px" }
  );

  headings.forEach((h) => io.observe(h));
  cleanups.push(() => {
    io.disconnect();
    Array.from(activeCancels).forEach((fn) => fn());
  });
}

/* 3. VisionOS Magnetic Dock Wave */
function initDockWave(cleanups) {
  if (!getFinePointer() || getReducedMotion()) return;
  const docks = Array.from(document.querySelectorAll(".floating-dock"));
  if (!docks.length) return;

  docks.forEach((dock) => {
    const items = Array.from(dock.querySelectorAll("a, button"));
    if (!items.length) return;

    const states = items.map(() => ({ scale: 1, ty: 0, targetScale: 1, targetTy: 0 }));
    let rafId = null;

    const clearTransforms = () => {
      items.forEach((item, idx) => {
        states[idx].scale = 1;
        states[idx].ty = 0;
        states[idx].targetScale = 1;
        states[idx].targetTy = 0;
        item.style.transform = "";
        item.style.transformOrigin = "";
      });
    };

    const tick = () => {
      if (getReducedMotion()) {
        clearTransforms();
        rafId = null;
        return;
      }
      let moving = false;
      items.forEach((item, idx) => {
        const st = states[idx];
        st.scale += (st.targetScale - st.scale) * 0.24;
        st.ty += (st.targetTy - st.ty) * 0.24;
        if (Math.abs(st.targetScale - st.scale) > 0.002 || Math.abs(st.targetTy - st.ty) > 0.02) {
          moving = true;
        } else {
          st.scale = st.targetScale;
          st.ty = st.targetTy;
        }
        if (Math.abs(st.scale - 1) < 0.002 && Math.abs(st.ty) < 0.02) {
          item.style.transform = "";
          item.style.transformOrigin = "";
        } else {
          item.style.transformOrigin = "center bottom";
          item.style.transform = `translate3d(0, ${st.ty.toFixed(2)}px, 0) scale(${st.scale.toFixed(4)})`;
        }
      });
      rafId = moving ? window.requestAnimationFrame(tick) : null;
    };

    const schedule = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse" || getReducedMotion()) return;
      const sigma = 74;
      const denom = 2 * sigma * sigma;
      items.forEach((item, idx) => {
        const rect = item.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const dist = Math.abs(e.clientX - cx);
        const influence = Math.exp(-(dist * dist) / denom);
        states[idx].targetScale = 1 + 0.19 * influence;
        states[idx].targetTy = -4.2 * influence;
      });
      schedule();
    };

    const onReset = () => {
      states.forEach((st) => {
        st.targetScale = 1;
        st.targetTy = 0;
      });
      schedule();
    };

    dock.addEventListener("pointermove", onMove, { passive: true });
    dock.addEventListener("pointerleave", onReset);
    dock.addEventListener("pointercancel", onReset);

    cleanups.push(() => {
      dock.removeEventListener("pointermove", onMove);
      dock.removeEventListener("pointerleave", onReset);
      dock.removeEventListener("pointercancel", onReset);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      clearTransforms();
    });
  });
}

/* 4. Right-Edge Optical Chapter Rail */
function initChapterRail(playTick, cleanups) {
  const rails = Array.from(document.querySelectorAll(".v5-rail"));
  if (!rails.length) return;

  const entries = RAIL_SECTIONS.map((cfg) => {
    const observeEl =
      document.getElementById(cfg.observeId) ||
      (cfg.fallbackId ? document.getElementById(cfg.fallbackId) : null);
    const targetEl =
      cfg.href === "#top"
        ? document.getElementById("top") || document.body
        : document.getElementById(cfg.href.slice(1));
    return observeEl && targetEl ? { ...cfg, observeEl, targetEl } : null;
  }).filter(Boolean);

  if (!entries.length) return;

  const railButtonsByHref = new Map();
  entries.forEach((entry) => railButtonsByHref.set(entry.href, []));

  let activeHref = entries[0].href;
  const setActive = (href) => {
    activeHref = href;
    railButtonsByHref.forEach((btns, key) => {
      const active = key === href;
      btns.forEach((btn) => {
        btn.classList.toggle("active", active);
        btn.classList.toggle("is-active", active);
        if (active) btn.setAttribute("aria-current", "location");
        else btn.removeAttribute("aria-current");
      });
    });
  };

  rails.forEach((rail) => {
    const frag = document.createDocumentFragment();
    entries.forEach((entry, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "v5-rail-btn";
      btn.dataset.railTarget = entry.href;
      btn.setAttribute("aria-label", `Jump to ${entry.label}`);
      btn.setAttribute("title", entry.label);

      const dot = document.createElement("span");
      dot.className = "v5-rail-dot";
      dot.setAttribute("aria-hidden", "true");

      const label = document.createElement("span");
      label.className = "v5-rail-label";
      label.setAttribute("aria-hidden", "true");
      label.textContent = entry.label;

      btn.appendChild(dot);
      btn.appendChild(label);

      btn.addEventListener("click", () => {
        const behavior = getReducedMotion() ? "auto" : "smooth";
        if (entry.href === "#top") {
          window.scrollTo({ top: 0, behavior });
        } else {
          entry.targetEl.scrollIntoView({ behavior, block: "start" });
        }
        setActive(entry.href);
        playTick?.(560 + idx * 18, 0.025);
      });

      railButtonsByHref.get(entry.href).push(btn);
      frag.appendChild(btn);
    });
    rail.replaceChildren(frag);
  });

  setActive(activeHref);

  const visibleState = new Map();
  const pickActiveFromViewport = () => {
    if (window.scrollY < 96) {
      setActive("#top");
      return;
    }
    const focalY = (window.innerHeight || 900) * 0.36;
    let bestHref = null;
    let bestScore = Number.POSITIVE_INFINITY;

    entries.forEach((entry) => {
      if (!visibleState.get(entry.href)) return;
      const rect = entry.observeEl.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const dist = rect.top <= focalY && rect.bottom >= focalY
        ? 0
        : Math.min(Math.abs(rect.top - focalY), Math.abs(rect.bottom - focalY));
      if (dist < bestScore) {
        bestScore = dist;
        bestHref = entry.href;
      }
    });

    if (bestHref) {
      setActive(bestHref);
      return;
    }

    // Fallback when between sections
    let nearest = entries[0];
    let nearestDist = Number.POSITIVE_INFINITY;
    entries.forEach((entry) => {
      const top = entry.observeEl.getBoundingClientRect().top;
      if (top <= focalY + 80) {
        const d = Math.abs(focalY - top);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = entry;
        }
      }
    });
    setActive(nearest.href);
  };

  if (typeof IntersectionObserver === "function") {
    const io = new IntersectionObserver(
      (obsEntries) => {
        obsEntries.forEach((e) => {
          const match = entries.find((item) => item.observeEl === e.target);
          if (match) visibleState.set(match.href, e.isIntersecting);
        });
        pickActiveFromViewport();
      },
      { rootMargin: "-14% 0px -28% 0px", threshold: [0, 0.1, 0.25, 0.5] }
    );
    entries.forEach((entry) => io.observe(entry.observeEl));
    cleanups.push(() => io.disconnect());
  }

  let scrollQueued = false;
  const onScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(() => {
      scrollQueued = false;
      pickActiveFromViewport();
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener("scroll", onScroll));
  pickActiveFromViewport();
}

/* 5. Interactive Camera Preset Bar */
function initCameraPresets({ engine, showToast, playTick }, cleanups) {
  const buttons = Array.from(document.querySelectorAll("[data-cam-preset]"));
  let currentPreset = "hero";

  function syncButtons() {
    buttons.forEach((btn) => {
      const key = String(btn.dataset.camPreset || "").toLowerCase();
      const active = key === currentPreset;
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("active", active);
      btn.classList.toggle("is-active", active);
    });
  }

  function setCamPreset(name, announce = false) {
    const key = String(name || "").toLowerCase().trim();
    const next = CAMERA_PRESET_IDS.has(key) ? key : "hero";
    currentPreset = next;
    syncButtons();
    engine?.setCameraPreset?.(next);
    if (announce) {
      if (window.scrollY > (window.innerHeight || 800) * 0.65) {
        window.scrollTo({ top: 0, behavior: getReducedMotion() ? "auto" : "smooth" });
      }
      const meta = CAMERA_PRESETS.find((p) => p.id === next);
      const idx = CAMERA_PRESETS.findIndex((p) => p.id === next);
      playTick?.(540 + idx * 55, 0.032);
      showToast?.(`Camera preset: ${meta ? meta.label : next}`);
    }
    return next;
  }

  const groups = new Set();
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setCamPreset(btn.dataset.camPreset, true);
    });
    const group = btn.closest('[role="group"], .v5-cam-bar');
    if (group) groups.add(group);
  });

  groups.forEach((group) => {
    const onKeyDown = (e) => {
      const groupBtns = Array.from(group.querySelectorAll("[data-cam-preset]"));
      const idx = groupBtns.indexOf(document.activeElement);
      if (idx < 0 || !groupBtns.length) return;
      let nextIdx = -1;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        nextIdx = (idx + 1) % groupBtns.length;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        nextIdx = (idx - 1 + groupBtns.length) % groupBtns.length;
      } else if (e.key === "Home") {
        nextIdx = 0;
      } else if (e.key === "End") {
        nextIdx = groupBtns.length - 1;
      }
      if (nextIdx >= 0) {
        e.preventDefault();
        const target = groupBtns[nextIdx];
        target.focus();
        setCamPreset(target.dataset.camPreset, true);
      }
    };
    group.addEventListener("keydown", onKeyDown);
    cleanups.push(() => group.removeEventListener("keydown", onKeyDown));
  });

  syncButtons();
  return setCamPreset;
}

/* 6. Palette-Synced Ambient Soft Audio Pad Toggle (Fmaj9 glass pad, OFF by default) */
function initAmbientPad({ showToast, playTick }, cleanups) {
  const buttons = Array.from(document.querySelectorAll("[data-toggle-ambient]"));
  let ctx = null;
  let master = null;
  let filter = null;
  let lfo = null;
  let lfoGain = null;
  let oscillators = [];
  let oscGains = [];
  let stopTimer = null;
  let active = false;

  const FMAJ9_FREQS = [174.61, 261.63, 329.63, 392.0, 440.0];
  const BASE_DETUNES = [-3.5, 2.8, -1.8, 4.2, 1.5];
  const TARGET_GAIN = 0.012;

  function syncUi() {
    buttons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("is-on", active);
      btn.classList.toggle("active", active);
      const label = btn.querySelector("[data-ambient-label], .ambient-label");
      if (label) {
        label.textContent = active ? "Ambient on" : "Ambient";
      } else if (btn.children.length === 0) {
        btn.textContent = active ? "Ambient on" : "Ambient";
      }
    });
  }

  function applyPaletteTuning() {
    if (!active || !ctx || !filter) return;
    const pal = getActivePalette();
    const now = ctx.currentTime;
    filter.frequency.cancelScheduledValues(now);
    filter.frequency.setTargetAtTime(pal.padCutoff, now, 0.45);
    if (lfoGain) {
      lfoGain.gain.cancelScheduledValues(now);
      lfoGain.gain.setTargetAtTime(getReducedMotion() ? 0 : pal.padSweep, now, 0.45);
    }
    oscillators.forEach((osc, i) => {
      osc.detune.setTargetAtTime(BASE_DETUNES[i] * pal.padDetuneMul, now, 0.5);
    });
  }

  function teardownNodes() {
    oscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        /* already stopped */
      }
    });
    oscGains.forEach((g) => {
      try {
        g.disconnect();
      } catch {
        /* ignore */
      }
    });
    if (lfo) {
      try {
        lfo.stop();
        lfo.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (lfoGain) {
      try {
        lfoGain.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (filter) {
      try {
        filter.disconnect();
      } catch {
        /* ignore */
      }
    }
    if (master) {
      try {
        master.disconnect();
      } catch {
        /* ignore */
      }
    }
    oscillators = [];
    oscGains = [];
    lfo = null;
    lfoGain = null;
    filter = null;
    master = null;
  }

  function startPad() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      showToast?.("Web Audio unavailable in this browser");
      return false;
    }
    if (stopTimer !== null) {
      window.clearTimeout(stopTimer);
      stopTimer = null;
      teardownNodes();
    }
    try {
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const pal = getActivePalette();

      filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(pal.padCutoff, now);
      filter.Q.setValueAtTime(0.85, now);

      master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(TARGET_GAIN, now + 1.35);

      filter.connect(master);
      master.connect(ctx.destination);

      lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.085, now);
      lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(getReducedMotion() ? 0 : pal.padSweep, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start(now);

      const perOscGain = 1 / FMAJ9_FREQS.length;
      oscillators = FMAJ9_FREQS.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(BASE_DETUNES[idx] * pal.padDetuneMul, now);
        g.gain.setValueAtTime(perOscGain, now);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        oscGains.push(g);
        return osc;
      });

      active = true;
      syncUi();
      showToast?.(`Ambient Fmaj9 pad on · synced to ${pal.name}`);
      return true;
    } catch {
      teardownNodes();
      active = false;
      syncUi();
      showToast?.("Could not start ambient audio");
      return false;
    }
  }

  function stopPad(announce = true) {
    if (!active && !master) return false;
    active = false;
    syncUi();
    if (ctx && master) {
      try {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value || TARGET_GAIN), now);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      } catch {
        /* ignore */
      }
    }
    if (stopTimer !== null) window.clearTimeout(stopTimer);
    stopTimer = window.setTimeout(() => {
      stopTimer = null;
      teardownNodes();
    }, 640);
    if (announce) showToast?.("Ambient pad off");
    return false;
  }

  function toggleAmbient(forceState) {
    const next = typeof forceState === "boolean" ? forceState : !active;
    if (next === active) return active;
    if (next) {
      playTick?.(523.25, 0.04);
      return startPad();
    }
    return stopPad(true);
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleAmbient();
    });
  });

  const palObserver = new MutationObserver(() => applyPaletteTuning());
  palObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-palette"],
  });

  syncUi();
  cleanups.push(() => {
    palObserver.disconnect();
    if (stopTimer !== null) window.clearTimeout(stopTimer);
    teardownNodes();
    if (ctx && typeof ctx.close === "function") {
      ctx.close().catch(() => {});
      ctx = null;
    }
  });

  return toggleAmbient;
}

/* 7. Local "Send a Spark" Button + Pastel Canvas2D Confetti */
function initSparks({ showToast, playTick }, cleanups) {
  const buttons = Array.from(document.querySelectorAll("[data-v5-spark]"));
  const canvas = document.getElementById("v5ConfettiCanvas");
  let count = readLocalSparks();
  let particles = [];
  let rafId = null;
  let burstStart = 0;
  let ctx2d = null;

  function syncLabels() {
    document.querySelectorAll("[data-v5-spark-count]").forEach((node) => {
      if (node.dataset.v5SparkCount === "num" || node.classList.contains("v5-spark-count")) {
        node.textContent = String(count);
      } else {
        node.textContent = `Your sparks: ${count} · Saved locally`;
      }
    });
    document.querySelectorAll("[data-v5-spark-meta], .v5-spark-meta").forEach((node) => {
      node.textContent = `Your sparks: ${count} · Saved locally`;
    });
    buttons.forEach((btn) => {
      btn.setAttribute(
        "aria-label",
        `Send a spark. Your sparks: ${count}. Saved locally in your browser.`
      );
      btn.setAttribute("title", `Your sparks: ${count} (saved locally)`);
      btn.dataset.sparkCount = String(count);
    });
  }

  function stopConfetti() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    particles = [];
    if (canvas && ctx2d) {
      ctx2d.setTransform(1, 0, 0, 1, 0, 0);
      ctx2d.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (canvas) {
      canvas.classList.remove("active");
    }
  }

  function drawStar(c, rOuter, rInner) {
    c.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i * Math.PI) / 4;
      if (i === 0) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
  }

  function launchConfetti(originEl) {
    if (!canvas || getReducedMotion()) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    ctx2d = context;

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    canvas.classList.add("active");
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);

    let ox = vw * 0.5;
    let oy = vh * 0.72;
    if (originEl && typeof originEl.getBoundingClientRect === "function") {
      const rect = originEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        ox = rect.left + rect.width * 0.5;
        oy = rect.top + rect.height * 0.4;
      }
    }

    const pal = getActivePalette();
    const total = 44;
    const now = performance.now();
    burstStart = now;

    const maxParticles = 140;
    if (particles.length + total > maxParticles) {
      particles.splice(0, particles.length + total - maxParticles);
    }
    for (let i = 0; i < total; i += 1) {
      const spread = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.65;
      const speed = 220 + Math.random() * 340;
      particles.push({
        x: ox + (Math.random() - 0.5) * 16,
        y: oy + (Math.random() - 0.5) * 10,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed - 60,
        size: 5 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 8,
        tiltPhase: Math.random() * Math.PI * 2,
        tiltSpeed: 3 + Math.random() * 5,
        color: pal.confetti[i % pal.confetti.length],
        shape: i % 3 === 0 ? "star" : i % 3 === 1 ? "prism" : "shard",
        life: 0,
        maxLife: 1.15 + Math.random() * 0.62,
      });
    }

    let last = now;
    const step = (ts) => {
      if (getReducedMotion() || ts - burstStart > 1850) {
        stopConfetti();
        return;
      }
      const dt = Math.min(0.05, Math.max(0.008, (ts - last) / 1000));
      last = ts;
      ctx2d.clearRect(0, 0, vw, vh);

      particles = particles.filter((p) => {
        p.life += dt;
        if (p.life >= p.maxLife) return false;
        p.vy += 420 * dt;
        p.vx *= 1 - 1.15 * dt;
        p.vy *= 1 - 0.35 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.rotSpeed * dt;
        p.tiltPhase += p.tiltSpeed * dt;

        const norm = p.life / p.maxLife;
        const alpha = norm < 0.58 ? 0.92 : Math.max(0, (1 - norm) / 0.42) * 0.92;
        const flip = Math.max(0.25, Math.abs(Math.cos(p.tiltPhase)));

        ctx2d.save();
        ctx2d.translate(p.x, p.y);
        ctx2d.rotate(p.rot);
        ctx2d.scale(1, flip);
        ctx2d.globalAlpha = alpha;
        ctx2d.fillStyle = p.color;

        if (p.shape === "star") {
          drawStar(ctx2d, p.size * 0.9, p.size * 0.32);
        } else if (p.shape === "prism") {
          ctx2d.beginPath();
          ctx2d.moveTo(0, -p.size);
          ctx2d.lineTo(p.size * 0.62, 0);
          ctx2d.lineTo(0, p.size);
          ctx2d.lineTo(-p.size * 0.62, 0);
          ctx2d.closePath();
          ctx2d.fill();
        } else {
          ctx2d.fillRect(-p.size * 0.55, -p.size * 0.28, p.size * 1.1, p.size * 0.56);
        }

        if (p.color === "#ffffff") {
          ctx2d.strokeStyle = "rgba(75, 105, 158, 0.28)";
          ctx2d.lineWidth = 1;
          ctx2d.stroke();
        }
        ctx2d.restore();
        return true;
      });

      if (particles.length > 0) {
        rafId = window.requestAnimationFrame(step);
      } else {
        stopConfetti();
      }
    };

    if (rafId !== null) window.cancelAnimationFrame(rafId);
    rafId = window.requestAnimationFrame(step);
  }

  const burstTimers = new WeakMap();
  function triggerSpark(originEl) {
    count = Math.min(SPARK_MAX, count + 1);
    writeLocalSparks(count);
    syncLabels();
    const targetBtn = originEl || buttons[0] || null;
    if (targetBtn && !getReducedMotion()) {
      const prev = burstTimers.get(targetBtn);
      if (prev) window.clearTimeout(prev);
      targetBtn.classList.remove("is-burst");
      window.requestAnimationFrame(() => {
        targetBtn.classList.add("is-burst");
        const t = window.setTimeout(() => {
          targetBtn.classList.remove("is-burst");
          burstTimers.delete(targetBtn);
        }, 480);
        burstTimers.set(targetBtn, t);
      });
    }
    playTick?.(784 + Math.min(count, 8) * 28, 0.045);
    launchConfetti(targetBtn);
    showToast?.(`Spark sent · Your sparks: ${count} (saved locally)`);
    return count;
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      triggerSpark(btn);
    });
  });

  syncLabels();
  cleanups.push(stopConfetti);
  return triggerSpark;
}

/* 8. Downloadable Bento Social Share Card Generator (1200x630 PNG) */
function renderShareCardCanvas(canvas, { profile, projects }) {
  if (!canvas) return;
  canvas.width = SHARE_W;
  canvas.height = SHARE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const pal = getActivePalette();
  const brandName = profile?.brand || "Bivreno";
  const legalOwner = profile?.name || "Kishan Kumar";
  const brandLabel = "PRODUCT STUDIO";
  const projectCount = Array.isArray(projects) && projects.length ? projects.length : 8;
  const hostLabel = "kishankumar-in.github.io";

  // Soft-light base gradient
  const baseGrad = ctx.createLinearGradient(0, 0, SHARE_W, SHARE_H);
  baseGrad.addColorStop(0, pal.bgA);
  baseGrad.addColorStop(0.55, pal.bgB);
  baseGrad.addColorStop(1, pal.bgC);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, SHARE_W, SHARE_H);

  // Soft ambient washes
  const drawWash = (cx, cy, r, color) => {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SHARE_W, SHARE_H);
  };
  drawWash(210, 120, 440, pal.washA);
  drawWash(990, 150, 420, pal.washB);
  drawWash(860, 560, 460, pal.washC);

  // Subtle architectural dot grid
  ctx.fillStyle = pal.cardBorder;
  for (let gx = 32; gx < SHARE_W; gx += 40) {
    for (let gy = 32; gy < SHARE_H; gy += 40) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft card helper
  const paintCard = (x, y, w, h, r) => {
    ctx.save();
    ctx.shadowColor = "rgba(28, 35, 48, 0.08)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.fillStyle = pal.cardBg;
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, x, y, w, h, r);
    ctx.strokeStyle = pal.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  };

  // Hero left Bento card
  const heroX = 48;
  const heroY = 48;
  const heroW = 682;
  const heroH = 446;
  paintCard(heroX, heroY, heroW, heroH, 30);

  // Decorative concentric prism arcs clipped inside hero card
  ctx.save();
  drawRoundedRect(ctx, heroX, heroY, heroW, heroH, 30);
  ctx.clip();
  ctx.strokeStyle = pal.accentSoft;
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 5; i += 1) {
    ctx.beginPath();
    ctx.arc(heroX + heroW - 42, heroY + 86, 46 * i, 0, Math.PI * 2);
    ctx.stroke();
  }
  const orbGrad = ctx.createRadialGradient(
    heroX + heroW - 60,
    heroY + 76,
    10,
    heroX + heroW - 42,
    heroY + 86,
    130
  );
  orbGrad.addColorStop(0, pal.washA);
  orbGrad.addColorStop(0.6, pal.washB);
  orbGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(heroX + heroW - 42, heroY + 86, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Top palette + India pill inside hero card
  const pillText = `${pal.name.toUpperCase()} · INDIA · ${brandLabel}`;
  ctx.font = '500 13px "JetBrains Mono", ui-monospace, Menlo, monospace';
  const pillTextMax = heroW - 136;
  const pillW = Math.min(heroW - 88, ctx.measureText(pillText).width + 48);
  drawRoundedRect(ctx, heroX + 44, heroY + 46, pillW, 34, 17);
  ctx.fillStyle = pal.badgeBg;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(heroX + 64, heroY + 63, 5, 0, Math.PI * 2);
  ctx.fillStyle = pal.swatch;
  ctx.fill();
  ctx.fillStyle = pal.accent;
  ctx.textBaseline = "middle";
  ctx.fillText(pillText, heroX + 78, heroY + 64, pillTextMax);

  // Main Brand Wordmark
  ctx.fillStyle = pal.ink;
  ctx.textBaseline = "alphabetic";
  ctx.font = '700 72px "Space Grotesk", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(brandName, heroX + 44, heroY + 196, heroW - 88);

  // Legal / Studio subtitle
  ctx.fillStyle = pal.accent;
  ctx.font = '600 25px "Space Grotesk", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(`by ${legalOwner} · Product Engineering Studio`, heroX + 46, heroY + 246, heroW - 92);

  // Factual editorial summary
  ctx.fillStyle = pal.inkSoft;
  ctx.font = '400 21px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText("Browser-local utilities, AI WhatsApp document checks,", heroX + 46, heroY + 306, heroW - 92);
  ctx.fillText("transit software & accessible classroom systems.", heroX + 46, heroY + 338, heroW - 92);

  // Bottom host pill
  ctx.font = '500 17px "JetBrains Mono", ui-monospace, Menlo, monospace';
  const hostW = ctx.measureText(hostLabel).width + 40;
  drawRoundedRect(ctx, heroX + 44, heroY + heroH - 78, hostW, 40, 20);
  ctx.fillStyle = pal.ink;
  ctx.fill();
  ctx.fillStyle = "#fcfcfa";
  ctx.textBaseline = "middle";
  ctx.fillText(hostLabel, heroX + 64, heroY + heroH - 57);

  // Subtle right-side verified label beside host pill
  ctx.fillStyle = pal.inkFaint;
  ctx.font = '500 14px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText("Zero trackers · Soft light", heroX + 44 + hostW + 18, heroY + heroH - 57);

  // Right 2x2 Bento Stat Grid
  const stats = [
    { value: String(projectCount), label: "Live Products", sub: "Verified public URLs" },
    { value: "443", label: "Local Tools", sub: "Papertrail · zero uploads" },
    { value: "2.57 s", label: "Vision JSON", sub: "KagazFlow live latency" },
    { value: "25 / 25", label: "Security Tests", sub: "Unit & negative checks" },
  ];
  const gridX = 754;
  const gridY = 48;
  const gap = 22;
  const tileW = 188;
  const tileH = 212;

  stats.forEach((stat, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = gridX + col * (tileW + gap);
    const ty = gridY + row * (tileH + gap);
    paintCard(tx, ty, tileW, tileH, 24);

    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = pal.inkFaint;
    ctx.font = '500 12px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillText(`0${idx + 1}`, tx + 24, ty + 38, tileW - 48);

    ctx.fillStyle = pal.ink;
    ctx.font = '700 38px "Space Grotesk", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(stat.value, tx + 22, ty + 114, tileW - 44);

    ctx.fillStyle = pal.accent;
    ctx.font = '600 16px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(stat.label, tx + 24, ty + 150, tileW - 48);

    ctx.fillStyle = pal.inkSoft;
    ctx.font = '400 12.5px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(stat.sub, tx + 24, ty + 178, tileW - 48);
  });

  // Bottom full-width editorial strip
  const footX = 48;
  const footY = 516;
  const footW = SHARE_W - 96;
  const footH = 66;
  paintCard(footX, footY, footW, footH, 20);

  const featured = [
    "KagazFlow",
    "Papertrail",
    "RailSetu Live",
    "SignBridge Live",
    "Trainify",
    "FeeZap",
    "RideIt",
  ];
  ctx.textBaseline = "middle";
  ctx.font = '500 14px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  let cx = footX + 28;
  featured.forEach((name, idx) => {
    ctx.fillStyle = pal.ink;
    ctx.fillText(name, cx, footY + footH * 0.5 + 1);
    cx += ctx.measureText(name).width;
    if (idx < featured.length - 1) {
      ctx.fillStyle = pal.accent;
      ctx.fillText("  ·  ", cx, footY + footH * 0.5 + 1);
      cx += ctx.measureText("  ·  ").width;
    }
  });

  ctx.textAlign = "right";
  ctx.fillStyle = pal.inkFaint;
  ctx.font = '500 12.5px "JetBrains Mono", ui-monospace, Menlo, monospace';
  ctx.fillText(
    `${brandName} · operated by ${legalOwner} · ${pal.name}`,
    footX + footW - 28,
    footY + footH * 0.5 + 1,
    390
  );
  ctx.textAlign = "left";
}

function initShareModal({ showToast, playTick, profile, projects }, cleanups) {
  const modal = document.getElementById("v5ShareModal");
  const canvas = document.getElementById("v5ShareCanvas");
  const triggers = Array.from(document.querySelectorAll("[data-open-share]"));
  let prevFocus = null;
  let fontsReadyQueued = false;

  const paintNow = () => {
    renderShareCardCanvas(canvas, { profile, projects });
  };

  // Pre-render once synchronously if canvas exists so programmatic checks see drawn pixels right away
  if (canvas) paintNow();

  function openShare(triggerEl) {
    if (!modal) {
      showToast?.("Share modal unavailable");
      return;
    }
    prevFocus = triggerEl || document.activeElement;
    paintNow();
    if (!fontsReadyQueued && document.fonts && typeof document.fonts.ready?.then === "function") {
      fontsReadyQueued = true;
      document.fonts.ready.then(() => {
        if (canvas) paintNow();
      });
    }
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("menu-lock");
    syncPageInert(true, "v5ShareModal");
    playTick?.(660, 0.036);

    const firstFocus =
      modal.querySelector("#v5ShareDownload, [data-share-download], #v5ShareClose, [data-close-share]") ||
      getFocusableInside(modal)[0];
    if (firstFocus && typeof firstFocus.focus === "function") {
      firstFocus.focus();
    }
  }

  function closeShare() {
    if (!modal || !modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (!isOtherModalOpen("v5ShareModal")) {
      document.body.classList.remove("menu-lock");
    }
    syncPageInert(false, "v5ShareModal");
    if (prevFocus && typeof prevFocus.focus === "function") {
      prevFocus.focus();
    }
    prevFocus = null;
  }

  function downloadPng() {
    if (!canvas) return;
    paintNow();
    const palKey = getActivePaletteKey();
    const fileName = `bivreno-kishan-kumar-${palKey}.png`;
    if (typeof canvas.toBlob === "function") {
      canvas.toBlob((blob) => {
        if (!blob) {
          showToast?.("Could not export PNG card");
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1600);
        playTick?.(740, 0.04);
        showToast?.(`Saved ${fileName} (1200×630)`);
      }, "image/png");
    } else {
      showToast?.("Canvas export unavailable in this browser");
    }
  }

  async function copyLink() {
    const shareUrl = profile?.siteUrl || DEFAULT_SITE_URL;
    try {
      await navigator.clipboard.writeText(shareUrl);
      playTick?.(760, 0.035);
      showToast?.(`Copied ${shareUrl}`);
    } catch {
      showToast?.(`Link: ${shareUrl}`);
    }
  }

  triggers.forEach((btn) => {
    btn.addEventListener("click", () => openShare(btn));
  });

  if (modal) {
    modal.querySelectorAll("[data-close-share], #v5ShareClose").forEach((btn) => {
      btn.addEventListener("click", closeShare);
    });
    modal.querySelectorAll("[data-share-download], #v5ShareDownload").forEach((btn) => {
      btn.addEventListener("click", downloadPng);
    });
    modal.querySelectorAll("[data-share-copy], #v5ShareCopy").forEach((btn) => {
      btn.addEventListener("click", copyLink);
    });

    const onBackdropClick = (e) => {
      if (e.target === modal) closeShare();
    };
    const onKeyDown = (e) => {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeShare();
        return;
      }
      if (e.key === "Tab") {
        const focusables = getFocusableInside(modal);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    modal.addEventListener("click", onBackdropClick);
    document.addEventListener("keydown", onKeyDown, true);
    cleanups.push(() => {
      modal.removeEventListener("click", onBackdropClick);
      document.removeEventListener("keydown", onKeyDown, true);
    });
  }

  const palObserver = new MutationObserver(() => {
    if (canvas) paintNow();
  });
  palObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-palette"],
  });
  cleanups.push(() => palObserver.disconnect());

  return openShare;
}

/* 9. CTA Click Micro-Shockwave */
function initPillShockwave(cleanups) {
  const timers = new WeakMap();

  const onClick = (e) => {
    if (getReducedMotion()) return;
    const btn = e.target?.closest?.(".pill-btn");
    if (!btn) return;
    const prev = timers.get(btn);
    if (prev) window.clearTimeout(prev);
    btn.classList.remove("v5-clicked");
    window.requestAnimationFrame(() => {
      btn.classList.add("v5-clicked");
      const timer = window.setTimeout(() => {
        btn.classList.remove("v5-clicked");
        timers.delete(btn);
      }, 520);
      timers.set(btn, timer);
    });
  };

  document.addEventListener("click", onClick, true);
  cleanups.push(() => document.removeEventListener("click", onClick, true));
}

export function initV5Polish(ctx = {}) {
  const { engine = null, showToast = null, playTick = null, projects = [], profile = {} } = ctx;
  const cleanups = [];

  initIstGreeting(cleanups);
  initOpticalDecode(cleanups);
  initDockWave(cleanups);
  initChapterRail(playTick, cleanups);
  const setCamPreset = initCameraPresets({ engine, showToast, playTick }, cleanups);
  const toggleAmbient = initAmbientPad({ showToast, playTick }, cleanups);
  const triggerSpark = initSparks({ showToast, playTick }, cleanups);
  const openShare = initShareModal({ showToast, playTick, profile, projects }, cleanups);
  initPillShockwave(cleanups);

  window.addEventListener(
    "pagehide",
    () => {
      while (cleanups.length) {
        const fn = cleanups.pop();
        try {
          fn();
        } catch {
          /* ignore cleanup errors */
        }
      }
    },
    { once: true }
  );

  return {
    setCamPreset,
    openShare,
    triggerSpark,
    toggleAmbient,
  };
}
