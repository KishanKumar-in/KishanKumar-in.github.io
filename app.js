/**
 * Kishan Kumar v2.0 — Main Orchestrator
 * Strictly DOM-safe, CSP script-src 'self', zero dependencies.
 */
import {
  PROFILE,
  PROJECTS,
  VISION_LINES,
  IMPACT_CARDS,
  SERVICES,
  TRACKS,
  FAQS,
  MARQUEE_ITEMS,
  el,
} from "./data.js";
import { LAB_ITEMS } from "./labs.js";
import { mountPrismOrb, mountWarpField, mountContourCanvas } from "./shader.js";
import { createEngine3D } from "./engine/renderer.js";
import { initV5Polish } from "./v5-polish.js";
import {
  playTick,
  initSoundToggle,
  initPaletteSwitcher,
  initEngineControls,
  applyQualityTierUi,
  initHudOverlay,
  initKineticName,
  initLightbox,
  initPlateGalleries,
  initConstellation,
  initSmartCursorAndTilt,
  downloadSummaryFile,
  initTerminal,
  initTelemetryAndSpy,
} from "./features.js";

const REDUCED = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE_POINTER = () =>
  window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

/* 1. Render Marquee Ribbon (duplicated track for seamless -50% loop) */
function renderMarquee() {
  const track = document.getElementById("marqueeTrack");
  if (!track) return;
  const makeHalf = () =>
    el(
      "div",
      { class: "marquee-set" },
      MARQUEE_ITEMS.flatMap((txt) => [
        el("span", { class: "marquee-word", text: txt }),
        el("span", { class: "marquee-sep", "aria-hidden": "true", text: "◆" }),
      ])
    );
  track.replaceChildren(makeHalf(), makeHalf());
}

/* 2. Crosshair Reticle + Magnetic CTAs */
function initPointerReticle() {
  if (!FINE_POINTER() || REDUCED()) return;
  const reticle = document.getElementById("reticle");
  if (reticle) {
    let tx = window.innerWidth * 0.5;
    let ty = window.innerHeight * 0.5;
    let cx = tx;
    let cy = ty;
    let active = false;
    let raf = null;

    const tick = () => {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      const hx = reticle.querySelector(".reticle-h");
      const vy = reticle.querySelector(".reticle-v");
      const dot = reticle.querySelector(".reticle-dot");
      if (hx) hx.style.transform = `translate3d(0, ${cy}px, 0)`;
      if (vy) vy.style.transform = `translate3d(${cx}px, 0, 0)`;
      if (dot) dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) raf = requestAnimationFrame(tick);
      else raf = null;
    };

    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!active) {
        active = true;
        reticle.classList.add("ready");
      }
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });

    window.addEventListener("pointerleave", () => {
      reticle.classList.remove("ready");
      active = false;
    });

    document.addEventListener("pointerover", (e) => {
      const hit = e.target.closest("a, button, input, select, textarea, summary, [role='button']");
      reticle.classList.toggle("hovering", Boolean(hit));
    });
  }

  document.querySelectorAll(".magnetic").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = btn.getBoundingClientRect();
      const dx = Math.max(-5, Math.min(5, (e.clientX - (rect.left + rect.width * 0.5)) * 0.12));
      const dy = Math.max(-4, Math.min(4, (e.clientY - (rect.top + rect.height * 0.5)) * 0.18));
      btn.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    });
    btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
  });
}

