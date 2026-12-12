// Module-only helpers: number formats and data-flow spec builders. Generic form/DOM helpers live in js/ui (forms.js, dom.js).

/** Percent string with 2 decimals from a fraction; non-finite -> words. */
export const pct = (x) => (Number.isFinite(x) ? `${(100 * x).toFixed(2)}%` : "not defined");

/** Whole number with thousands separators; non-finite -> words. */
export const int = (x) => (Number.isFinite(x) ? Math.round(x).toLocaleString("en-US") : "not defined");

// Data-flow spec helpers. Box pitch 260 x 200 keeps edges at 120+ units (chips need room).
export const B = (id, label, col, row, colorVar, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar, math });
export const E = (from, to, shape, extra = {}) => ({ from, to, shape, ...extra });
export const M = (tex, inWords, values) => ({ tex, inWords, values });
export const pk = (edge, label, colorVar, shape) => ({ edge, label, colorVar, shape });
export const sh = (...d) => `[${d.join(", ")}]`;
