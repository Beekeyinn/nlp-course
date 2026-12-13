// App shell: hash router (#/<id>[/<anchor>]), contents tree + rail/drawer, theme and motion switches, page loading, page nav, footer.
// Ids: unit pages js/pages/<id>.js (subject u1-2-2, Check u1-2-check), old modules js/modules/<id>.js. Old module links redirect once their unit is built.
import { modules } from "./modules/registry.js";
import { focusSection, neighbours, pageById, redirectFor, subjectsOf, topicById, unitById, units } from "./curriculum.js";
import * as dom from "./ui/dom.js";
import { h } from "./ui/dom.js";
import { initTheme, motionSwitch, onReducedMotionChange, reducedMotion, theme } from "./ui/env.js";
import * as katex from "./ui/katex.js";
import { watchMath } from "./ui/mathtext.js";
import * as glossary from "./ui/glossary.js";
import * as stepper from "./ui/stepper.js";
import * as dataflow from "./ui/dataflow.js";
import * as plots from "./ui/plots.js";
import * as format from "./ui/format.js";
import * as sections from "./ui/sections.js";
import * as forms from "./ui/forms.js";
import * as dialog from "./ui/dialog.js";
import * as motion from "./ui/motion.js";
import { buildPageNav, jumpTo } from "./ui/pagenav.js";
import { dataflowFigure, stepperFigure } from "./ui/pane.js";
import { progress } from "./ui/progress.js";
import { buildSubject } from "./ui/subject.js";
import { buildCheck } from "./ui/check.js";
import { buildTree } from "./ui/tree.js";

const $ = (id) => document.getElementById(id);
const html = document.documentElement;
const main = $("main");
const sidebar = $("sidebar");
const topbar = $("topbar");
const scrim = $("scrim");
const menuBtn = $("menu-btn");
const navClose = $("nav-close");
const TITLE = "AIAC 536 NLP lab notebook";
const SCROLL_KEY = "nlp.scroll";
const RAIL_KEY = "nlp.rail";

const safely = (fn, what = "module cleanup") => {
  try {
    fn();
  } catch (err) {
    console.error(`${what} failed`, err);
  }
};

// ---- page context ----

const figures = { stepper: stepperFigure, dataflow: dataflowFigure };
let stickyOwner = null; // ctx that last published --sticky-h

// One ctx per mount. track(fn) is the cleanup registry; dispose() runs it (LIFO, each in try/catch) on unmount and on a failed mount.
// t: page target { id, page } from targetOf*(). ctx.motion animations are cancelled on dispose.
function makeCtx(t) {
  const cleanups = [];
  const abort = new AbortController();
  const live = new Set(); // running ctx.motion animations
  let closed = false;
  const ctx = {
    katex,
    glossary,
    stepper,
    dataflow,
    plots,
    theme,
    format,
    sections,
    forms,
    dialog,
    dom,
    figures,
    moduleId: t.id,
    page: t.page, // curriculum entry for unit pages, null for old modules
    signal: abort.signal,
    motion: motion.scoped(live), // animate, draw, tween, flip, snap, stagger (js/ui/motion.js)
    // ctx.subject(root, { idea, parts }) and ctx.check(root, { questions }): DESIGN.md s7.
    subject: (root, spec) => buildSubject(ctx, root, spec),
    check: (root, spec) => buildCheck(root, { topicId: t.page?.topicId, ...spec }),
    // fn runs once on unmount or failed mount; after that it runs at once (late async setup must not leak). Returns fn.
    track(fn) {
      if (typeof fn !== "function") return fn;
      if (closed) safely(fn);
      else cleanups.push(fn);
      return fn;
    },
    // Tell the shell a module bar of this height is sticky under the page nav (scroll-padding-top). Reset on unmount.
    stickyHeight(px) {
      stickyOwner = ctx;
      html.style.setProperty("--sticky-h", `${Math.max(0, Math.round(px) || 0)}px`);
    },
    get reducedMotion() {
      return reducedMotion();
    },
  };
  cleanups.push(() => live.forEach((a) => a.cancel()));
  // idempotent: a superseded mount and the router may both dispose the same page
  const dispose = () => {
    if (closed) return;
    closed = true;
    abort.abort();
    while (cleanups.length) safely(cleanups.pop());
    if (stickyOwner === ctx) {
      stickyOwner = null;
      html.style.removeProperty("--sticky-h"); // only the page that set it: a late dispose must not wipe a newer page's bar
    }
  };
  return { ctx, dispose };
}

