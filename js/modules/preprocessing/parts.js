// Module-only parts: symbol chips, store-synced inputs, capped text field, HMM matrix table. Generic form controls live in js/ui/forms.js.
import { h } from "../../ui/dom.js";
import { numInput, scrollRegion, textField } from "../../ui/forms.js";

/** Free-text cap (space-separated tokens). A box can feed an n x n table or a trellis, so size is bounded. */
export const MAX_TOKENS = 40;
export const CAP_HINT = `Up to ${MAX_TOKENS} space-separated tokens; extra ones are cut.`;

/** text cut after its MAX_TOKENS-th space-separated chunk; same text when short. */
export function capTokens(text, max = MAX_TOKENS) {
  let n = 0;
  for (const m of String(text).matchAll(/\S+/g)) if (++n === max) return text.slice(0, m.index + m[0].length);
  return text;
}

/** forms.textField that trims itself to MAX_TOKENS and says so. opts as forms.textField. */
export function capField(label, value, onInput, opts = {}) {
  const f = textField(
    label,
    value,
    (v) => {
      const t = capTokens(v);
      if (t !== v) f.input.value = t;
      onInput(t);
    },
    { hint: CAP_HINT, ...opts },
  );
  return f;
}

/** One symbol chip. cls adds modifiers such as is-new. */
export const chip = (text, cls = "", title = null) => h("span", { class: `chip ${cls}`.trim(), title }, text);

/** Keep a control in step with a store key (the control's own edits come through the store). */
export function sync(input, st, key, show = String) {
  return st.on((s) => {
    const v = show(s[key]);
    if (input.value !== v && document.activeElement !== input) input.value = v;
  });
}

/**
 * Matrix of number inputs (0..1) inside a table with row and column headers and an optional live row-sum column.
 * onChange(M) gets a fresh copy. setSums(texts) repaints the sum column.
 */
export function matrixTable(caption, M, { rowLabels, colLabels, cornerLabel = "", onChange, sums = null }) {
  const cur = M.map((r) => r.slice());
  const sumCells = [];
  const body = cur.map((r, i) => {
    const cells = r.map((v, j) =>
      h("td", {}, numInput(v, `${caption}, ${rowLabels[i]} to ${colLabels[j]}`, (x) => {
        cur[i][j] = x;
        onChange(cur.map((q) => q.slice()));
      }, { min: 0, max: 1, step: 0.05 })),
    );
    const sumCell = sums ? h("td", { class: "sum" }, h("span", { "data-output": "" }, "")) : null;
    if (sumCell) sumCells.push(sumCell.firstChild);
    return h("tr", {}, h("th", { scope: "row" }, rowLabels[i]), ...cells, sumCell);
  });
  const table = h(
    "table",
    { class: "ed-table" },
    h("caption", {}, caption),
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, cornerLabel), ...colLabels.map((c) => h("th", { scope: "col" }, c)), sums ? h("th", { scope: "col" }, "row sum") : null)),
    h("tbody", {}, ...body),
  );
  return {
    el: scrollRegion(`${caption}; scrolls sideways when narrow`, table),
    setSums: (texts) => texts.forEach((t, i) => (sumCells[i].textContent = t)),
  };
}
