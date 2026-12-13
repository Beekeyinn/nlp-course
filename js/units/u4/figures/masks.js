// 4.3.1 masked attention and 4.3.2 causal attention: mask grids, weights, the future that cannot change the past.
import { add, causalMask, kvCache, softmax, visibilityGrid } from "../../../core/attention.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { barsRow, chain, chipRow, matRow, vec } from "./blocks.js";

const MASK_KEY = [{ t: "masked: −∞ before softmax, weight exactly 0", hue: "mask" }, { t: "attention weight", hue: "attn" }];
const W_KEY = [{ t: "attention weight", hue: "attn" }];
const lower = (W) => W.map((r, i) => r.map((x, j) => (j > i ? null : x)));
const keys = (n) => Array.from({ length: n }, (_, i) => `key ${i + 1}`);
const toks = (n) => Array.from({ length: n }, (_, i) => `t${i + 1}`);

/** Where Q, K and V come from: the rows that tell causal from cross-attention. */
export const causalVsCrossRows = () => [
  chipRow("Causal self-attention (decoder reads itself)", [{ t: "Q ← decoder", hue: "q" }, { t: "K ← decoder", hue: "k" }, { t: "V ← decoder", hue: "v" }, { t: "mask: triangle", sub: "no future", hue: "mask" }]),
  chipRow("Cross-attention (decoder reads the encoder)", [{ t: "Q ← decoder", hue: "q" }, { t: "K ← encoder", hue: "k" }, { t: "V ← encoder", hue: "v" }, { t: "no causal mask", sub: "full rectangle" }]),
];

/** One picture per step of the 4.3.1 stepper (scores, scale, add mask, softmax, compare). */
export function maskPicture(i, c, ex) {
  const k3 = keys(3);
  const raw = ex.row.scores[0];
  const bar = (v, o = {}) => k3.map((label, j) => ({ label, value: v[j], max: o.max, c: o.c, off: j === 2 && o.off, text: j === 2 && o.dash ? "−∞" : undefined }));
  const sc = c.rowScaled[0];
  const mx = Math.max(...raw);
  return [
    { rows: [barsRow("Raw scores", bar(raw, { max: mx }), { c: "ink" })] },
    { rows: [barsRow("Raw scores", bar(raw, { max: mx }), { c: "ink" }), barsRow("Divided by √dₖ", bar(sc, { max: mx }), { c: "ink" })] },
    { legend: MASK_KEY, rows: [barsRow("Scaled + mask (key 3 is padding)", bar(sc, { max: mx, off: true, dash: true }), { c: "ink" })] },
    { legend: MASK_KEY, rows: [barsRow("Weights with the mask", bar(c.rowMasked[0], { c: "attn", off: true }))] },
    { legend: MASK_KEY, rows: [barsRow("Without the mask", bar(c.rowFree[0], { c: "attn" })), barsRow("With the mask", bar(c.rowMasked[0], { c: "attn", off: true }))] },
  ][i];
}

/** 4.3.1 theory; c = c431 values, ex = examples. */
export const maskFigure = (c, ex) => {
  const t3 = ["t1", "t2", "t3"];
  const pad = t3.map(() => ["I", "love", "PAD"].map((w) => (w === "PAD" ? -Infinity : 0)));
  const k3 = keys(3);
  const fully = Number.isNaN(c.fullyMasked[0]) ? "NaN (all positions masked)" : vec(c.fullyMasked);
  return rowsFigure(() => [
    { note: "Blocked cells show −∞ and end as exactly 0 after softmax.", legend: MASK_KEY, rows: [matRow("Scaled scores + mask", c.causalScaled, { c: "ink", dec: 2, rows: t3, cols: t3 }), matRow("Weights", c.causalWeights, { c: "attn", domain: [0, 1], rows: t3, cols: t3 })] },
    { note: "Key 3 is blocked; the other two weights grow to fill the whole.", legend: MASK_KEY, rows: [barsRow("Before the mask", k3.map((label, j) => ({ label, value: c.rowFree[0][j], c: "attn" }))), barsRow("After adding −∞ to key 3", k3.map((label, j) => ({ label, value: c.rowMasked[0][j], c: "attn", off: j === 2 })))] },
    {
      note: "Zero key 3 after softmax, then check the row sum.",
      legend: W_KEY,
      rows: [
        chipRow("Mask, then softmax (correct)", [{ t: vec(c.rowMasked[0]), hue: "attn", cls: "is-win" }, { t: `row sum ${fmt(c.rowMasked[0].reduce((a, b) => a + b, 0), 4)}` }]),
        chipRow("Softmax, then zero key 3 (wrong)", chain([{ t: vec(c.rowZeroAfter), sub: `row sum ${fmt(c.rowZeroAfterSum, 4)}`, cls: "is-miss" }, { t: vec([...c.rowRenormalised, 0]), sub: "after renormalising", hue: "attn" }])),
      ],
    },
    { note: "A padding mask hides the PAD column for every query row.", legend: MASK_KEY, rows: [matRow("Padding mask for I love PAD", pad, { c: "mask", dec: 0, rows: ["I", "love", "PAD"], cols: ["I", "love", "PAD"] })] },
    { legend: MASK_KEY, rows: [matRow("Causal mask", causalMask(3), { c: "mask", dec: 0, rows: t3, cols: t3 }), matRow("Padding mask", pad, { c: "mask", dec: 0, rows: t3, cols: ["I", "love", "PAD"] }), matRow("Sum: both regions blocked", add(causalMask(3), pad), { c: "mask", dec: 0, rows: t3, cols: t3 })] },
    {
      note: "Every cell of the row is blocked: softmax divides 0 by 0.",
      legend: MASK_KEY,
      rows: [matRow("A fully masked row", [[-Infinity, -Infinity, -Infinity]], { c: "mask", rows: ["row"], cols: k3 }), chipRow("Softmax of that row", [{ t: fully, cls: "is-miss" }]), chipRow("A normal row with one open key", [{ t: vec(softmax([0, -Infinity, -Infinity])), hue: "attn", cls: "is-win" }])],
    },
    {
      note: "Left: a mask on the score grid. Right: a word replaced in the input.",
      legend: [{ t: "masked pair (attention mask)", hue: "mask" }],
      rows: [matRow("Attention mask: pairs hidden from softmax", causalMask(3), { c: "mask", dec: 0, rows: t3, cols: t3 }), chipRow("Masked language modelling: a word hidden from the input", ["The", "cat", "[MASK]", "on", "the", "mat"].map((t) => (t === "[MASK]" ? { t, sub: "word hidden", cls: "is-new" } : { t })))],
    },
  ]);
};