// ---- stylesheets ----

const cssHref = (dir, id) => new URL(`../css/${dir}/${id}.css`, import.meta.url).href;
const NO_CSS = { ready: Promise.resolve(), release() {} };

// Idempotent: reuses a <link> with the same href (a module's own, or one a failed mount leaked) and never adds a second.
// release() removes every <link> with that href, so nothing outlives the page. Waits at most 2 s so first paint is never blocked.
function loadCss(href) {
  const links = () => [...document.head.querySelectorAll('link[rel="stylesheet"]')].filter((l) => l.href === href);
  let link = links()[0];
  const ready = new Promise((resolve) => {
    if (link?.sheet) return resolve();
    if (!link) {
      link = h("link", { rel: "stylesheet", href });
      document.head.append(link);
    }
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", resolve, { once: true });
    setTimeout(resolve, 2000);
  });
  return { ready, release: () => links().forEach((l) => l.remove()) };
}

// ---- contents tree, studied marks ----

const tree = buildTree($("nav-tree"), { legacy: modules });

const studiedBox = (id, label) =>
  h("input", { type: "checkbox", class: "check", "data-progress": id, "aria-label": label, onchange: (e) => progress.setDone(id, e.target.checked) });

const syncBoxes = () => document.querySelectorAll("input[data-progress]").forEach((i) => (i.checked = progress.isDone(i.dataset.progress)));
progress.onChange(syncBoxes);

// ---- theme and motion switches ----

const themeBtn = $("theme-btn");
const syncThemeBtn = () => themeBtn.setAttribute("aria-pressed", String(theme.get() === "dark"));
themeBtn.addEventListener("click", () => theme.toggle());
theme.onChange(syncThemeBtn);

const motionBtn = $("motion-btn");
const motionStatus = $("motion-status");
const motionNote = $("motion-note");
// Pressed = reduced is in effect, from either source. The OS setting cannot be undone here: the button says so and stays pressed.
const syncMotionBtn = () => {
  const forced = motionSwitch.osForced();
  motionBtn.setAttribute("aria-pressed", String(reducedMotion()));
  motionBtn.setAttribute("aria-disabled", String(forced));
  motionBtn.title = forced ? "On because your device asks for reduced motion" : "Show every step at once instead of animating it";
  motionNote.hidden = !reducedMotion(); // DESIGN s8: the note sits beside the switch while it is on (aria-describedby keeps it for screen readers either way)
};
motionBtn.addEventListener("click", () => {
  if (motionSwitch.osForced()) {
    motionStatus.textContent = "Reduced motion is on because your device asks for it.";
    return;
  }
  motionSwitch.set(!motionSwitch.get());
  motionStatus.textContent = motionSwitch.get() ? "Reduced motion on." : "Reduced motion off.";
});
onReducedMotionChange(syncMotionBtn);

// ---- rail (> 900px, unit pages): contents collapse to a thin rail, choice kept on this device ----

const railBtn = $("rail-btn");
const roomy = matchMedia("(min-width: 1280px)"); // default: open on a wide screen, rail otherwise
const railOpen = () => {
  let p = null;
  try {
    p = localStorage.getItem(RAIL_KEY);
  } catch {
    /* storage blocked: default */
  }
  return p ? p === "open" : roomy.matches;
};

