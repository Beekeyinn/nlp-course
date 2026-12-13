// 4.3.3 cross-attention: decoder queries reach encoder keys; rectangular maps; fixed encoder memory.
import { attention } from "../../../core/attention.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { arcsRow, barsRow, chain, chipRow, matRow, vec } from "./blocks.js";
import { causalVsCrossRows } from "./masks.js";

const KEY = [{ t: "query (decoder)", hue: "q" }, { t: "key (encoder)", hue: "k" }, { t: "attention weight", hue: "attn" }];
const DEC = ["Le", "chat", "dort"];

/** One picture per step of the 4.3.3 stepper (scores, scale, softmax, context, next token). */
export function crossPicture(i, c, ex) {
  const src = ex.chat.source;
  const bars = (v, cl, max) => src.map((label, j) => ({ label: `key of ${label}`, value: v[j], max, c: cl }));
  const sc = c.chatScores;
  const ctxRow = (label, v) => chipRow(label, [{ t: vec(v), hue: "ctx", cls: "is-win" }]);
  return [
    { rows: [barsRow('Scores of the query "chat"', bars(sc, null, Math.max(...sc)), { c: "ink" })] },
    { rows: [barsRow("Scores", bars(sc, null, Math.max(...c.chatScaled)), { c: "ink" }), barsRow("Divided by √dₖ", bars(c.chatScaled, null, Math.max(...c.chatScaled)), { c: "ink" })] },
    { legend: KEY, rows: [barsRow("Weights of chat over the source", bars(c.chatWeights, "attn", 1))] },
    { legend: [{ t: "value", hue: "v" }, { t: "context vector", hue: "ctx" }], rows: [matRow("Source values V", ex.chat.V, { c: "v", dec: 0, rows: src }), ctxRow("Context of chat = weights · V", c.chatContext)] },
    { legend: KEY, rows: [matRow("Weights: one row per decoder word", [c.chatWeights, c.dortWeights], { c: "attn", domain: [0, 1], rows: ["chat", "dort"], cols: src }), matRow("Context vectors", [c.chatContext, c.dortContext], { c: "ctx", rows: ["chat", "dort"] })] },
  ][i];
}

/** 4.3.3 theory; c = c433 values, ex = examples. */
export const crossFigure = (c, ex) => {
  const src = ex.chat.source;
  const Q3 = [[2, 0], [0, 2], [1, 1]];
  const wide = attention(Q3, [...ex.chat.K, [1, 1]], [...ex.chat.V, [1, 0]]).weights;
  const cols4 = [...src, "extra"];
  const link = (row, w) => w.map((x, j) => ({ from: row, to: j, w: x }));
  return rowsFigure(() => [
    { legend: KEY, rows: [arcsRow("Two sequences", { layout: "cols", left: DEC.map((t) => ({ t, c: "q" })), right: src.map((t) => ({ t, c: "k" })), links: [] })] },
    { legend: KEY, rows: [matRow("3 decoder words × 4 source words", wide, { c: "attn", domain: [0, 1], rows: DEC, cols: cols4, dec: 2 })] },
    { note: `Context of chat: ${vec(c.chatContext)}.`, legend: KEY, rows: [arcsRow('"chat" reads the source', { layout: "cols", left: DEC.map((t, i) => ({ t, c: i === 1 ? "q" : null })), right: src.map((t) => ({ t, c: "k" })), links: link(1, c.chatWeights) }), chipRow("Context = weights · V", [{ t: vec(c.chatContext), hue: "ctx" }])] },
    { legend: KEY, rows: [arcsRow("Le chat dort reads The cat sleeps", { layout: "cols", left: DEC.map((t, i) => ({ t, c: i > 0 ? "q" : null })), right: src.map((t) => ({ t, c: "k" })), links: [...link(1, c.chatWeights), ...link(2, c.dortWeights)] })] },
    { legend: KEY, rows: [matRow("Weights of chat and dort", [c.chatWeights, c.dortWeights], { c: "attn", domain: [0, 1], rows: ["chat", "dort"], cols: src }), matRow("Context vectors", [c.chatContext, c.dortContext], { c: "ctx", rows: ["chat", "dort"] })] },
    { legend: [{ t: "query", hue: "q" }, { t: "key", hue: "k" }, { t: "value", hue: "v" }], rows: causalVsCrossRows() },
    { legend: KEY, rows: [chipRow("Encoder memory", [{ t: "K and V, computed once", cls: "is-win" }]), chipRow("Four decoding steps, each reads all of it", chain([1, 2, 3, 4].map((n) => ({ t: `step ${n}`, sub: "new query row", hue: "q" }))))] },
    { rows: [chipRow("Translation decoder layer", chain([{ t: "masked self-attention" }, { t: "cross-attention", sub: "reads encoder memory", cls: "is-win" }, { t: "feed-forward" }])), chipRow("Vision-language model", chain([{ t: "text decoder" }, { t: "cross-attention", sub: "reads image patches", cls: "is-win" }]))] },
  ]);
};