/** One picture per step of the 4.3.2 stepper (scores, scale and mask, softmax, blend, edit the future). */
export function causalPicture(i, c) {
  const t3 = toks(3);
  return [
    { rows: [matRow("Scores Q·Kᵀ", c.triScores, { c: "ink", dec: 0, rows: t3, cols: t3 })] },
    { legend: MASK_KEY, rows: [matRow("Scaled by √dₖ, upper triangle −∞", c.triScaled, { c: "ink", dec: 2, rows: t3, cols: t3 })] },
    { legend: MASK_KEY, rows: [matRow("Weights A (row 1 is [1, 0, 0])", lower(c.triWeights), { c: "attn", domain: [0, 1], rows: t3, cols: t3 })] },
    { legend: [{ t: "output", hue: "ctx" }], rows: [matRow("Output Z = A·V", c.triOutput, { c: "ctx", rows: t3 })] },
    { legend: [{ t: "output", hue: "ctx" }], rows: [matRow("Z before the edit (with mask)", c.triOutput, { c: "ctx", rows: t3 }), matRow("Z after editing token 3 (with mask)", c.editedCausalOutput, { c: "ctx", rows: t3 }), matRow("Z after editing token 3 (no mask)", c.editedFreeOutput, { c: "ctx", rows: t3 })] },
  ][i];
}

/** 4.3.2 theory; c = c432 values, ex = examples. */
export const causalFigure = (c, ex) => {
  const t3 = toks(3);
  const t4 = toks(4);
  const grid = visibilityGrid(4, "causal");
  const gen = grid.map((r, i) => (i < 2 ? r : r.map(() => NaN)));
  const cache = [1, 2, 3, 4].map((t) => kvCache(t, ex.count.dk));
  const Z = (label, M) => matRow(label, M, { c: "ctx", rows: t3 });
  return rowsFigure(() => [
    { note: "Each token is predicted from the tokens to its left only.", rows: [chipRow("Next-token prediction", chain([{ t: "I", sub: "start" }, { t: "like", sub: "reads: I" }, { t: "NLP", sub: "reads: I like" }]))] },
    { note: `${c.pairs4} pairs visible of ${c.pairs4Full}: the diagonal counts.`, legend: MASK_KEY, rows: [matRow("Causal mask M (row = query, column = key)", causalMask(4), { c: "mask", dec: 0, rows: t4, cols: t4 }), chipRow("Counts", [{ t: `${c.pairs4} visible`, cls: "is-win" }, { t: `${c.pairs4Full - c.pairs4} blocked`, cls: "is-miss" }])] },
    { legend: [{ t: "attention weight", hue: "attn" }, { t: "value", hue: "v" }, { t: "output", hue: "ctx" }], rows: [matRow("Weights A", lower(c.triWeights), { c: "attn", domain: [0, 1], rows: t3, cols: t3 }), matRow("Values V", ex.tri.V, { c: "v", dec: 0, rows: t3 }), Z("Output Z", c.triOutput)] },
    { note: "Edit token 3: with the mask only row 3 changes; without it every row changes.", legend: [{ t: "output", hue: "ctx" }], rows: [Z("With mask, before", c.triOutput), Z("With mask, after the edit", c.editedCausalOutput), Z("No mask, before", c.triFreeOutput), Z("No mask, after the edit", c.editedFreeOutput)] },
    { note: "Training fills the whole grid in one pass; generation adds one row per new token.", legend: W_KEY, rows: [matRow("Training: all rows at once", grid, { c: "attn", dec: 0, domain: [0, 1], rows: t4, cols: t4 }), matRow("Generation, after 2 tokens: later rows not there yet", gen, { c: "attn", dec: 0, domain: [0, 1], rows: t4, cols: t4 })] },
    { note: "Dot products per step, with and without the cache.", rows: [barsRow("Dot products at step t, with a KV cache", cache.map((x, i) => ({ label: `step ${i + 1}`, value: x.withCache, max: cache[3].withoutCache, dec: 0 }))), barsRow("Dot products at step t, recomputing everything", cache.map((x, i) => ({ label: `step ${i + 1}`, value: x.withoutCache, max: cache[3].withoutCache, dec: 0 })))] },
    { note: "Where Q, K and V come from, and which mask applies, in each case.", legend: [{ t: "query", hue: "q" }, { t: "key", hue: "k" }, { t: "value", hue: "v" }], rows: causalVsCrossRows() },
  ]);
};