/* 3. Navigation, Mobile Drawer & Scroll Choreography */
function initNavigationAndScroll() {
  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const header = document.getElementById("siteHeader");
  const dock = document.getElementById("floatingDock");
  const heroTrack = document.getElementById("heroTrack");
  const heroSurface = document.getElementById("heroSurface");
  const heroVault = document.getElementById("heroVault");
  const visionTrack = document.getElementById("vision");
  const visionLines = Array.from(document.querySelectorAll(".vision-line"));
  const visionSegs = Array.from(document.querySelectorAll(".vision-seg"));
  const progressBar = document.getElementById("scrollProgress");
  const dockPct = document.getElementById("dockPct");
  const arches = Array.from(document.querySelectorAll(".arch-curve"));
  const footer = document.getElementById("siteFooter");

  function setMenu(open) {
    if (!menuToggle || !mobileDrawer) return;
    mobileDrawer.classList.toggle("open", open);
    mobileDrawer.setAttribute("aria-hidden", String(!open));
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("menu-lock", open);
  }
  menuToggle?.addEventListener("click", () => setMenu(!mobileDrawer.classList.contains("open")));
  mobileDrawer?.querySelectorAll("a, button").forEach((n) => n.addEventListener("click", () => setMenu(false)));

  let ticking = false;
  function updateScroll() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight || 1;
    const docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    const pct = Math.max(0, Math.min(1, y / docMax));

    header?.classList.toggle("scrolled", y > 24);
    if (progressBar) progressBar.style.transform = `scaleX(${pct})`;
    if (dockPct) dockPct.textContent = `${Math.round(pct * 100)}%`;

    const footerTop = footer ? footer.getBoundingClientRect().top : 9999;
    dock?.classList.toggle("visible", y > vh * 0.65 && footerTop > vh * 0.85);

    if (heroTrack && heroSurface && heroVault && !REDUCED()) {
      const rect = heroTrack.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - vh);
      const hp = Math.max(0, Math.min(1, -rect.top / scrollable));
      const scale = 1 - hp * 0.08;
      const opacity = Math.max(0, 1 - hp * 1.48);
      heroSurface.style.transform = `scale(${scale.toFixed(4)}) translate3d(0, ${(-hp * 24).toFixed(1)}px, 0)`;
      heroSurface.style.borderRadius = `${(hp * 28).toFixed(1)}px`;
      heroSurface.style.opacity = opacity.toFixed(3);
      heroSurface.style.pointerEvents = opacity < 0.12 ? "none" : "auto";
      heroVault.style.opacity = Math.min(1, hp * 1.5).toFixed(3);
      heroVault.style.transform = `translate3d(0, ${((1 - hp) * 28).toFixed(1)}px, 0)`;
      heroVault.setAttribute("aria-hidden", hp < 0.35 ? "true" : "false");
    }

    if (visionTrack && visionLines.length > 0) {
      const vRect = visionTrack.getBoundingClientRect();
      const vScrollable = Math.max(1, vRect.height - vh);
      const vp = Math.max(0, Math.min(0.999, -vRect.top / vScrollable));
      const activeIndex = Math.floor(vp * visionLines.length);
      visionLines.forEach((line, idx) => {
        const isActive = idx === activeIndex;
        line.classList.toggle("active", isActive);
        line.setAttribute("aria-hidden", String(!isActive));
      });
      visionSegs.forEach((seg, idx) => {
        seg.classList.toggle("active", idx === activeIndex);
        seg.classList.toggle("done", idx < activeIndex);
      });
      const vIndex = document.getElementById("visionCounter");
      if (vIndex) vIndex.textContent = `0${activeIndex + 1} / 0${visionLines.length}`;
    }

    if (!REDUCED()) {
      arches.forEach((arch) => {
        const r = arch.getBoundingClientRect();
        const prog = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
        const sy = 1 - Math.abs(prog - 0.5) * 0.55;
        arch.style.transform = `scaleY(${Math.max(0.42, sy).toFixed(3)})`;
      });
    }
  }

  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(updateScroll); } }, { passive: true });
  window.addEventListener("resize", () => requestAnimationFrame(updateScroll), { passive: true });
  updateScroll();

  const reveals = document.querySelectorAll(".reveal");
  if (REDUCED()) reveals.forEach((n) => n.classList.add("in"));
  else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    reveals.forEach((n) => io.observe(n));
  }
}

/* 4. Vision Statements + Clickable Chapter Progress Track */
function renderVision() {
  const host = document.getElementById("visionStatements");
  const track = document.getElementById("visionProgress");
  if (host) {
    host.replaceChildren(
      ...VISION_LINES.map((v, i) =>
        el("div", { class: `vision-line${i === 0 ? " active" : ""}`, "aria-hidden": String(i !== 0) }, [
          el("span", { class: "vision-idx tabular", text: v.index }),
          el("p", { class: "vision-quote", text: v.text }),
          el("p", { class: "vision-sub", text: v.sub }),
        ])
      )
    );
  }
  if (track) {
    track.replaceChildren(
      ...VISION_LINES.map((v, i) =>
        el("button", {
          type: "button",
          class: `vision-seg${i === 0 ? " active" : ""}`,
          "aria-label": `Jump to principle ${v.index}: ${v.text}`,
          text: v.index,
          onClick: () => {
            const sec = document.getElementById("vision");
            if (!sec) return;
            const vh = window.innerHeight || 1;
            const targetY = sec.offsetTop + ((i + 0.15) / VISION_LINES.length) * Math.max(0, sec.offsetHeight - vh);
            window.scrollTo({ top: targetY, behavior: REDUCED() ? "auto" : "smooth" });
            playTick(560 + i * 90, 0.03);
          },
        })
      )
    );
  }
}