function applyRail() {
  const collapsed = html.dataset.kind === "page" && !railOpen();
  if (collapsed) html.dataset.rail = "collapsed";
  else delete html.dataset.rail;
  // below 1100px (rail layout, no room beside the text) "open" is the overlay, which is not remembered
  railBtn.setAttribute("aria-expanded", String(overlayNav() ? navOpen() : !collapsed));
}
railBtn.addEventListener("click", () => {
  if (overlayNav()) return navOpen() ? closeNav() : openNav(); // like the drawer: modal, Escape, focus returns to this button
  try {
    localStorage.setItem(RAIL_KEY, railOpen() ? "rail" : "open");
  } catch {
    /* storage blocked: lasts until reload only if state is re-read; acceptable */
  }
  applyRail();
  layoutChanged(); // the column width changed: re-read the reading band
});
roomy.addEventListener("change", applyRail);

function setKind(kind, unit = null) {
  if (kind) html.dataset.kind = kind;
  else delete html.dataset.kind;
  if (unit) html.dataset.unit = unit; // unit accent colour (base.css [data-unit])
  else delete html.dataset.unit;
  applyRail();
}

// ---- drawer (sidebar below 900px is a modal overlay) ----

const narrow = matchMedia("(max-width: 900px)");
const mid = matchMedia("(min-width: 901px) and (max-width: 1099px)"); // unit pages: the rail opens over the text, it never re-flows it
const navOpen = () => sidebar.hasAttribute("data-open");
// Sidebar acts as a modal overlay: always below 900px (drawer), and on unit pages up to 1100px (opened rail). Opener gets focus back.
const overlayNav = () => narrow.matches || (mid.matches && html.dataset.kind === "page");
const opener = () => (narrow.matches ? menuBtn : railBtn);

function openNav() {
  if (!overlayNav() || navOpen()) return;
  sidebar.setAttribute("data-open", "");
  scrim.hidden = false;
  menuBtn.setAttribute("aria-expanded", String(narrow.matches));
  applyRail(); // rail button's aria-expanded
  topbar.inert = main.inert = true;
  document.body.classList.add("nav-open");
  (narrow.matches ? navClose : railBtn).focus(); // the rail button is already inside the overlay and stays the close control
}

function closeNav(restoreFocus = true) {
  if (!navOpen()) return;
  sidebar.removeAttribute("data-open");
  scrim.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  applyRail();
  topbar.inert = main.inert = false;
  document.body.classList.remove("nav-open");
  if (restoreFocus) opener().focus();
  layoutChanged(); // the overlay does not move the text, but any rail change re-reads the reading band
}

menuBtn.addEventListener("click", openNav);
navClose.addEventListener("click", () => closeNav());
scrim.addEventListener("click", () => closeNav());
narrow.addEventListener("change", () => (closeNav(false), applyRail()));
mid.addEventListener("change", () => (closeNav(false), applyRail()));
sidebar.addEventListener("keydown", (e) => {
  if (!navOpen()) return;
  if (e.key === "Escape") return closeNav();
  if (e.key !== "Tab") return;
  // focus trap: cycle inside the drawer (collapsed disclosure panels are hidden, so offsetParent drops them)
  const items = [...sidebar.querySelectorAll("a[href], button")].filter((el) => el.offsetParent !== null);
  const [first, last] = [items[0], items[items.length - 1]];
  if (e.shiftKey && document.activeElement === first) (last.focus(), e.preventDefault());
  else if (!e.shiftKey && document.activeElement === last) (first.focus(), e.preventDefault());
});
// Any nav link closes the drawer: a different target through the route, the current page through the same-hash handler below.
$("skip-link").addEventListener("click", (e) => {
  e.preventDefault(); // a real hash change would hit the router
  main.focus();
});

// ---- states ----

const stateBox = (title, body, ...extra) => h("div", { class: "state-box" }, h("h2", {}, title), h("p", {}, body), ...extra);

const loadingState = (t) =>
  h("div", { class: "state-box", role: "status" }, h("p", {}, `Loading ${t.title}…`), h("div", { class: "skeleton", "aria-hidden": "true" }, h("span"), h("span"), h("span")));

const notBuilt = (t, retry) =>
  stateBox(
    "Not built yet",
    h("span", {}, "This module has no content yet. It will appear here as soon as ", h("code", {}, `js/modules/${t.id}.js`), " exists."),
    h("button", { type: "button", class: "btn", onclick: retry }, "Check again"),
  );

