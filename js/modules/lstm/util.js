// LSTM-only helpers: number text, gate colour scale, TeX lines and the weights table. Generic form code lives in js/ui/forms.js.
import { fmt } from "../../ui/format.js";
import { h } from "../../ui/dom.js";
import { numInput } from "../../ui/forms.js";

/** Shortest decimal for typed-in numbers: 0.5, not 0.5000. */
export const num = (x) => String(+x.toFixed(4));

/** fmt(x, 4), but tiny non-zero values go to exponent form so 1e-7 never shows as 0.0000. */
export const fmtSci = (x, d = 4) => (Number.isFinite(x) && x !== 0 && Math.abs(x) < 5 * 10 ** -(d + 1) ? x.toExponential(2) : fmt(x, d));

/** Gate scale colour for a value in [0,1]: red (closed) to green (open), mixed in oklch (DESIGN.md s2). */
export const gateColor = (v) => `color-mix(in oklch, var(--c-gate-hi) ${Math.round(100 * Math.max(0, Math.min(1, v)))}%, var(--c-gate-lo))`;

/** Whole steps until a factor falls below 1% as the main text, the exact crossing as secondary text. Infinity: never. */
export const fallText = (x) => (Number.isFinite(x) ? `${Math.ceil(x)} steps (crosses 1% at t ≈ ${fmt(x, 1)})` : "never (factor is not below 1)");

const par = (x) => (x < 0 ? `(${num(x)})` : num(x)); // brackets keep a negative factor readable

/** TeX line "sym = act(w_h·h + w_x·x + b) = act(pre) = val" with the numbers of one scalar gate. act is a TeX command such as \sigma. */
export const gateLine = (sym, act, wh, wx, b, hPrev, x, pre, val) =>
  `${sym}=${act}(${num(wh)}\\cdot${par(hPrev)}+${num(wx)}\\cdot${par(x)}+${par(b)})=${act}(${fmt(pre, 4)})=${fmt(val, 4)}`;

/** Bracketed matrix TeX without forced decimals (for given inputs). cls colours every entry. A flat vector is one column. */
export function bm(M, cls) {
  const R = Array.isArray(M[0]) ? M : M.map((x) => [x]);
  const e = (x) => (cls ? `\\htmlClass{${cls}}{${num(x)}}` : num(x));
  return `\\begin{bmatrix}${R.map((r) => r.map(e).join("&")).join("\\\\")}\\end{bmatrix}`;
}

/**
 * Table of weights: one row per gate, columns w_h, w_x, b (keys `${key}h`, `${key}x`, `${key}b` of p).
 * rows: [[key, label, colourClass]]. Returns { el, sync(p) } where sync refreshes the inputs from p.
 */
export function gateTable(p, rows, caption, onChange, { bias = true } = {}) {
  const inputs = [];
  const cur = { ...p };
  const cols = bias ? ["h", "x", "b"] : ["h", "x"];
  const body = rows.map(([key, label, cls]) => {
    const cells = cols.map((k) => {
      const name = `${key}${k}`;
      const input = numInput(cur[name], `${label} ${k === "b" ? "bias b" : k === "h" ? "weight on h" : "weight on x"}`, (v) => {
        cur[name] = v;
        onChange({ ...cur });
      });
      inputs.push([name, input]);
      return h("td", {}, input);
    });
    return h("tr", {}, h("th", { scope: "row", class: cls }, label), ...cells);
  });
  const el = h(
    "table",
    { class: "gate-table" },
    h("caption", { class: "fld-l" }, caption),
    h("thead", {}, h("tr", {}, h("td"), ...["weight on h(t−1)", "weight on x(t)", "bias b"].slice(0, cols.length).map((t) => h("th", { scope: "col" }, t)))),
    h("tbody", {}, ...body),
  );
  return {
    el,
    sync(next) {
      Object.assign(cur, next);
      inputs.forEach(([name, input]) => {
        if (document.activeElement !== input) input.value = String(next[name]);
      });
    },
  };
}
