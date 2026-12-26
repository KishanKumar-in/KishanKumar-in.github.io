/**
 * Kishan Kumar Portfolio — Interactive UI & Motion Orchestrator
 * Zero external runtime dependencies. Strictly DOM-safe (no innerHTML).
 */
import {
  PROFILE,
  PROJECTS,
  VISION_LINES,
  IMPACT_CARDS,
  TRACKS,
  FAQS,
  el,
} from "./data.js";
import { LAB_ITEMS } from "./labs.js";
import { mountPrismOrb, mountContourCanvas } from "./shader.js";

const REDUCED = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE_POINTER = () =>
  window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* -----------------------------------------------------------
   Toast helper (aria-live="polite", interruptible timeout)
----------------------------------------------------------- */
let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("visible");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("visible");
  }, 2600);
}

/* -----------------------------------------------------------
   1. WebGL2 Prism Orb & Ambient Contour Canvases
----------------------------------------------------------- */
function initVisuals() {
  mountPrismOrb(document.getElementById("heroOrbCanvas"), { dark: false });
  mountPrismOrb(document.getElementById("navOrbCanvas"), { dark: false });
  mountPrismOrb(document.getElementById("trackOrbPrism"), { dark: false });
  mountContourCanvas(document.getElementById("bentoContourCanvas"), {
    lines: 11,
    nodes: true,
    stroke: "rgba(255,255,255,0.11)",
    accentStroke: "rgba(205,226,255,0.22)",
  });
  mountContourCanvas(document.getElementById("visionContourCanvas"), {
    lines: 18,
    nodes: false,
    stroke: "rgba(255,255,255,0.065)",
    accentStroke: "rgba(205,226,255,0.16)",
  });
  mountContourCanvas(document.getElementById("ethosContourCanvas"), {
    lines: 16,
    nodes: true,
    stroke: "rgba(255,255,255,0.09)",
    accentStroke: "rgba(215,198,255,0.22)",
  });
}

/* -----------------------------------------------------------
   2. Precision Difference Crosshair Reticle + Magnetic CTAs
----------------------------------------------------------- */
function initPointerCraft() {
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
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      const hx = reticle.querySelector(".reticle-h");
      const vy = reticle.querySelector(".reticle-v");
      const dot = reticle.querySelector(".reticle-dot");
      if (hx) hx.style.transform = `translate3d(0, ${cy}px, 0)`;
      if (vy) vy.style.transform = `translate3d(${cx}px, 0, 0)`;
      if (dot) dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = null;
      }
    };

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        tx = e.clientX;
        ty = e.clientY;
        if (!active) {
          active = true;
          reticle.classList.add("ready");
        }
        if (!raf) raf = requestAnimationFrame(tick);
      },
      { passive: true }
    );

    window.addEventListener("pointerleave", () => {
      reticle.classList.remove("ready");
      active = false;
    });

    document.addEventListener("pointerover", (e) => {
      const hit = e.target.closest("a, button, input, select, textarea, summary");
      reticle.classList.toggle("hovering", Boolean(hit));
    });
  }

  // Subtle magnetic pull capped <= 5px on hero & dock primary pills
  document.querySelectorAll(".magnetic").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width * 0.5)) * 0.12;
      const dy = (e.clientY - (rect.top + rect.height * 0.5)) * 0.18;
      const cx = Math.max(-5, Math.min(5, dx));
      const cy = Math.max(-4, Math.min(4, dy));
      btn.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    });
    btn.addEventListener("pointerleave", () => {
      btn.style.transform = "";
    });
  });
}