/* 5. Single-Active Interactive Labs Matrix */
let activateLabFn = () => {};
function initLabsMatrix() {
  const tabList = document.getElementById("labsTabList");
  const panel = document.getElementById("labsPanel");
  if (!tabList || !panel) return;
  let activeIdx = 0;

  function setLab(idx, focusTab = false) {
    activeIdx = (idx + LAB_ITEMS.length) % LAB_ITEMS.length;
    const item = LAB_ITEMS[activeIdx];
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    tabs.forEach((tab, i) => {
      const selected = i === activeIdx;
      tab.setAttribute("aria-selected", String(selected));
      tab.setAttribute("tabindex", selected ? "0" : "-1");
      tab.classList.toggle("active", selected);
    });
    panel.setAttribute("aria-labelledby", `lab-tab-${item.id}`);
    panel.replaceChildren();
    item.render(panel);
    if (focusTab && tabs[activeIdx]) tabs[activeIdx].focus();
  }
  activateLabFn = (labId) => {
    const idx = LAB_ITEMS.findIndex((x) => x.id === labId);
    if (idx >= 0) setLab(idx, false);
  };

  tabList.replaceChildren();
  LAB_ITEMS.forEach((item, i) => {
    const btn = el("button", {
      type: "button",
      role: "tab",
      id: `lab-tab-${item.id}`,
      "aria-controls": "labsPanel",
      "aria-selected": String(i === 0),
      tabindex: i === 0 ? "0" : "-1",
      class: `lab-row-btn${i === 0 ? " active" : ""}`,
      onClick: () => { setLab(i); playTick(620, 0.025); },
    }, [
      el("span", { class: "lab-row-num tabular", text: item.num }),
      el("span", { class: "lab-row-text" }, [el("strong", { text: item.title }), el("span", { text: item.subtitle })]),
      el("span", { class: "lab-row-mark", "aria-hidden": "true", text: "→" }),
    ]);
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); setLab(activeIdx + 1, true); }
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); setLab(activeIdx - 1, true); }
      else if (e.key === "Home") { e.preventDefault(); setLab(0, true); }
      else if (e.key === "End") { e.preventDefault(); setLab(LAB_ITEMS.length - 1, true); }
    });
    tabList.appendChild(btn);
  });
  setLab(0);
}

/* 6. Capabilities Tracks, Impact 3D-Flip Cards & FAQ Accordion */
function renderTracks() {
  const host = document.getElementById("tracksGrid");
  if (!host) return;
  host.replaceChildren(
    ...TRACKS.map((t) => {
      const orbNode =
        t.orbStyle === "prism"
          ? el("canvas", { id: "trackOrbPrism", class: "track-orb-canvas", width: "160", height: "160", "aria-hidden": "true" })
          : el("div", { class: "track-orb-mono", "aria-hidden": "true" });

      return el("article", { class: `track-card ${t.orbStyle}` }, [
        el("div", { class: "track-head" }, [
          el("div", {}, [el("p", { class: "track-kicker", text: t.eyebrow }), el("h3", { class: "track-title", text: t.title })]),
          orbNode,
        ]),
        el("p", { class: "track-desc", text: t.desc }),
        el("ul", { class: "track-list" }, t.bullets.map((b) => el("li", { text: b }))),
        el("button", {
          type: "button",
          class: `pill-btn ${t.orbStyle === "prism" ? "pill-dark" : "pill-light"} track-cta`,
          text: t.cta,
          onClick: () => {
            const select = document.getElementById("briefKind");
            if (select) { select.value = t.scope; select.dispatchEvent(new Event("input", { bubbles: true })); }
            document.getElementById("contact")?.scrollIntoView({ behavior: REDUCED() ? "auto" : "smooth" });
            setTimeout(() => document.getElementById("briefName")?.focus({ preventScroll: true }), 420);
          },
        }),
      ]);
    })
  );
}

function renderServices() {
  const host = document.getElementById("servicesGrid");
  if (!host) return;
  host.replaceChildren(
    ...SERVICES.map((s) =>
      el("article", { class: "v5-service-card" }, [
        el("div", { class: "v5-service-top" }, [
          el("span", { class: "v5-service-idx tabular", text: s.index }),
          el("span", { class: "v5-service-price tabular", text: s.price }),
        ]),
        el("h3", { class: "v5-service-title", text: s.title }),
        el("p", { class: "v5-service-milestone", text: `${s.milestone} · ${s.timeline}` }),
        el("p", { class: "v5-service-desc", text: s.desc }),
        el("ul", { class: "v5-service-list" }, s.bullets.map((b) => el("li", { text: b }))),
        el("button", {
          type: "button",
          class: "pill-btn pill-dark pill-sm v5-service-cta",
          text: s.cta,
          onClick: () => {
            const select = document.getElementById("briefKind");
            if (select) { select.value = s.scope; select.dispatchEvent(new Event("input", { bubbles: true })); }
            document.getElementById("contact")?.scrollIntoView({ behavior: REDUCED() ? "auto" : "smooth" });
            setTimeout(() => document.getElementById("briefName")?.focus({ preventScroll: true }), 420);
          },
        }),
      ])
    )
  );
}

function renderImpactCards() {
  const host = document.getElementById("impactGrid");
  if (!host) return;
  host.replaceChildren(
    ...IMPACT_CARDS.map((c, idx) => {
      const btn = el("button", {
        type: "button",
        class: `flip-card stagger-${idx}`,
        dataset: { cursor: "FLIP" },
        "aria-pressed": "false",
        "aria-label": `${c.num} ${c.label}. Activate to flip for engineering proof.`,
      }, [
        el("span", { class: "flip-inner" }, [
          el("span", { class: "flip-face flip-front" }, [
            el("span", { class: "flip-idx tabular", text: `0${idx + 1}` }),
            el("strong", { class: "flip-num tabular", text: c.num }),
            el("span", { class: "flip-label", text: c.label }),
            el("span", { class: "flip-hint", text: "Hover or tap to inspect" }),
          ]),
          el("span", { class: "flip-face flip-back" }, [
            el("span", { class: "flip-back-title", text: c.backTitle }),
            el("span", { class: "flip-back-body", text: c.backBody }),
            el("span", { class: "flip-back-foot", text: c.foot }),
          ]),
        ]),
      ]);
      btn.addEventListener("click", () => {
        const flipped = btn.classList.toggle("flipped");
        btn.setAttribute("aria-pressed", String(flipped));
        playTick(flipped ? 720 : 520, 0.032);
      });
      return btn;
    })
  );
}

