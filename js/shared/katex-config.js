// Shared KaTeX config. Pure: no DOM, no window. Node and browser import it.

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

export const MACROS = Object.fromEntries(
  Object.entries(CLASSES).map(([name, cls]) => [`\\${name}`, `\\htmlClass{${cls}}{#1}`]),
);

// trust: only \htmlClass with a c-*/is-* class; blocks \href, \includegraphics etc.
export const trust = (ctx) => ctx.command === "\\htmlClass" && /^(c|is)-[\w-]+$/.test(ctx.class);

/** Fresh options per call: \gdef mutates macros. */
export const katexOptions = (overrides = {}) => ({
  strict: "ignore",
  trust,
  macros: { ...MACROS },
  ...overrides,
});
