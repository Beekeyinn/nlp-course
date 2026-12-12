// App shell: hash router (#/<id>[/<anchor>]), sidebar/drawer, theme toggle, progress, module loading, page nav, footer.
import { modules } from "./modules/registry.js";
import * as dom from "./ui/dom.js";
import { h } from "./ui/dom.js";
import { initTheme, reducedMotion, theme } from "./ui/env.js";
import * as katex from "./ui/katex.js";
import * as glossary from "./ui/glossary.js";
import * as stepper from "./ui/stepper.js";
import * as dataflow from "./ui/dataflow.js";
import * as plots from "./ui/plots.js";
import * as format from "./ui/format.js";
import * as sections from "./ui/sections.js";
import * as forms from "./ui/forms.js";
import * as dialog from "./ui/dialog.js";
import { buildPageNav, jumpTo } from "./ui/pagenav.js";

const $ = (id) => document.getElementById(id);
const main = $("main");
const sidebar = $("sidebar");
const topbar = $("topbar");
const scrim = $("scrim");
const menuBtn = $("menu-btn");
const navClose = $("nav-close");
const TITLE = "AIAC 536 NLP lab notebook";
const PROGRESS_KEY = "nlp.progress";
const SCROLL_KEY = "nlp.scroll";

const safely = (fn, what = "module cleanup") => {
  try {
    fn();
  } catch (err) {
    console.error(`${what} failed`, err);
  }
};

// ---- module context ----

// One ctx per mount. track(fn) is the cleanup registry; dispose() runs it (LIFO, each in try/catch) on unmount and on a failed mount.
function makeCtx(m) {
  const cleanups = [];
  const abort = new AbortController();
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
    moduleId: m.id,
    signal: abort.signal,
    // fn runs once on unmount or failed mount; after that it runs at once (late async setup must not leak). Returns fn.
    track(fn) {
      if (typeof fn !== "function") return fn;
      if (closed) safely(fn);
      else cleanups.push(fn);
      return fn;
    },
    // Tell the shell a module bar of this height is sticky under the page nav (scroll-padding-top). Reset on unmount.
    stickyHeight(px) {
      document.documentElement.style.setProperty("--sticky-h", `${Math.max(0, Math.round(px) || 0)}px`);
    },
    get reducedMotion() {
      return reducedMotion();
    },
  };
  const dispose = () => {
    closed = true;
    abort.abort();
    while (cleanups.length) safely(cleanups.pop());
    document.documentElement.style.removeProperty("--sticky-h");
  };
  return { ctx, dispose };
}

// ---- module stylesheet ----

const cssHref = (id) => new URL(`../css/modules/${id}.css`, import.meta.url).href;

// Shell owns css/modules/<id>.css. Idempotent: reuses a <link> with the same href (a module's own, or one a failed mount leaked)
// and never adds a second. release() removes every <link> with that href, so nothing outlives the module.
function loadModuleCss(id) {
  const href = cssHref(id);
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
    setTimeout(resolve, 2000); // never block first paint longer than 2 s
  });
  return { ready, release: () => links().forEach((l) => l.remove()) };
}

// ---- progress (studied checklist) ----

let progress = {};
try {
  progress = JSON.parse(localStorage.getItem(PROGRESS_KEY)) ?? {};
} catch {
  /* storage blocked or corrupt: start empty, still works for this page */
}

function setDone(id, on) {
  if (on) progress[id] = true;
  else delete progress[id];
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    /* in-memory only */
  }
  paintProgress();
}

function paintProgress() {
  document.querySelectorAll("#nav-list a[data-id]").forEach((a) => a.toggleAttribute("data-done", !!progress[a.dataset.id]));
  document.querySelectorAll("input[data-progress]").forEach((i) => (i.checked = !!progress[i.dataset.progress]));
  const n = modules.filter((m) => progress[m.id]).length;
  document.querySelectorAll("[data-progress-count]").forEach((el) => (el.textContent = `${n} of ${modules.length} modules marked studied.`));
}

const studiedBox = (m, label) =>
  h("input", {
    type: "checkbox",
    class: "check",
    "data-progress": m.id,
    "aria-label": label,
    onchange: (e) => setDone(m.id, e.target.checked),
  });

// ---- nav + theme ----

$("nav-list").append(
  ...modules.map((m) =>
    h(
      "li",
      {},
      h(
        "a",
        { href: `#/${m.id}`, "data-id": m.id },
        h("span", { class: "nav-title" }, m.title),
        h("span", { class: "nav-unit" }, m.unit),
        h("span", { class: "nav-done" }, h("span", { class: "sr-only" }, "Studied")),
      ),
    ),
  ),
);

const themeBtn = $("theme-btn");
const syncThemeBtn = () => themeBtn.setAttribute("aria-pressed", String(theme.get() === "dark"));
themeBtn.addEventListener("click", () => theme.toggle());
theme.onChange(syncThemeBtn);

// ---- drawer (sidebar below 900px is a modal overlay) ----

const narrow = matchMedia("(max-width: 900px)");
const navOpen = () => sidebar.hasAttribute("data-open");

