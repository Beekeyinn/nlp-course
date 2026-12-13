// DOM builders and small shared helpers. No document access at import time: modules import in Node.

const SVG_NS = "http://www.w3.org/2000/svg";
let counter = 0;

/** Unique id for aria wiring. */
export const uid = (prefix = "id") => `${prefix}-${++counter}`;

// attrs keys: `html` (trusted innerHTML), `text`, `on<event>`; true = bare attr; null/false skipped.
function make(el, attrs, kids) {
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === "html") el.innerHTML = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}

/** HTML element: h("button", {class:"btn", onclick}, "Label", child). */
export const h = (tag, attrs, ...kids) => make(document.createElement(tag), attrs, kids);

/** SVG element in the SVG namespace. */
export const s = (tag, attrs, ...kids) => make(document.createElementNS(SVG_NS, tag), attrs, kids);

/** HTML-escape a user-typed value before it goes into an `html:` string (step texts, captions). Numbers pass through. */
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** "--c-q" -> "var(--c-q)"; other CSS colours pass through; empty -> fallback. */
export const cssColor = (c, fallback = "var(--ink)") => (!c ? fallback : c.startsWith("--") ? `var(${c})` : c);

// ---- authoring helpers shared by every module (were copied into each module's ui.js) ----

/** TeX source without doubled backslashes: T`\frac{a}{b}`. */
export const T = String.raw;

/** Glossary term markup (trusted HTML string): dfn("softmax") or dfn("softmax", "the softmax"). */
export const dfn = (term, label = term) => `<dfn data-term="${term}">${label}</dfn>`;

/** Tiny observable: get(), set(patch) merges and notifies, on(fn) returns an unsubscribe fn. */
export function store(init) {
  let state = init;
  const subs = new Set();
  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...patch };
      subs.forEach((fn) => fn(state));
    },
    on(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

/** textContent only if changed (no re-announce of same text). Returns true if written. */
export function setText(el, text) {
  const next = String(text ?? "");
  if (el.textContent === next) return false;
  el.textContent = next;
  return true;
}

// Live-region muting: silently = input-driven refresh, speak = user action (must announce).
const muted = new WeakMap(); // liveEl -> { timer, live }

/** Mute live region while fn() rewrites it; restore after 300 ms. Overlapping calls keep first original value. */
export function silently(liveEl, fn) {
  const prior = muted.get(liveEl);
  const live = prior?.live ?? liveEl.getAttribute("aria-live") ?? "polite";
  clearTimeout(prior?.timer);
  liveEl.setAttribute("aria-live", "off");
  fn();
  muted.set(liveEl, {
    live,
    timer: setTimeout(() => {
      muted.delete(liveEl);
      liveEl.setAttribute("aria-live", live);
    }, 300),
  });
}

/** Run fn() so user action is announced: end mute, write after 60 ms (region live before text changes). */
export function speak(liveEl, fn) {
  const m = muted.get(liveEl);
  if (!m) return fn();
  clearTimeout(m.timer);
  muted.delete(liveEl);
  liveEl.setAttribute("aria-live", m.live);
  setTimeout(fn, 60);
}

// Sideways-overflow regions: keyboard-reachable (WCAG 2.1.1) and named. Regions that fit stay out of tab order.
const watched = new Map(); // el -> { name, persistent }
let overflowObserver = null;

function applyOverflow(el) {
  const w = watched.get(el);
  if (!w) return;
  if (!el.isConnected) return;
  const wide = el.scrollWidth > el.clientWidth + 1;
  const over = wide || (w.tall && el.scrollHeight > el.clientHeight + 1);
  if (over) {
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", `${w.name} (${wide ? "scrolls sideways" : "scrolls"})`);
  } else {
    el.removeAttribute("tabindex");
    if (w.persistent) el.setAttribute("aria-label", w.name);
    else {
      el.removeAttribute("role");
      el.removeAttribute("aria-label");
    }
  }
}

/** el gets tabindex, role=group, name while content overflows sideways. persistent: keep role + plain name when it fits. tall: a vertical overflow counts too (pinned figure). */
export function watchOverflow(el, name, { persistent = false, tall = false } = {}) {
  watched.set(el, { name, persistent, tall });
  if (persistent) {
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", name);
  }
  if (typeof ResizeObserver === "undefined") return el;
  if (!overflowObserver) {
    overflowObserver = new ResizeObserver((entries) => {
      for (const e of entries) {
        if (!e.target.isConnected) {
          overflowObserver.unobserve(e.target);
          watched.delete(e.target);
        } else applyOverflow(e.target);
      }
    });
    document.fonts?.ready.then(() => watched.forEach((_, el2) => applyOverflow(el2)));
  }
  overflowObserver.observe(el);
  return el;
}

/** Re-measure watched region after content change that keeps box size (re-rendered formula). No-op if unwatched. */
export const recheckOverflow = (el) => applyOverflow(el);