function renderFaqs() {
  const host = document.getElementById("faqGrid");
  if (!host) return;
  host.replaceChildren(
    ...FAQS.map((item, i) => {
      const panelId = `faq-panel-${i}`;
      const btn = el("button", { type: "button", class: "faq-trigger", "aria-expanded": "false", "aria-controls": panelId }, [
        el("span", { class: "faq-num tabular", text: `0${i + 1}` }),
        el("span", { class: "faq-q", text: item.q }),
        el("span", { class: "faq-plus", "aria-hidden": "true", text: "+" }),
      ]);
      const panel = el("div", { class: "faq-answer-wrap", id: panelId }, [el("div", { class: "faq-answer-inner" }, [el("p", { text: item.a })])]);
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
        panel.classList.toggle("open", !open);
        playTick(open ? 520 : 660, 0.025);
      });
      return el("div", { class: "faq-item" }, [btn, panel]);
    })
  );
}

/* 7. Filterable Work Index Ledger */
let setFilterFn = () => {};
function initWorkIndex() {
  const body = document.getElementById("indexBody");
  const filterWrap = document.getElementById("indexFilters");
  if (!body || !filterWrap) return;
  const params = new URLSearchParams(window.location.search);
  let activeFilter = ["all", "ai", "transit", "utilities"].includes(params.get("filter")) ? params.get("filter") : "all";

  function render() {
    filterWrap.querySelectorAll("button").forEach((b) => {
      const a = b.dataset.filter === activeFilter;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
    const filtered = PROJECTS.filter((p) => activeFilter === "all" || p.filterKey === activeFilter);
    body.replaceChildren(
      ...filtered.map((p) => {
        const links = [el("a", { class: "ledger-link", href: p.url, target: "_blank", rel: "noopener noreferrer" }, "Visit ↗")];
        if (p.repo) links.push(el("a", { class: "ledger-link subtle", href: p.repo, target: "_blank", rel: "noopener noreferrer" }, "GitHub"));
        return el("tr", {}, [
          el("td", {}, [el("button", { type: "button", class: "ledger-name-btn", dataset: { cursor: "INSPECT" }, onClick: (e) => openCaseDrawer(p.id, e.currentTarget) }, [el("strong", { text: p.name }), el("span", { text: p.tagline })])]),
          el("td", { class: "muted-cell", text: p.category }),
          el("td", { class: "muted-cell mono-cell", text: p.stack }),
          el("td", {}, [el("span", { class: "status-chip" }, [el("span", { class: "live-dot", "aria-hidden": "true" }), p.status])]),
          el("td", { class: "right-col" }, [el("div", { class: "ledger-actions" }, links)]),
        ]);
      })
    );
  }
  setFilterFn = (next, syncUrl = true) => {
    activeFilter = next;
    render();
    playTick(600, 0.025);
    if (syncUrl && window.history?.replaceState) {
      const url = new URL(window.location.href);
      if (next === "all") url.searchParams.delete("filter");
      else url.searchParams.set("filter", next);
      window.history.replaceState({}, "", url.toString());
    }
  };
  filterWrap.querySelectorAll("[data-filter]").forEach((btn) => btn.addEventListener("click", () => setFilterFn(btn.dataset.filter, true)));
  render();
}

/* 8. Accessible Case Notes Drawer */
let lastDrawerTrigger = null;
const backdrop = document.getElementById("drawerBackdrop");
const drawer = document.getElementById("caseDrawer");

function setPageInert(isInert) {
  ["siteHeader", "mainContent", "siteFooter", "floatingDock"].forEach((id) => {
    const node = document.getElementById(id);
    if (node) node.inert = isInert;
  });
}

function openCaseDrawer(id, triggerEl) {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p || !backdrop || !drawer) return;
  lastDrawerTrigger = triggerEl || document.activeElement;
  document.getElementById("drawerCat").textContent = `${p.category} · ${p.status}`;
  document.getElementById("drawerTitle").textContent = p.name;

  const body = document.getElementById("drawerBody");
  const blocks = [];
  if (p.image) {
    const isPortrait = p.imageH > p.imageW;
    blocks.push(
      el("figure", { class: `drawer-figure${isPortrait ? " portrait" : ""}` }, [
        el("img", { src: p.image, alt: p.imageAlt || `${p.name} screenshot`, width: String(p.imageW || 1280), height: String(p.imageH || 800), loading: "eager" }),
      ])
    );
  }
  const addSec = (title, content, list = false) => {
    blocks.push(el("section", { class: "drawer-sec" }, [el("h3", { text: title }), list ? el("ul", {}, content.map((l) => el("li", { text: l }))) : el("p", { text: content })]));
  };
  addSec("Overview", p.summary);
  addSec("Problem solved", p.problem);
  addSec("Architecture", p.architecture, true);
  addSec("Highlights", p.highlights, true);
  addSec("Scope & honest limits", p.limits);
  addSec("Primary stack", p.stack);
  body.replaceChildren(...blocks);

  const foot = document.getElementById("drawerFoot");
  const actions = [el("a", { class: "pill-btn pill-light", href: p.url, target: "_blank", rel: "noopener noreferrer" }, `Open ${p.name} ↗`)];
  if (p.repo) actions.push(el("a", { class: "pill-btn pill-outline-dark", href: p.repo, target: "_blank", rel: "noopener noreferrer" }, "View source"));
  actions.push(el("button", { type: "button", class: "pill-btn pill-outline-dark", text: "Open lab", onClick: () => { closeCaseDrawer(); activateLabFn(p.labId); document.getElementById("labs")?.scrollIntoView({ behavior: REDUCED() ? "auto" : "smooth" }); } }));
  foot.replaceChildren(...actions);

  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
  document.body.classList.add("menu-lock");
  setPageInert(true);
  playTick(680, 0.032);

  if (window.history?.replaceState) {
    const url = new URL(window.location.href);
    url.hash = `case=${encodeURIComponent(p.id)}`;
    window.history.replaceState({}, "", url.toString());
  }
  document.getElementById("drawerClose")?.focus();
}

function closeCaseDrawer() {
  if (!backdrop || !backdrop.classList.contains("open")) return;
  backdrop.classList.remove("open");
  backdrop.setAttribute("aria-hidden", "true");
  document.body.classList.remove("menu-lock");
  setPageInert(false);
  if (window.location.hash.startsWith("#case=") && window.history?.replaceState) {
    const url = new URL(window.location.href);
    url.hash = "";
    window.history.replaceState({}, "", url.toString());
  }
  if (lastDrawerTrigger && typeof lastDrawerTrigger.focus === "function") lastDrawerTrigger.focus();
}

/* 9. Instant Zero-Animation Cmd+K Command Palette */
function initCommandPalette({ setPalette, engineControls, triggerRipple, v5, terminal }) {
  const modal = document.getElementById("cmdPalette");
  const input = document.getElementById("cmdInput");
  const list = document.getElementById("cmdList");
  if (!modal || !input || !list) return { open() {} };
  let prevFocus = null;
  let activeIdx = 0;

  const actions = [
    { group: "Navigate", label: "Work showcase (8 products)", hint: "#work", run: () => document.getElementById("work")?.scrollIntoView() },
    { group: "Navigate", label: "Architecture constellation", hint: "#architecture", run: () => document.getElementById("architecture")?.scrollIntoView() },
    { group: "Navigate", label: "Interactive product labs", hint: "#labs", run: () => document.getElementById("labs")?.scrollIntoView() },
    { group: "Navigate", label: "Services & Pricing (Bivreno)", hint: "#capabilities", run: () => document.getElementById("capabilities")?.scrollIntoView() },
    { group: "Navigate", label: "Work index ledger", hint: "#index", run: () => document.getElementById("index")?.scrollIntoView() },
    { group: "Navigate", label: "Contact & project brief", hint: "#contact", run: () => document.getElementById("contact")?.scrollIntoView() },
    { group: "Palette", label: "Palette: Pearl (Warm Porcelain)", hint: "Light", run: () => setPalette("pearl", true) },
    { group: "Palette", label: "Palette: Sage (Botanical Mist)", hint: "Light", run: () => setPalette("sage", true) },
    { group: "Palette", label: "Palette: Sky (Nordic Cloud)", hint: "Light", run: () => setPalette("sky", true) },
    { group: "Palette", label: "Palette: Blush (Rose Quartz)", hint: "Light", run: () => setPalette("blush", true) },
    { group: "Camera", label: "Camera: Hero (Centered)", hint: "hero", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); v5?.setCamPreset?.("hero"); } },
    { group: "Camera", label: "Camera: Aerial (Archipelago)", hint: "aerial", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); v5?.setCamPreset?.("aerial"); } },
    { group: "Camera", label: "Camera: Macro (Sculpture Detail)", hint: "macro", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); v5?.setCamPreset?.("macro"); } },
    { group: "Camera", label: "Camera: Horizon (Water Skim)", hint: "horizon", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); v5?.setCamPreset?.("horizon"); } },
    { group: "Engine", label: "Open 3D Engine Studio", hint: "Lab", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); engineControls.setLabOpen(true, true); } },
    { group: "Engine", label: "Geometry: Torus Knot", hint: "knot", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); engineControls.setGeometry("knot", true); } },
    { group: "Engine", label: "Geometry: Crystal Monolith", hint: "crystal", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); engineControls.setGeometry("crystal", true); } },
    { group: "Engine", label: "Geometry: Gyro Gimbal Core", hint: "gyro", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); engineControls.setGeometry("gyro", true); } },
    { group: "Engine", label: "Material: Titanium", hint: "PBR", run: () => engineControls.setMaterial("titanium", true) },
    { group: "Engine", label: "Material: Glass", hint: "PBR", run: () => engineControls.setMaterial("glass", true) },
    { group: "Engine", label: "Material: Obsidian", hint: "PBR", run: () => engineControls.setMaterial("obsidian", true) },
    { group: "Engine", label: "Material: Copper", hint: "PBR", run: () => engineControls.setMaterial("copper", true) },
    { group: "Engine", label: "Grade: Pearl (Daylight)", hint: "LUT", run: () => engineControls.setGrade("pearl", true) },
    { group: "Engine", label: "Grade: Cobalt (Nordic Sky)", hint: "LUT", run: () => engineControls.setGrade("cobalt", true) },
    { group: "Engine", label: "Grade: Teal & Amber", hint: "LUT", run: () => engineControls.setGrade("tealAmber", true) },
    { group: "Engine", label: "Grade: Noir (Silver Mist)", hint: "LUT", run: () => engineControls.setGrade("noir", true) },
    { group: "Engine", label: "Grade: Prism (Pastel)", hint: "LUT", run: () => engineControls.setGrade("prism", true) },
    { group: "Engine", label: "Quality: Auto (Adaptive)", hint: "Perf", run: () => engineControls.setQuality("auto", true) },
    { group: "Engine", label: "Quality: Ultra (HDR Full)", hint: "Perf", run: () => engineControls.setQuality("ultra", true) },
    { group: "Engine", label: "Quality: Balanced", hint: "Perf", run: () => engineControls.setQuality("balanced", true) },
    { group: "Engine", label: "Quality: Lite (Low-End Fast)", hint: "Perf", run: () => engineControls.setQuality("lite", true) },
    { group: "Engine", label: "Trigger Water Ripple", hint: "Water", run: () => { window.scrollTo({ top: 0, behavior: REDUCED() ? "auto" : "smooth" }); triggerRipple(0.5, 0.56); } },
    { group: "Studio", label: "Share Bento Card PNG", hint: "1200×630", run: () => v5?.openShare?.() },
    { group: "Studio", label: "Send a Spark", hint: "Local ✨", run: () => v5?.triggerSpark?.() },
    { group: "Studio", label: "Toggle Ambient Chime", hint: "Fmaj9", run: () => v5?.toggleAmbient?.() },
    { group: "System", label: "Toggle Telemetry HUD Overlay", hint: "H", run: () => document.querySelector("[data-toggle-hud]")?.click() },
    { group: "System", label: "Open Kishan OS Terminal", hint: "`", run: () => terminal.open() },
    { group: "Export", label: "Download plain-text portfolio summary (.txt)", hint: "Blob", run: () => downloadSummaryFile(showToast) },
    { group: "Actions", label: "Copy email (kishan.kumar.in@outlook.com)", hint: "Clipboard", run: () => copyEmail() },
    ...PROJECTS.map((p) => ({ group: "Case notes", label: `${p.name} — ${p.category}`, hint: p.badge, run: () => openCaseDrawer(p.id, null) })),
    { group: "Legal", label: "Privacy Policy (Bivreno)", hint: "policy", run: () => { window.location.href = "./privacy.html"; } },
    { group: "Legal", label: "Terms & Conditions (Bivreno)", hint: "policy", run: () => { window.location.href = "./terms.html"; } },
    { group: "Legal", label: "Refund & Cancellation Policy", hint: "policy", run: () => { window.location.href = "./refund.html"; } },
    { group: "Legal", label: "Service Delivery Policy", hint: "policy", run: () => { window.location.href = "./delivery.html"; } },
    { group: "Links", label: "Open GitHub (@KishanKumar-in)", hint: "External ↗", run: () => window.open(PROFILE.github, "_blank", "noopener,noreferrer") },
    { group: "Links", label: "Open Buy Me a Coffee", hint: "External ↗", run: () => window.open(PROFILE.buyMeACoffee, "_blank", "noopener,noreferrer") },
  ];

  let visible = actions;
  function renderList() {
    const q = input.value.trim().toLowerCase();
    visible = q ? actions.filter((a) => `${a.group} ${a.label} ${a.hint}`.toLowerCase().includes(q)) : actions;
    activeIdx = Math.min(activeIdx, Math.max(0, visible.length - 1));
    if (!visible.length) {
      list.replaceChildren(el("li", { class: "cmd-empty", text: "No matching command. Try “terminal”, “chrome”, or “kagazflow”." }));
      return;
    }
    list.replaceChildren(
      ...visible.map((a, i) =>
        el("li", { role: "option", "aria-selected": String(i === activeIdx) }, [
          el("button", {
            type: "button",
            class: `cmd-item${i === activeIdx ? " active" : ""}`,
            onMouseEnter: () => { activeIdx = i; list.querySelectorAll(".cmd-item").forEach((n, idx) => n.classList.toggle("active", idx === activeIdx)); },
            onClick: () => { close(); a.run(); },
          }, [el("span", { class: "cmd-main" }, [el("span", { class: "cmd-grp", text: a.group }), el("strong", { text: a.label })]), el("span", { class: "cmd-hint tabular", text: a.hint })]),
        ])
      )
    );
  }
  function open() {
    if (modal.classList.contains("open")) return;
    prevFocus = document.activeElement;
    input.value = "";
    activeIdx = 0;
    renderList();
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    setPageInert(true);
    input.focus();
  }
  function close() {
    if (!modal.classList.contains("open")) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (!backdrop?.classList.contains("open")) setPageInert(false);
    if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
  }
  input.addEventListener("input", () => { activeIdx = 0; renderList(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); activeIdx = (activeIdx + 1) % Math.max(1, visible.length); renderList(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); activeIdx = (activeIdx - 1 + visible.length) % Math.max(1, visible.length); renderList(); }
    else if (e.key === "Enter" && visible[activeIdx]) { e.preventDefault(); const c = visible[activeIdx]; close(); c.run(); }
  });
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.querySelectorAll("[data-open-cmd]").forEach((btn) => btn.addEventListener("click", open));
  document.getElementById("cmdClose")?.addEventListener("click", close);
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); modal.classList.contains("open") ? close() : open(); }
    else if (e.key === "Escape") { if (modal.classList.contains("open")) close(); else if (backdrop?.classList.contains("open")) closeCaseDrawer(); }
  });
  return { open, close };
}