/* -----------------------------------------------------------
   3. Header Mobile Menu & Scroll Choreography
   - Hero track reveal -> Flagship Vault
   - Vision sticky 4-statement progression
   - Curved arch scale flattening
   - Floating bottom optical dock hysteresis
   - Scroll progress hairline + readout
----------------------------------------------------------- */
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

  menuToggle?.addEventListener("click", () => {
    setMenu(!mobileDrawer.classList.contains("open"));
  });
  mobileDrawer?.querySelectorAll("a, button").forEach((node) => {
    node.addEventListener("click", () => setMenu(false));
  });

  // Scroll-linked rAF batching (no layout reads mixed with writes)
  let ticking = false;
  function updateScroll() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight || 1;
    const docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    const pct = Math.max(0, Math.min(1, y / docMax));

    // Top bar frosted elevation
    header?.classList.toggle("scrolled", y > 24);

    // Top progress hairline & dock telemetry
    if (progressBar) progressBar.style.transform = `scaleX(${pct})`;
    if (dockPct) dockPct.textContent = `${Math.round(pct * 100)}%`;

    // Floating dock hysteresis: reveal after hero intro, hide near footer
    const footerTop = footer ? footer.getBoundingClientRect().top : 9999;
    const showDock = y > vh * 0.65 && footerTop > vh * 0.85;
    dock?.classList.toggle("visible", showDock);

    // Hero sticky reveal -> 2x2 Flagship Vault
    if (heroTrack && heroSurface && heroVault && !REDUCED()) {
      const rect = heroTrack.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - vh);
      const hp = Math.max(0, Math.min(1, -rect.top / scrollable));
      const scale = 1 - hp * 0.08;
      const radius = hp * 28;
      const opacity = Math.max(0, 1 - hp * 1.45);
      heroSurface.style.transform = `scale(${scale.toFixed(4)}) translate3d(0, ${(-hp * 24).toFixed(1)}px, 0)`;
      heroSurface.style.borderRadius = `${radius.toFixed(1)}px`;
      heroSurface.style.opacity = opacity.toFixed(3);
      heroSurface.style.pointerEvents = opacity < 0.12 ? "none" : "auto";
      heroVault.style.opacity = Math.min(1, hp * 1.45).toFixed(3);
      heroVault.style.transform = `translate3d(0, ${((1 - hp) * 32).toFixed(1)}px, 0)`;
      heroVault.setAttribute("aria-hidden", hp < 0.35 ? "true" : "false");
    }

    // Vision sticky statement progression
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
      const vIndex = document.getElementById("visionCounter");
      if (vIndex) vIndex.textContent = `0${activeIndex + 1} / 0${visionLines.length}`;
    }

    // Curved arches gently flatten as they cross the viewport
    if (!REDUCED()) {
      arches.forEach((arch) => {
        const r = arch.getBoundingClientRect();
        const prog = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
        const sy = 1 - Math.abs(prog - 0.5) * 0.55;
        arch.style.transform = `scaleY(${Math.max(0.42, sy).toFixed(3)})`;
      });
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScroll);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", () => requestAnimationFrame(updateScroll), { passive: true });
  updateScroll();

  // Gentle scroll reveal for editorial plates & bento (compositor transform/opacity)
  const reveals = document.querySelectorAll(".reveal");
  if (REDUCED()) {
    reveals.forEach((node) => node.classList.add("in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach((node) => io.observe(node));
  }
}

/* -----------------------------------------------------------
   4. Featured Work Showcase (Real plates + Filter sync)
----------------------------------------------------------- */
function renderVision() {
  const host = document.getElementById("visionStatements");
  if (!host) return;
  host.replaceChildren(
    ...VISION_LINES.map((v, i) =>
      el(
        "div",
        { class: `vision-line${i === 0 ? " active" : ""}`, "aria-hidden": String(i !== 0) },
        [
          el("span", { class: "vision-idx tabular", text: v.index }),
          el("p", { class: "vision-quote", text: v.text }),
          el("p", { class: "vision-sub", text: v.sub }),
        ]
      )
    )
  );
}

/* -----------------------------------------------------------
   5. Single-Active WAI-ARIA Interactive Labs Matrix
   (Fixes Sourav's overlapping active rows bug completely!)
----------------------------------------------------------- */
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
    const btn = el(
      "button",
      {
        type: "button",
        role: "tab",
        id: `lab-tab-${item.id}`,
        "aria-controls": "labsPanel",
        "aria-selected": String(i === 0),
        tabindex: i === 0 ? "0" : "-1",
        class: `lab-row-btn${i === 0 ? " active" : ""}`,
        onClick: () => setLab(i),
      },
      [
        el("span", { class: "lab-row-num tabular", text: item.num }),
        el("span", { class: "lab-row-text" }, [
          el("strong", { text: item.title }),
          el("span", { text: item.subtitle }),
        ]),
        el("span", { class: "lab-row-mark", "aria-hidden": "true", text: "→" }),
      ]
    );

    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        setLab(activeIdx + 1, true);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        setLab(activeIdx - 1, true);
      } else if (e.key === "Home") {
        e.preventDefault();
        setLab(0, true);
      } else if (e.key === "End") {
        e.preventDefault();
        setLab(LAB_ITEMS.length - 1, true);
      }
    });

    tabList.appendChild(btn);
  });

  setLab(0);
}