// A unit page with no file yet (or a unit not rebuilt): what it covers, and the old page that still teaches it, if one is left.
function notWritten(t, retry) {
  const pg = t.page;
  const old = pg.legacy && !redirectFor(pg.legacy) ? modules.find((m) => m.id === pg.legacy) : null;
  return stateBox(
    "Not written yet",
    pg.kind === "check" ? "This Check has not been written yet." : `This subject has not been written yet. It covers: ${topicById[pg.topicId].syllabus}.`,
    h(
      "div",
      { class: "state-actions" },
      old ? h("a", { class: "btn btn-primary", href: `#/${old.id}` }, `Open the old page: ${old.title}`) : null,
      unitById[pg.unitId].built ? h("button", { type: "button", class: "btn", onclick: retry }, "Check again") : null,
    ),
  );
}

// Second failure in a row also offers a full reload: a stale cached dependency is the usual cause, and Try again cannot clear it.
const failed = (t, err, retry, attempt) =>
  h(
    "div",
    { class: "state-box is-error", role: "alert" },
    h("h2", {}, `${t.title} failed to load`),
    h("p", {}, "Something went wrong while loading this page. Your progress is safe."),
    h("pre", { class: "err" }, String(err?.message ?? err)),
    h(
      "div",
      { class: "state-actions" },
      h("button", { type: "button", class: "btn btn-primary", onclick: retry }, "Try again"),
      attempt >= 1 ? h("button", { type: "button", class: "btn", onclick: () => location.reload() }, "Reload page") : null,
    ),
  );

// ---- scroll memory (Back returns to where the page was) ----

let positions = {};
try {
  positions = JSON.parse(sessionStorage.getItem(SCROLL_KEY)) ?? {};
} catch {
  /* storage blocked: Back falls back to the top */
}
let entryKey = null; // key stored in history.state of the entry on screen
let lastY = scrollY;
if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // the router restores; the browser would race the async mount
addEventListener("scroll", () => (lastY = scrollY), { passive: true });

function savePositions() {
  const keys = Object.keys(positions);
  keys.slice(0, Math.max(0, keys.length - 80)).forEach((k) => delete positions[k]); // keep the newest 80 entries
  try {
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(positions));
  } catch {
    /* in-memory only */
  }
}
addEventListener("pagehide", () => {
  if (entryKey) positions[entryKey] = lastY;
  savePositions();
});

// History entry now on screen. A key already in history.state means Back/Forward/reload: return its saved scroll.
function enterEntry() {
  const st = history.state;
  if (st && typeof st.nlpKey === "string") {
    entryKey = st.nlpKey;
    return positions[entryKey] ?? null;
  }
  entryKey = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  try {
    history.replaceState({ ...(st && typeof st === "object" ? st : {}), nlpKey: entryKey }, "");
  } catch {
    /* no history state: Back goes to the top */
  }
  return null;
}

// ---- pages ----

let seq = 0;
let view = null; // { id, status: loading|ready|missing|failed, slot, page, root, pending: {anchor,y}, css, dispose, done, pagenav, sectionsBtn, studied }
let glossaryOff = null;

function teardown() {
  const v = view;
  view = null;
  glossaryOff?.();
  glossaryOff = null;
  if (!v) return;
  v.pagenav?.destroy();
  if (v.done) safely(v.done);
  v.dispose();
  v.css.release();
}

function show(title, ...nodes) {
  document.title = title === TITLE ? TITLE : `${title} · ${TITLE}`;
  const page = h("div", { class: "page" }, ...nodes);
  if (html.dataset.kind) page.dataset.kind = html.dataset.kind;
  main.replaceChildren(page);
  scrollTo(0, 0);
  main.querySelector("h1")?.focus({ preventScroll: true }); // announce the new page; keyboard users start at its top
  return page;
}

const SWATCHES = [
  ["--c-q", "c-q", "Query (Q)"],
  ["--c-k", "c-k", "Key (K)"],
  ["--c-v", "c-v", "Value (V)"],
  ["--c-attn", "c-attn", "Attention weights"],
  ["--c-pos", "c-pos", "Position"],
  ["--c-emb", "c-emb", "Embedding"],
  ["--c-cell", "c-cell", "LSTM cell state"],
  ["--c-hidden", "c-hidden", "Hidden state"],
  ["--c-grad", "c-grad", "Gradient (drawn dashed)"],
  ["--c-mask", "c-mask", "Masked entry"],
];