/* 10. Contact Brief & Summary Export */
async function copyEmail() {
  try { await navigator.clipboard.writeText(PROFILE.email); showToast(`Copied ${PROFILE.email}`); playTick(760, 0.035); }
  catch { showToast(`Email: ${PROFILE.email}`); }
}

function initContact() {
  document.querySelectorAll("[data-copy-email]").forEach((b) => b.addEventListener("click", copyEmail));
  document.querySelectorAll("[data-download-summary]").forEach((b) => b.addEventListener("click", () => downloadSummaryFile(showToast)));
  const form = document.getElementById("briefForm");
  const feedback = document.getElementById("briefFeedback");
  const mailLink = document.getElementById("emailBriefLink");
  if (!form || !feedback || !mailLink) return;
  const buildBrief = () => {
    const name = document.getElementById("briefName")?.value.trim() || "Someone";
    const kind = document.getElementById("briefKind")?.value || "Full-stack MVP";
    const note = document.getElementById("briefNote")?.value.trim() || "(Details to follow)";
    return `Hi ${PROFILE.brand} (${PROFILE.name}),\n\nName: ${name}\nService / project type: ${kind}\nDetails: ${note}\n`;
  };
  const syncMail = () => {
    const kind = document.getElementById("briefKind")?.value || "Project";
    mailLink.href = `mailto:${encodeURIComponent(PROFILE.email)}?subject=${encodeURIComponent(`Bivreno inquiry: ${kind}`)}&body=${encodeURIComponent(buildBrief())}`;
  };
  form.addEventListener("input", syncMail);
  syncMail();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    try { await navigator.clipboard.writeText(buildBrief()); feedback.textContent = "Project brief copied. Paste it anywhere or open the email draft."; showToast("Brief copied to clipboard"); playTick(760, 0.04); }
    catch { feedback.textContent = "Clipboard blocked — use “Open email draft” or copy manually."; }
  });
}