/* -----------------------------------------------------------
   6. Capabilities Tracks, 3D-Flip Impact Cards & FAQ Accordion
----------------------------------------------------------- */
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
          el("div", {}, [
            el("p", { class: "track-kicker", text: t.eyebrow }),
            el("h3", { class: "track-title", text: t.title }),
          ]),
          orbNode,
        ]),
        el("p", { class: "track-desc", text: t.desc }),
        el(
          "ul",
          { class: "track-list" },
          t.bullets.map((b) => el("li", { text: b }))
        ),
        el("button", {
          type: "button",
          class: `pill-btn ${t.orbStyle === "prism" ? "pill-dark" : "pill-light"} track-cta`,
          text: t.cta,
          onClick: () => {
            const select = document.getElementById("briefKind");
            if (select) {
              select.value = t.scope;
              select.dispatchEvent(new Event("input", { bubbles: true }));
            }
            document.getElementById("contact")?.scrollIntoView({ behavior: REDUCED() ? "auto" : "smooth" });
            setTimeout(() => document.getElementById("briefName")?.focus({ preventScroll: true }), 420);
          },
        }),
      ]);
    })
  );
}

function renderImpactCards() {
  const host = document.getElementById("impactGrid");
  if (!host) return;
  host.replaceChildren(
    ...IMPACT_CARDS.map((c, idx) => {
      const btn = el(
        "button",
        {
          type: "button",
          class: `flip-card stagger-${idx}`,
          "aria-pressed": "false",
          "aria-label": `${c.num} ${c.label}. Activate to flip for engineering proof.`,
        },
        [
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
        ]
      );
      btn.addEventListener("click", () => {
        const flipped = btn.classList.toggle("flipped");
        btn.setAttribute("aria-pressed", String(flipped));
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
      const btn = el(
        "button",
        {
          type: "button",
          class: "faq-trigger",
          "aria-expanded": "false",
          "aria-controls": panelId,
        },
        [
          el("span", { class: "faq-num tabular", text: `0${i + 1}` }),
          el("span", { class: "faq-q", text: item.q }),
          el("span", { class: "faq-plus", "aria-hidden": "true", text: "+" }),
        ]
      );
      const panel = el("div", { class: "faq-answer-wrap", id: panelId }, [
        el("div", { class: "faq-answer-inner" }, [el("p", { text: item.a })]),
      ]);
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
        panel.classList.toggle("open", !open);
      });
      return el("div", { class: "faq-item" }, [btn, panel]);
    })
  );
}

/* -----------------------------------------------------------
   7. Filterable Work Index Ledger (with URL ?filter= sync)
----------------------------------------------------------- */
let setFilterFn = () => {};

function initWorkIndex() {
  const body = document.getElementById("indexBody");
  const filterWrap = document.getElementById("indexFilters");
  if (!body || !filterWrap) return;

  const params = new URLSearchParams(window.location.search);
  let activeFilter = ["all", "ai", "transit", "utilities"].includes(params.get("filter"))
    ? params.get("filter")
    : "all";

  function render() {
    filterWrap.querySelectorAll("button").forEach((b) => {
      const a = b.dataset.filter === activeFilter;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });

    const filtered = PROJECTS.filter((p) => activeFilter === "all" || p.filterKey === activeFilter);
    body.replaceChildren(
      ...filtered.map((p) => {
        const links = [
          el(
            "a",
            { class: "ledger-link", href: p.url, target: "_blank", rel: "noopener noreferrer" },
            "Visit ↗"
          ),
        ];
        if (p.repo) {
          links.push(
            el(
              "a",
              { class: "ledger-link subtle", href: p.repo, target: "_blank", rel: "noopener noreferrer" },
              "GitHub"
            )
          );
        }

        return el("tr", {}, [
          el("td", {}, [
            el(
              "button",
              {
                type: "button",
                class: "ledger-name-btn",
                onClick: (e) => openCaseDrawer(p.id, e.currentTarget),
              },
              [el("strong", { text: p.name }), el("span", { text: p.tagline })]
            ),
          ]),
          el("td", { class: "muted-cell", text: p.category }),
          el("td", { class: "muted-cell mono-cell", text: p.stack }),
          el("td", {}, [
            el("span", { class: "status-chip" }, [
              el("span", { class: "live-dot", "aria-hidden": "true" }),
              p.status,
            ]),
          ]),
          el("td", { class: "right-col" }, [el("div", { class: "ledger-actions" }, links)]),
        ]);
      })
    );
  }

  setFilterFn = (next, syncUrl = true) => {
    activeFilter = next;
    render();
    if (syncUrl && window.history?.replaceState) {
      const url = new URL(window.location.href);
      if (next === "all") url.searchParams.delete("filter");
      else url.searchParams.set("filter", next);
      window.history.replaceState({}, "", url.toString());
    }
  };

  filterWrap.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => setFilterFn(btn.dataset.filter, true));
  });

  render();
}