const firstPageOf = (unit) => topicById[unit.topicIds[0]].subjectIds[0];
const titleOf = (pg) => (pg.kind === "subject" ? `${pg.no} ${pg.title}` : pg.title);
// Exam focus is a section, not a unit: no "Unit n" prefix. cap: sentence start (crumbs) or mid-sentence (footer edge).
const unitName = (u, cap) => (u.kind === "focus" ? u.title : `${cap ? "Unit" : "unit"} ${u.no}: ${u.title}`);
const topicName = (t) => (t.no ? `topic ${t.no}: ${t.title}` : t.title);

function showLanding(y = null) {
  tree.setCurrent("");
  setKind(null);
  const last = pageById[progress.getLast()];
  show(
    TITLE,
    h("h1", { tabindex: "-1" }, "A lab notebook for AIAC 536 NLP"),
    h("p", { class: "lede" }, "The syllabus, one short page per subject. The figure beside the text moves as you read, and every number in it is computed live."),
    last ? h("p", {}, h("a", { class: "btn btn-primary", href: `#/${last.id}` }, `Continue: ${titleOf(last)}`)) : null,
    h(
      "section",
      { class: "landing-block", "aria-labelledby": "l-units" },
      h("h2", { id: "l-units" }, "Units"),
      h(
        "ol",
        { class: "unit-list" },
        ...units.map((u) => {
          const subj = subjectsOf(u.id);
          const n = progress.count(subj.map((p) => p.id));
          return h(
            "li",
            {},
            h("a", { href: `#/${firstPageOf(u)}` }, `Unit ${u.no}: ${u.title}`),
            h("span", { class: "nav-unit" }, u.built ? `${n} of ${subj.length} subjects studied` : "Old pages, not rebuilt yet"),
          );
        }),
        // after Unit 9; progress counts subjects only, so the section shows what it holds instead
        h("li", {}, h("a", { href: `#/${firstPageOf(focusSection)}` }, focusSection.title), h("span", { class: "nav-unit" }, "Focus topics, sample questions, 3 timed papers")),
        h("li", {}, h("a", { href: "#/mock-exam" }, "Mock exam"), h("span", { class: "nav-unit" }, "All units")),
      ),
    ),
    h(
      "section",
      { class: "landing-block", "aria-labelledby": "l-exam" },
      h("h2", { id: "l-exam" }, "The exam"),
      h(
        "dl",
        { class: "facts" },
        ...[
          ["Total", "50 marks"],
          ["Time", "90 minutes"],
          ["Choice", "any 5 of 6 questions"],
          ["Per question", "about 10 marks, about 18 minutes"],
        ].map(([k, v]) => h("div", {}, h("dt", {}, k), h("dd", {}, v))),
      ),
    ),
    h(
      "section",
      { class: "landing-block", "aria-labelledby": "l-use" },
      h("h2", { id: "l-use" }, "How to use it"),
      h(
        "ul",
        { class: "plain" },
        h("li", {}, "Follow the units in order, or open any subject from the contents. Nothing is locked."),
        h("li", {}, "Scroll the text. The figure beside it follows. Use the figure's own buttons to take over, and Follow text to hand it back."),
        h("li", {}, "Hover or focus a dotted term for a plain-words definition. Escape closes it."),
        h("li", {}, "Use the bar under the page title to jump to Exam or Trainer, then answer against the timer."),
        h("li", {}, "Each topic ends with a Check page. Mark a subject as studied yourself when you are done with it."),
        h("li", {}, "Exam focus, after Unit 9, lists the topics most likely to be asked, with sample questions in the exam's style and three timed practice papers."),
        h("li", {}, "The Reduced motion switch in the top bar shows every step at once instead of animating it."),
      ),
    ),
    h(
      "section",
      { class: "landing-block", "aria-labelledby": "l-colour" },
      h("h2", { id: "l-colour" }, "Colour means the same thing everywhere"),
      h(
        "ul",
        { class: "colour-key" },
        ...SWATCHES.map(([v, cls, name]) => h("li", {}, h("span", { class: "swatch", style: `background:var(${v})`, "aria-hidden": "true" }), h("span", { class: cls }, name))),
        h("li", {}, h("span", { class: "swatch swatch-gate", "aria-hidden": "true" }), h("span", {}, "Gates: closed (red) to open (green)")),
        h("li", {}, h("span", { class: "swatch swatch-scale", "aria-hidden": "true" }), h("span", {}, "Scales: negative (blue), zero (blank), positive (vermilion)")),
      ),
    ),
  );
  syncBoxes();
  if (y != null) scrollTo(0, y);
}