/* Boot v5.2 — Bivreno */
renderMarquee();
renderVision();
renderTracks();
renderServices();
renderImpactCards();
renderFaqs();
initLabsMatrix();
initWorkIndex();
initPlateGalleries();
initConstellation(openCaseDrawer);
initContact();

document.getElementById("drawerClose")?.addEventListener("click", closeCaseDrawer);
backdrop?.addEventListener("click", (e) => { if (e.target === backdrop) closeCaseDrawer(); });
document.querySelectorAll("[data-open-case]").forEach((b) => b.addEventListener("click", () => openCaseDrawer(b.dataset.openCase, b)));
if (window.location.hash.startsWith("#case=")) {
  const cid = decodeURIComponent(window.location.hash.slice(6));
  if (PROJECTS.some((p) => p.id === cid)) setTimeout(() => openCaseDrawer(cid, null), 120);
}

const heroCanvas = document.getElementById("heroEngineCanvas");
// Lightweight proxy so ALL controls work immediately before the deferred 3D engine mounts!
let liveHeroEngine = null;
const pendingEngineState = {
  geometry: "knot",
  material: "titanium",
  grade: "pearl",
  palette: document.documentElement.getAttribute("data-palette") || "pearl",
  cameraPreset: "hero",
  quality: "auto",
  params: {},
  dark: false,
};
const heroEngineProxy = {
  get renderer() { return liveHeroEngine?.renderer || "WebGL2-HDR"; },
  setGeometry(name) { pendingEngineState.geometry = name; liveHeroEngine?.setGeometry?.(name); },
  setMaterial(name) { pendingEngineState.material = name; liveHeroEngine?.setMaterial?.(name); },
  setGrade(name) { pendingEngineState.grade = name; liveHeroEngine?.setGrade?.(name); },
  setPaletteTint(name) { pendingEngineState.palette = name; liveHeroEngine?.setPaletteTint?.(name); },
  setCameraPreset(name) { pendingEngineState.cameraPreset = name; liveHeroEngine?.setCameraPreset?.(name); },
  setQuality(mode) { pendingEngineState.quality = mode; liveHeroEngine?.setQuality?.(mode); },
  setParams(partial) { Object.assign(pendingEngineState.params, partial); liveHeroEngine?.setParams?.(partial); },
  setDark(bool) { pendingEngineState.dark = Boolean(bool); liveHeroEngine?.setDark?.(bool); },
  triggerRipple(nx, ny) { liveHeroEngine?.triggerRipple?.(nx, ny); },
  getTelemetry() { return liveHeroEngine?.getTelemetry?.() || null; },
  resize() { liveHeroEngine?.resize?.(); },
  destroy() { liveHeroEngine?.destroy?.(); },
};

