// Attention-only helpers: TeX for editable matrices and an argmax. Generic form code lives in js/ui/forms.js.
import { maxOf } from "../../core/num.js";

const trim = (x) => (Number.isNaN(x) ? "\\text{—}" : Number.isFinite(x) ? String(+x.toFixed(4)) : x > 0 ? "\\infty" : "-\\infty");

/** Bracketed matrix TeX without forced decimals (for inputs). cls colours every entry. Vector becomes one row. */
export function bm(M, cls) {
  const R = Array.isArray(M[0]) ? M : [M];
  const e = (x) => (cls ? `\\htmlClass{${cls}}{${trim(x)}}` : trim(x));
  return `\\begin{bmatrix}${R.map((r) => r.map(e).join("&")).join("\\\\")}\\end{bmatrix}`;
}

/** Index of the largest entry (first on ties). */
export const argmax = (v) => v.indexOf(maxOf(v));