function openNav() {
  if (!narrow.matches || navOpen()) return;
  sidebar.setAttribute("data-open", "");
  scrim.hidden = false;
  menuBtn.setAttribute("aria-expanded", "true");
  topbar.inert = main.inert = true;
  document.body.classList.add("nav-open");
  navClose.focus();
}

function closeNav(restoreFocus = true) {
  if (!navOpen()) return;
  sidebar.removeAttribute("data-open");
  scrim.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  topbar.inert = main.inert = false;
  document.body.classList.remove("nav-open");
  if (restoreFocus) menuBtn.focus();
}

menuBtn.addEventListener("click", openNav);
navClose.addEventListener("click", () => closeNav());
scrim.addEventListener("click", () => closeNav());
narrow.addEventListener("change", () => closeNav(false));
sidebar.addEventListener("keydown", (e) => {
  if (!navOpen()) return;
  if (e.key === "Escape") return closeNav();
  if (e.key !== "Tab") return;
  // focus trap: cycle inside the drawer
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

const loadingState = (m) =>
  h("div", { class: "state-box", role: "status" }, h("p", {}, `Loading ${m.title}…`), h("div", { class: "skeleton", "aria-hidden": "true" }, h("span"), h("span"), h("span")));

const notBuilt = (m, retry) =>
  stateBox(
    "Not built yet",
    h("span", {}, "This module has no content yet. It will appear here as soon as ", h("code", {}, `js/modules/${m.id}.js`), " exists."),
    h("button", { type: "button", class: "btn", onclick: retry }, "Check again"),
  );

// Second failure in a row also offers a full reload: a stale cached dependency is the usual cause, and Try again cannot clear it.
const failed = (m, err, retry, attempt) =>
  h(
    "div",
    { class: "state-box is-error", role: "alert" },
    h("h2", {}, `${m.title} failed to load`),
    h("p", {}, "Something went wrong while loading this module. Your progress is safe."),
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
let view = null; // { id, status: loading|ready|missing|failed, slot, page, root, pending: {anchor,y}, css, dispose, done, pagenav, sectionsBtn }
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

function setCurrent(id) {
  document.querySelectorAll("#nav-list a[data-id]").forEach((a) => (a.dataset.id === id ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  const ov = $("nav-overview");
  if (id === "") ov.setAttribute("aria-current", "page");
  else ov.removeAttribute("aria-current");
}

function show(title, ...nodes) {
  document.title = title === TITLE ? TITLE : `${title} · ${TITLE}`;
  const page = h("div", { class: "page" }, ...nodes);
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

function showLanding(y = null) {
  setCurrent("");
  show(
    TITLE,
    h("h1", { tabindex: "-1" }, "A lab notebook for AIAC 536 NLP"),
    h("p", { class: "lede" }, "Every formula here is a live instrument: change a number and watch the result move. Each topic ends with exam-style problems and a timed answer trainer."),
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
      { class: "landing-block", "aria-labelledby": "l-practise" },
      h("h2", { id: "l-practise" }, "Practise"),
      h(
        "ul",
        { class: "practise" },
        ...modules.map((m) =>
          h(
            "li",
            {},
            h("span", { class: "pr-title" }, m.title),
            h(
              "span",
              { class: "pr-links" },
              h("a", { href: `#/${m.id}/exam`, "aria-label": `Exam problem: ${m.title}` }, "Exam"),
              h("a", { href: `#/${m.id}/trainer`, "aria-label": `Answer trainer: ${m.title}` }, "Trainer"),
            ),
          ),
        ),
      ),
    ),
    h(
      "section",
      { class: "landing-block", "aria-labelledby": "l-progress" },
      h("h2", { id: "l-progress" }, "Your progress"),
      h("p", { "data-progress-count": "", "aria-live": "polite" }),
      h(
        "ul",
        { class: "checklist" },
        ...modules.map((m) =>
          h("li", {}, studiedBox(m, `Mark ${m.title} as studied`), h("a", { href: `#/${m.id}` }, m.title), h("span", { class: "nav-unit" }, m.unit)),
        ),
      ),
    ),
    h(
      "section",
      { class: "landing-block", "aria-labelledby": "l-use" },
      h("h2", { id: "l-use" }, "How to use it"),
      h(
        "ul",
        { class: "plain" },
        h("li", {}, "Start with the lab at the top of a module. Change a value and see every dependent number update."),
        h("li", {}, "Step through the animations, or press Play. Select a box in a diagram to see its formula and numbers."),
        h("li", {}, "Hover or focus a dotted term for a plain-words definition. Escape closes it."),
        h("li", {}, "Use the bar under the page title to jump to a section, or open Exam and Trainer straight from the list above."),
        h("li", {}, "Do the exam problem, check your answer, then practise the 10-mark answer against the timer."),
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
  paintProgress();
  if (y != null) scrollTo(0, y);
}

function showNotFound(id) {
  setCurrent("");
  show("Page not found", h("h1", { tabindex: "-1" }, "Page not found"), h("p", {}, `There is no module called "${id}".`), h("a", { class: "btn", href: "#/" }, "Back to overview"));
}

// Previous / next module, "Mark as studied" and a way back to the sections bar.
function moduleFoot(m) {
  const i = modules.indexOf(m);
  const link = (to, dir, rel) => h("a", { href: `#/${to.id}`, rel }, h("span", { class: "foot-dir" }, dir), h("span", {}, to.title));
  const sectionsBtn = h("button", { type: "button", class: "btn", hidden: true, onclick: () => view?.pagenav?.reveal() }, "Sections");
  const el = h(
    "footer",
    { class: "module-foot" },
    h("div", { class: "foot-row" }, h("label", { class: "studied" }, studiedBox(m, `Mark ${m.title} as studied`), " Mark as studied"), sectionsBtn),
    h("nav", { class: "foot-links", "aria-label": "Module navigation" }, modules[i - 1] ? link(modules[i - 1], "Previous", "prev") : null, modules[i + 1] ? link(modules[i + 1], "Next", "next") : null),
  );
  return { el, sectionsBtn };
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
}

async function showModule(m, { attempt = 0, anchor = null, y = null } = {}) {
  const mine = ++seq;
  teardown();
  setCurrent(m.id);
  const slot = h("div", { class: "module-slot", "aria-busy": "true" }, loadingState(m));
  const foot = moduleFoot(m);
  const page = show(
    m.title,
    h("header", { class: "module-head" }, h("h1", { tabindex: "-1" }, m.title), h("p", { class: "module-meta" }, m.unit), h("label", { class: "studied" }, studiedBox(m, `Mark ${m.title} as studied`), " Mark as studied")),
    slot,
    foot.el,
  );
  const css = loadModuleCss(m.id); // starts now; awaited together with the script
  const { ctx, dispose } = makeCtx(m);
  const v = { id: m.id, status: "loading", slot, page, root: null, pending: { anchor, y }, css, dispose, done: null, pagenav: null, sectionsBtn: foot.sectionsBtn };
  view = v;
  paintProgress();
  const retry = () => showModule(m, { attempt: attempt + 1, anchor: v.pending.anchor });
  const finish = (status) => {
    v.status = status;
    slot.removeAttribute("aria-busy");
  };
  // retry query busts the failed-module cache; deps keep their cached copies
  const url = new URL(`./modules/${m.id}.js`, import.meta.url).href + (attempt ? `?retry=${attempt}` : "");
  try {
    const probe = await fetch(url, { method: "HEAD", cache: "no-store" });
    if (mine !== seq) return;
    if (probe.status === 404) {
      slot.replaceChildren(notBuilt(m, retry));
      css.release();
      dispose();
      return finish("missing");
    }
    const [mod] = await Promise.all([import(url), css.ready]);
    if (mine !== seq) return;
    if (typeof mod.mount !== "function") throw new Error(`js/modules/${m.id}.js must export mount(root, ctx)`);
    glossary.registerGlossary(mod.glossary);
    const root = h("div", { class: "module", id: `module-${m.id}` });
    slot.replaceChildren(root);
    v.root = root;
    const done = await mod.mount(root, ctx);
    if (mine !== seq) {
      // user moved on while mount ran: undo everything this mount created
      if (typeof done === "function") safely(done);
      dispose();
      css.release();
      return;
    }
    v.done = typeof done === "function" ? done : null;
    glossaryOff = glossary.attachGlossary(root);
    v.pagenav = buildPageNav({ moduleId: m.id, root, host: page, before: slot });
    foot.sectionsBtn.hidden = !v.pagenav;
    finish("ready");
  } catch (err) {
    if (mine !== seq) return;
    console.error(`module ${m.id} failed`, err);
    // mount threw: run everything it registered, drop its stylesheet, then show the error
    v.pagenav?.destroy();
    v.pagenav = null;
    dispose();
    css.release();
    slot.replaceChildren(failed(m, err, retry, attempt));
    finish("failed");
  }
  // outside the try: a scroll or focus bug must not turn a good mount into "failed to load"
  if (v.status === "ready" && mine === seq) safely(() => settle(v.pending), "scroll");
}

// Hash router. #/ landing, #/<id> module, #/<id>/<anchor> module section (short "exam" or full "attention-exam").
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
    seq++;
    teardown();
    return showLanding(y);
  }
  const m = modules.find((x) => x.id === id);
  if (!m) {
    seq++;
    teardown();
    return showNotFound(id);
  }
  // Module already on screen (or loading): jump inside it. Never remount: typed values survive.
  if (view && view.id === m.id && (view.status === "ready" || view.status === "loading")) {
    view.pending = { anchor, y };
    setCurrent(m.id);
    return settle(view.pending);
  }
  showModule(m, { anchor, y });
}

// A link to the page already shown fires no hashchange: handle it here (nav links, brand, section bar, footer).
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href^="#/"]');
  if (!a || a.hash !== location.hash) return;
  e.preventDefault();
  route(true);
});

initTheme();
syncThemeBtn();
paintProgress();
addEventListener("hashchange", () => route());
route();