// Decorative icons render in crisp Canvas2D (frees 2 entire WebGL2 contexts on low-end GPUs!)
const navOrb = mountPrismOrb(document.getElementById("navOrbCanvas"), { dark: false, mode: 0, force2D: true });
const trackOrb = mountPrismOrb(document.getElementById("trackOrbPrism"), { dark: false, mode: 3, force2D: true });
mountWarpField(document.getElementById("visionWarpCanvas"));
mountContourCanvas(document.getElementById("bentoContourCanvas"), { lines: 11, nodes: true });
mountContourCanvas(document.getElementById("ethosContourCanvas"), { lines: 16, nodes: true });

const triggerRipple = (nx, ny) => heroEngineProxy.triggerRipple(nx, ny);
const engineName = "WebGL2-HDR";

initSoundToggle(showToast);
const engineControls = initEngineControls(heroEngineProxy, showToast);
const setPalette = initPaletteSwitcher([heroEngineProxy, navOrb, trackOrb], showToast);
const setHud = initHudOverlay(showToast, () => heroEngineProxy.getTelemetry());
initKineticName();
initLightbox();
let cmdApi = { open() {} };
const v5 = initV5Polish({
  engine: heroEngineProxy,
  openCmd: () => cmdApi.open(),
  showToast,
  playTick,
  projects: PROJECTS,
  profile: PROFILE,
});
const terminal = initTerminal({ openCaseDrawer, setPalette, engineControls, setHud, triggerRipple, v5, showToast, rendererName: engineName });
cmdApi = initCommandPalette({ setPalette, engineControls, triggerRipple, v5, terminal });
initTelemetryAndSpy(engineName);
initPointerReticle();
initSmartCursorAndTilt();
initNavigationAndScroll();