/* -----------------------------------------------------------
   8. Accessible Case Notes Drawer (Focus trap, Escape, #case=)
----------------------------------------------------------- */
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
        el("img", {
          src: p.image,
          alt: p.imageAlt || `${p.name} screenshot`,
          width: String(p.imageW || 1280),
          height: String(p.imageH || 800),
          loading: "eager",
        }),
      ])
    );
  }

  const addSec = (title, content, list = false) => {
    blocks.push(
      el("section", { class: "drawer-sec" }, [
        el("h3", { text: title }),
        list ? el("ul", {}, content.map((l) => el("li", { text: l }))) : el("p", { text: content }),
      ])
    );
  };

  addSec("Overview", p.summary);
  addSec("Problem solved", p.problem);
  addSec("Architecture", p.architecture, true);
  addSec("Highlights", p.highlights, true);
  addSec("Scope & honest limits", p.limits);
  addSec("Primary stack", p.stack);
  body.replaceChildren(...blocks);

  const foot = document.getElementById("drawerFoot");
  const actions = [
    el("a", { class: "pill-btn pill-light", href: p.url, target: "_blank", rel: "noopener noreferrer" }, `Open ${p.name} ↗`),
  ];
  if (p.repo) {
    actions.push(
      el("a", { class: "pill-btn pill-outline-dark", href: p.repo, target: "_blank", rel: "noopener noreferrer" }, "View source")
    );
  }
  actions.push(
    el("button", {
      type: "button",
      class: "pill-btn pill-outline-dark",
      text: "Open lab",
      onClick: () => {
        closeCaseDrawer();
        activateLabFn(p.labId);
        document.getElementById("labs")?.scrollIntoView({ behavior: REDUCED() ? "auto" : "smooth" });
      },
    })
  );
  foot.replaceChildren(...actions);

  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
  document.body.classList.add("menu-lock");
  setPageInert(true);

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

  if (lastDrawerTrigger && typeof lastDrawerTrigger.focus === "function") {
    lastDrawerTrigger.focus();
  }
}

function initDrawerTriggers() {
  document.getElementById("drawerClose")?.addEventListener("click", closeCaseDrawer);
  backdrop?.addEventListener("click", (e) => {
    if (e.target === backdrop) closeCaseDrawer();
  });
  document.querySelectorAll("[data-open-case]").forEach((btn) => {
    btn.addEventListener("click", () => openCaseDrawer(btn.dataset.openCase, btn));
  });
  if (window.location.hash.startsWith("#case=")) {
    const cid = decodeURIComponent(window.location.hash.slice(6));
    if (PROJECTS.some((p) => p.id === cid)) setTimeout(() => openCaseDrawer(cid, null), 120);
  }
}