function showNotFound(id) {
  tree.setCurrent("");
  setKind(null);
  show("Page not found", h("h1", { tabindex: "-1" }, "Page not found"), h("p", {}, `There is no page called "${id}".`), h("a", { class: "btn", href: "#/" }, "Back to overview"));
}

// ---- page targets: what the loader needs to show an old module or a unit page ----

const moduleTarget = (m) => ({ id: m.id, title: m.title, dir: "modules", meta: m.unit, page: null, probe: true });
// ?preview: dev only, load page files of units not yet built
const PREVIEW = new URLSearchParams(location.search).has("preview");
// file / css on the manifest entry: pages that share one module and one stylesheet (Exam focus) instead of <id>.js and <id>.css
const pageTarget = (pg) => ({ id: pg.id, title: titleOf(pg), dir: "pages", file: pg.file ?? pg.id, meta: null, page: pg, probe: unitById[pg.unitId].built || PREVIEW });

const studiedLabel = (t, hidden) =>
  h("label", { class: "studied", hidden }, studiedBox(t.id, `Mark ${t.title} as studied`), " Mark as studied");

function headOf(t) {
  const pg = t.page;
  if (!pg) {
    const studied = studiedLabel(t, false);
    return { el: h("header", { class: "module-head" }, h("h1", { tabindex: "-1" }, t.title), h("p", { class: "module-meta" }, t.meta), studied), studied: null };
  }
  const [u, tp] = [unitById[pg.unitId], topicById[pg.topicId]];
  const crumbs = h(
    "nav",
    { class: "crumbs", "aria-label": "Breadcrumb" },
    h("ol", {}, h("li", {}, h("a", { href: `#/${firstPageOf(u)}` }, unitName(u, true))), tp.crumb === false ? null : h("li", {}, h("a", { href: `#/${tp.subjectIds[0]}` }, [tp.no, tp.title].filter(Boolean).join(" ")))),
  );
  const studied = pg.kind === "subject" ? studiedLabel(t, true) : null;
  return { el: h("header", { class: "module-head" }, crumbs, h("h1", { tabindex: "-1" }, t.title), studied), studied };
}

// Old module footer: Mark as studied, Sections, Previous/Next among the module pages not yet replaced.
function moduleFoot(t) {
  const list = modules.filter((m) => !redirectFor(m.id));
  const i = list.findIndex((m) => m.id === t.id);
  const link = (to, dir, rel) => h("a", { href: `#/${to.id}`, rel }, h("span", { class: "foot-dir" }, dir), h("span", {}, to.title));
  const sectionsBtn = h("button", { type: "button", class: "btn", hidden: true, onclick: () => view?.pagenav?.reveal() }, "Sections");
  const el = h(
    "footer",
    { class: "module-foot" },
    h("div", { class: "foot-row" }, studiedLabel(t, false), sectionsBtn),
    h("nav", { class: "foot-links", "aria-label": "Module navigation" }, list[i - 1] ? link(list[i - 1], "Previous", "prev") : null, list[i + 1] ? link(list[i + 1], "Next", "next") : null),
  );
  return { el, sectionsBtn, studied: null };
}

