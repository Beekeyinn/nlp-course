// KaTeX helpers + colour macros. Needs vendor/katex (yarn install runs scripts/vendor.mjs).
import katex from "../../vendor/katex/katex.mjs";
import { h, recheckOverflow, watchOverflow } from "./dom.js";
import { fmt } from "./format.js";

// Macro -> CSS class (css/base.css maps each to its --c-* token).
const CLASSES = {
  q: "c-q",
  k: "c-k",
  v: "c-v",
  attn: "c-attn",
  pos: "c-pos",
  emb: "c-emb",
  cell: "c-cell",
  hid: "c-hidden",
  grad: "c-grad",
  mask: "c-mask",
  gatelo: "c-gate-lo",
  gatehi: "c-gate-hi",
};

const MACROS = Object.fromEntries(
  Object.entries(CLASSES).map(([name, cls]) => [`\\${name}`, `\\htmlClass{${cls}}{#1}`]),
);

// trust: only \htmlClass with a c-*/is-* class; blocks \href, \includegraphics etc.
const trust = (ctx) => ctx.command === "\\htmlClass" && /^(c|is)-[\w-]+$/.test(ctx.class);

const opts = (display) => ({
  displayMode: display,
  throwOnError: false,
  errorColor: "var(--bad)",
  strict: "ignore",
  trust,
  macros: { ...MACROS }, // fresh copy: \gdef mutates it
});

/** Macro names: \q \k \v \attn \pos \emb \cell \hid \grad \mask \gatelo \gatehi; use as \q{Q}. */
export const colorMacros = Object.keys(MACROS);

/** TeX -> HTML string. */
export const texString = (src, { display = false } = {}) => katex.renderToString(src, opts(display));

/** Render TeX into el. Bad TeX shows inline in --bad instead of throwing. Returns el. */
export function tex(el, src, { display = false } = {}) {
  katex.render(src, el, opts(display));
  recheckOverflow(el);
  return el;
}

/** Append `.formula` then sibling `.in-words` to el (contract; lint relies on it). inWords plain text, prefix auto-added. */
export function formula(el, src, inWords) {
  const f = h("div", { class: "formula" });
  tex(f, src, { display: true });
  watchOverflow(f, "Formula"); // long formula scrolls: focusable + named only then
  const text = /^in words:/i.test(inWords) ? inWords : `In words: ${inWords}`;
  el.append(f, h("p", { class: "in-words" }, text));
  return f;
}

// One matrix/vector entry as TeX; optional colour class wraps it.
function entry(x, d, cls) {
  let t;
  if (typeof x !== "number" || Number.isNaN(x)) t = "\\text{—}";
  else if (!Number.isFinite(x)) t = x > 0 ? "\\infty" : "-\\infty";
  else t = fmt(x, d);
  return cls ? `\\htmlClass{${cls}}{${t}}` : t;
}

/** Column vector TeX: texVec([2,1], 4, "c-q") -> bmatrix. cls optional colour class. */
export const texVec = (v, d = 4, cls) =>
  `\\begin{bmatrix}${v.map((x) => entry(x, d, cls)).join("\\\\")}\\end{bmatrix}`;

/** Row vector TeX (bmatrix on one line). */
export const texRow = (v, d = 4, cls) =>
  `\\begin{bmatrix}${v.map((x) => entry(x, d, cls)).join("&")}\\end{bmatrix}`;

/** Bracketed TeX of given inputs: shortest decimals (0.5 not 0.5000). Flat vector becomes a row or a column (flat). cls colours entries. Replaces per-module bm(). */
export function texGiven(M, cls, { flat = "row" } = {}) {
  const rows = Array.isArray(M[0]) ? M : flat === "column" ? M.map((x) => [x]) : [M];
  const e = (x) => {
    const t = Number.isNaN(x) ? "\\text{—}" : Number.isFinite(x) ? String(+x.toFixed(4)) : x > 0 ? "\\infty" : "-\\infty";
    return cls ? `\\htmlClass{${cls}}{${t}}` : t;
  };
  return `\\begin{bmatrix}${rows.map((r) => r.map(e).join("&")).join("\\\\")}\\end{bmatrix}`;
}

/** Matrix TeX (bmatrix). cls optional colour class, e.g. "c-k". */
export const texMat = (M, d = 4, cls) =>
  `\\begin{bmatrix}${M.map((r) => r.map((x) => entry(x, d, cls)).join("&")).join("\\\\")}\\end{bmatrix}`;