// Non-blocking deferred hero 3D boot so first paint & UI stay instant even on slow/software GPUs
if (heroCanvas) {
  requestAnimationFrame(() => {
    setTimeout(() => {
      try {
        liveHeroEngine = createEngine3D(heroCanvas, {
          dark: false,
          grade: pendingEngineState.grade,
          quality: pendingEngineState.quality,
          onQualityChange: (tier) => {
            applyQualityTierUi(tier, pendingEngineState.quality);
            engineControls.syncFromTelemetry();
          },
        });
        if (pendingEngineState.geometry !== "knot") liveHeroEngine.setGeometry?.(pendingEngineState.geometry);
        if (pendingEngineState.material !== "titanium") liveHeroEngine.setMaterial?.(pendingEngineState.material);
        if (pendingEngineState.palette) liveHeroEngine.setPaletteTint?.(pendingEngineState.palette);
        if (pendingEngineState.cameraPreset !== "hero") liveHeroEngine.setCameraPreset?.(pendingEngineState.cameraPreset);
        if (Object.keys(pendingEngineState.params).length > 0) liveHeroEngine.setParams?.(pendingEngineState.params);

        const tel = liveHeroEngine.getTelemetry?.();
        const activeRenderer = liveHeroEngine.renderer || tel?.renderer || "WebGL2";
        document.querySelectorAll("[data-renderer-badge]").forEach((n) => (n.textContent = activeRenderer));
        if (tel?.effectiveQuality) applyQualityTierUi(tel.effectiveQuality, tel.qualityMode || pendingEngineState.quality);
        engineControls.syncFromTelemetry();
        heroCanvas.dataset.engineReady = "true";
      } catch {
        applyQualityTierUi("lite", pendingEngineState.quality);
        document.querySelectorAll("[data-renderer-badge]").forEach((n) => (n.textContent = "Canvas2D"));
        heroCanvas.dataset.engineReady = "true";
      }
    }, 0);
  });
}

window.addEventListener("resize", () => heroEngineProxy.resize(), { passive: true });
window.addEventListener("pagehide", () => heroEngineProxy.destroy());