// Unit page footer: Previous/Next along the whole path; a crossed topic or unit boundary is named.
function pathFoot(t) {
  const pg = t.page;
  const { prev, next } = neighbours(pg.id);
  const edge = (to, fwd) => {
    const unit = unitById[to.unitId];
    const topic = topicById[to.topicId];
    const where = to.unitId !== pg.unitId ? unitName(unit) : to.topicId !== pg.topicId ? topicName(topic) : "";
    return h(
      "a",
      { href: `#/${to.id}`, rel: fwd ? "next" : "prev" },
      h("span", { class: "foot-dir" }, fwd ? "Next" : "Previous"),
      h("span", {}, titleOf(to)),
      where ? h("span", { class: "foot-dir" }, `${fwd ? "Starts" : "Back in"} ${where}`) : null,
    );
  };
  const sectionsBtn = h("button", { type: "button", class: "btn", hidden: true, onclick: () => view?.pagenav?.reveal() }, "Sections");
  const studied = pg.kind === "subject" ? studiedLabel(t, true) : null;
  const el = h(
    "footer",
    { class: "module-foot" },
    h("div", { class: "foot-row" }, studied, sectionsBtn),
    h("nav", { class: "foot-links", "aria-label": "Previous and next" }, prev ? edge(prev, false) : null, next ? edge(next, true) : null),
  );
  return { el, sectionsBtn, studied };
}

// Place the page for a finished mount: saved scroll (Back), else the anchor, else the top.
function settle({ anchor = null, y = null } = {}) {
  const v = view;
  if (!v || v.status !== "ready") return;
  const h1 = main.querySelector("h1");
  if (y != null) {
    scrollTo(0, y);
    h1?.focus({ preventScroll: true });
  } else if (!(anchor && jumpTo(v.root, v.id, anchor))) {
    scrollTo(0, 0);
    h1?.focus({ preventScroll: true });
  }
  layoutChanged(); // a restored scroll may fire no scroll event the scroll-sync watchers can use
}

// Tell the scroll-sync watchers (js/ui/scrolly.js) to re-read the reading band: scroll restore, rail toggle.
const layoutChanged = () => dispatchEvent(new Event("nlp:layout"));

async function showPage(t, { attempt = 0, anchor = null, y = null } = {}) {
  const mine = ++seq;
  teardown();
  tree.setCurrent(t.id);
  setKind(t.page ? "page" : null, t.page ? unitById[t.page.unitId].no : null);
  if (t.page) progress.setLast(t.id);
  const slot = h("div", { class: "module-slot", "aria-busy": "true" }, loadingState(t));
  const head = headOf(t);
  const foot = t.page ? pathFoot(t) : moduleFoot(t);
  const page = show(t.title, head.el, slot, foot.el);
  const { ctx, dispose } = makeCtx(t);
  // old modules: stylesheet starts now, awaited with the script. Unit pages: loaded after import, only if the page exports css = true.
  const v = { id: t.id, status: "loading", slot, page, root: null, pending: { anchor, y }, css: t.page ? NO_CSS : loadCss(cssHref("modules", t.id)), dispose, done: null, pagenav: null, sectionsBtn: foot.sectionsBtn };
  view = v;
  syncBoxes();
  const retry = () => showPage(t, { attempt: attempt + 1, anchor: v.pending.anchor });
  const finish = (status) => {
    v.status = status;
    slot.removeAttribute("aria-busy");
  };
  if (t.page && !t.probe) {
    slot.replaceChildren(notWritten(t, retry)); // unit not rebuilt: no file to look for
    dispose();
    return finish("missing");
  }
  // retry query busts the failed-module cache; deps keep their cached copies
  const url = new URL(`./${t.dir}/${t.file ?? t.id}.js`, import.meta.url).href + (attempt ? `?retry=${attempt}` : "");
  try {
    const probe = await fetch(url, { method: "HEAD", cache: "no-store" });
    if (mine !== seq) return;
    if (probe.status === 404) {
      slot.replaceChildren(t.page ? notWritten(t, retry) : notBuilt(t, retry));
      v.css.release();
      dispose();
      return finish("missing");
    }
    const [mod] = await Promise.all([import(url), v.css.ready]);
    if (mine !== seq) return;
    if (typeof mod.mount !== "function") throw new Error(`js/${t.dir}/${t.id}.js must export mount(root, ctx)`);
    if (t.page && mod.css) {
      v.css = loadCss(cssHref("pages", t.page.css ?? t.id));
      await v.css.ready;
      if (mine !== seq) return v.css.release();
    }
    glossary.registerGlossary(mod.glossary);
    const root = h("div", { class: "module", id: `module-${t.id}` });
    slot.replaceChildren(root);
    v.root = root;
    if (!t.page) watchMath(root); // old modules emit raw $tex$; convert
    const done = await mod.mount(root, ctx);
    if (mine !== seq) {
      // user moved on while mount ran: undo everything this mount created
      if (typeof done === "function") safely(done);
      dispose();
      v.css.release();
      return;
    }
    v.done = typeof done === "function" ? done : null;
    glossaryOff = glossary.attachGlossary(root);
    v.pagenav = buildPageNav({ moduleId: t.id, root, host: page, before: slot });
    foot.sectionsBtn.hidden = !v.pagenav;
    [head.studied, foot.studied].forEach((el) => el && (el.hidden = false));
    finish("ready");
  } catch (err) {
    if (mine !== seq) return;
    console.error(`page ${t.id} failed`, err);
    // mount threw: run everything it registered, drop its stylesheet, then show the error
    v.pagenav?.destroy();
    v.pagenav = null;
    dispose();
    v.css.release();
    slot.replaceChildren(failed(t, err, retry, attempt));
    finish("failed");
  }
  // outside the try: a scroll or focus bug must not turn a good mount into "failed to load"
  if (v.status === "ready" && mine === seq) safely(() => settle(v.pending), "scroll");
}