/* -----------------------------------------------------------
   9. Instant Zero-Animation Cmd+K Command Palette
   (Per emil-design-eng: keyboard-initiated actions NEVER animate)
----------------------------------------------------------- */
function initCommandPalette() {
  const modal = document.getElementById("cmdPalette");
  const input = document.getElementById("cmdInput");
  const list = document.getElementById("cmdList");
  if (!modal || !input || !list) return;

  let prevFocus = null;
  let activeIdx = 0;

  const actions = [
    { group: "Navigate", label: "Work showcase (8 products)", hint: "#work", run: () => document.getElementById("work")?.scrollIntoView() },
    { group: "Navigate", label: "How I build", hint: "#build", run: () => document.getElementById("build")?.scrollIntoView() },
    { group: "Navigate", label: "Interactive product labs", hint: "#labs", run: () => document.getElementById("labs")?.scrollIntoView() },
    { group: "Navigate", label: "Capabilities & tracks", hint: "#capabilities", run: () => document.getElementById("capabilities")?.scrollIntoView() },
    { group: "Navigate", label: "Work index ledger", hint: "#index", run: () => document.getElementById("index")?.scrollIntoView() },
    { group: "Navigate", label: "Contact & project brief", hint: "#contact", run: () => document.getElementById("contact")?.scrollIntoView() },
    ...PROJECTS.map((p) => ({
      group: "Case notes",
      label: `${p.name} — ${p.category}`,
      hint: p.badge,
      run: () => openCaseDrawer(p.id, null),
    })),
    {
      group: "Actions",
      label: "Copy email (kishan.kumar.in@outlook.com)",
      hint: "Clipboard",
      run: () => copyEmail(),
    },
    {
      group: "Actions",
      label: "Filter index: AI & Systems",
      hint: "Index",
      run: () => {
        setFilterFn("ai", true);
        document.getElementById("index")?.scrollIntoView();
      },
    },
    {
      group: "Links",
      label: "Open GitHub (@KishanKumar-in)",
      hint: "External ↗",
      run: () => window.open(PROFILE.github, "_blank", "noopener,noreferrer"),
    },
    {
      group: "Links",
      label: "Open Coffee for Kishan (YouPI-PG)",
      hint: "External ↗",
      run: () => window.open(PROFILE.upiSupport, "_blank", "noopener,noreferrer"),
    },
  ];

  let visibleActions = actions;

  function renderList() {
    const q = input.value.trim().toLowerCase();
    visibleActions = q
      ? actions.filter((a) => `${a.group} ${a.label} ${a.hint}`.toLowerCase().includes(q))
      : actions;
    activeIdx = Math.min(activeIdx, Math.max(0, visibleActions.length - 1));

    if (!visibleActions.length) {
      list.replaceChildren(el("li", { class: "cmd-empty", text: "No matching command. Try “KagazFlow”, “labs”, or “email”." }));
      return;
    }

    list.replaceChildren(
      ...visibleActions.map((a, i) =>
        el("li", { role: "option", "aria-selected": String(i === activeIdx) }, [
          el(
            "button",
            {
              type: "button",
              class: `cmd-item${i === activeIdx ? " active" : ""}`,
              onMouseEnter: () => {
                activeIdx = i;
                list.querySelectorAll(".cmd-item").forEach((n, idx) => n.classList.toggle("active", idx === activeIdx));
              },
              onClick: () => {
                close();
                a.run();
              },
            },
            [
              el("span", { class: "cmd-main" }, [el("span", { class: "cmd-grp", text: a.group }), el("strong", { text: a.label })]),
              el("span", { class: "cmd-hint tabular", text: a.hint }),
            ]
          ),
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

  input.addEventListener("input", () => {
    activeIdx = 0;
    renderList();
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % Math.max(1, visibleActions.length);
      renderList();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + visibleActions.length) % Math.max(1, visibleActions.length);
      renderList();
    } else if (e.key === "Enter" && visibleActions[activeIdx]) {
      e.preventDefault();
      const chosen = visibleActions[activeIdx];
      close();
      chosen.run();
    }
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });

  document.querySelectorAll("[data-open-cmd]").forEach((btn) => btn.addEventListener("click", open));
  document.getElementById("cmdClose")?.addEventListener("click", close);

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal.classList.contains("open")) close();
      else open();
    } else if (e.key === "Escape") {
      if (modal.classList.contains("open")) close();
      else if (backdrop?.classList.contains("open")) closeCaseDrawer();
    }
  });
}

/* -----------------------------------------------------------
   10. Contact Brief Composer & One-Click Email Copy
----------------------------------------------------------- */
async function copyEmail() {
  try {
    await navigator.clipboard.writeText(PROFILE.email);
    showToast(`Copied ${PROFILE.email}`);
  } catch {
    showToast(`Email: ${PROFILE.email}`);
  }
}

function initContact() {
  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", copyEmail);
  });

  const form = document.getElementById("briefForm");
  const feedback = document.getElementById("briefFeedback");
  const mailLink = document.getElementById("emailBriefLink");
  if (!form || !feedback || !mailLink) return;

  function buildBrief() {
    const name = document.getElementById("briefName")?.value.trim() || "Someone";
    const kind = document.getElementById("briefKind")?.value || "Full-stack MVP";
    const note = document.getElementById("briefNote")?.value.trim() || "(Details to follow)";
    return `Hi ${PROFILE.name},\n\nName: ${name}\nProject type: ${kind}\nDetails: ${note}\n`;
  }

  function syncMail() {
    const kind = document.getElementById("briefKind")?.value || "Project";
    mailLink.href = `mailto:${encodeURIComponent(PROFILE.email)}?subject=${encodeURIComponent(
      `Project inquiry: ${kind}`
    )}&body=${encodeURIComponent(buildBrief())}`;
  }

  form.addEventListener("input", syncMail);
  syncMail();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = buildBrief();
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = "Project brief copied. Paste it anywhere or open the email draft.";
      showToast("Brief copied to clipboard");
    } catch {
      feedback.textContent = "Clipboard blocked — use “Open email draft” or copy your message manually.";
    }
  });
}

/* Boot */
renderVision();
renderTracks();
renderImpactCards();
renderFaqs();
initLabsMatrix();
initWorkIndex();
initDrawerTriggers();
initCommandPalette();
initContact();
initVisuals();
initPointerCraft();
initNavigationAndScroll();