// Page swap: plain and instant (no page animation, DESIGN.md s5). An error in the swap is logged, never thrown into the router.
const swap = (fn) => {
  try {
    fn()?.catch?.((err) => console.error("page swap failed", err));
  } catch (err) {
    console.error("page swap failed", err);
  }
};

// Hash router. #/ landing, #/<id> page, #/<id>/<anchor> part (short "theory" or full "u1-2-2-theory"). Old module ids redirect once rebuilt.
function route(fresh = false) {
  closeNav(false);
  if (entryKey) positions[entryKey] = lastY; // leaving this entry: remember where it was
  savePositions();
  let y = enterEntry();
  if (fresh) y = null; // a click on the link already shown means "go there", not "go back"
  const [id = "", rawAnchor = ""] = location.hash.replace(/^#\/?/, "").split("/");
  let anchor = null;
  try {
    anchor = rawAnchor ? decodeURIComponent(rawAnchor) : null;
  } catch {
    /* malformed escape: ignore the anchor */
  }
  if (!id) {
    seq++; // synchronous: an in-flight mount of the page being left must bail before its next await
    return swap(() => (teardown(), showLanding(y)));
  }
  const to = redirectFor(id);
  if (to) return location.replace(`#/${to}`); // replace: Back skips the dead address; anchor dropped, first subject of the unit
  const pg = pageById[id];
  const m = pg ? null : modules.find((x) => x.id === id);
  if (!pg && !m) {
    seq++;
    return swap(() => (teardown(), showNotFound(id)));
  }
  const t = pg ? pageTarget(pg) : moduleTarget(m);
  // Page already on screen: jump inside it. Never remount: typed values survive. A page still loading is not on screen: an earlier
  // route may already have bumped seq and cancelled that mount, so it is mounted again (nothing typed yet to lose).
  if (view && view.id === t.id && view.status === "ready") {
    view.pending = { anchor, y };
    tree.setCurrent(t.id);
    return settle(view.pending);
  }
  seq++; // same: a different page is coming, so the one still loading must not mount
  swap(() => showPage(t, { anchor, y }));
}

// A link to the page already shown fires no hashchange: handle it here (nav links, brand, section bar, footer).
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href^="#/"]');
  if (!a) return;
  if (a.hash !== location.hash) return;
  e.preventDefault();
  route(true);
});

initTheme();
motionSwitch.init();
syncThemeBtn();
syncMotionBtn();
applyRail();
addEventListener("hashchange", () => route());
route();
