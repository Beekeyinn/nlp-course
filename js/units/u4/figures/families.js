// 4.4.2 encoder-only, decoder-only and encoder-decoder; 4.4.3 computational advantages: who sees whom, counts, costs.
import { attentionCost } from "../../../core/attention.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { barsRow, chain, chipRow, matRow } from "./blocks.js";
import { grp } from "../bind.js";

const SEE = [{ t: "pair visible", hue: "attn" }, { t: "pair blocked (−∞)", hue: "mask" }];
const toks = (n, p = "t") => Array.from({ length: n }, (_, i) => `${p}${i + 1}`);

/** 4.4.2; c = c442 values, ex = examples. */
export const familiesFigure = (c, ex) => {
  const [n, ns, nt] = [ex.pairs.n, ex.pairs.nSrc, ex.pairs.nTgt];
  const grid = (label, g, rows, cols) => matRow(label, g, { c: "attn", dec: 0, domain: [0, 1], rows, cols });
  const cross = Array.from({ length: nt }, () => Array.from({ length: ns }, () => 1));
  return rowsFigure(() => [
    {
      rows: [chipRow("Encoder-only: the encoder tower", [{ t: "BERT" }, { t: "RoBERTa" }]), chipRow("Decoder-only: the decoder tower, cross-attention removed", [{ t: "GPT" }, { t: "LLaMA" }]), chipRow("Encoder-decoder: both towers", [{ t: "T5" }, { t: "original Transformer" }])],
    },
    { legend: SEE, rows: [grid("Encoder-only visibility", c.fullGrid, toks(n), toks(n)), chipRow("Masked-word prediction", ["The", "cat", "[MASK]", "on", "the", "mat"].map((t) => (t === "[MASK]" ? { t, sub: "to predict", cls: "is-new" } : { t })))] },
    { legend: SEE, rows: [grid("Decoder-only visibility", c.causalGrid, toks(n), toks(n)), chipRow("Generation", chain([{ t: "Once upon" }, { t: "a", sub: "new" }, { t: "time", sub: "new" }]))] },
    { legend: SEE, rows: [grid("Encoder: bidirectional", c.fullGrid, toks(ns, "s"), toks(ns, "s")), grid("Decoder: causal", c.causalGrid, toks(nt), toks(nt)), grid("Cross-attention: decoder reads all of the source", cross, toks(nt), toks(ns, "s"))] },
    {
      note: `Attention pairs in one encoder-decoder layer pair: ${c.fullPairs} + ${c.causalPairs} + ${c.crossPairs} = ${c.allPairs}.`,
      rows: [barsRow("Visible pairs for 4 tokens", [{ label: "bidirectional n²", value: c.fullPairs, max: c.fullPairs, dec: 0, c: "attn" }, { label: "causal n(n+1)/2", value: c.causalPairs, max: c.fullPairs, dec: 0, c: "attn" }, { label: "cross n_q × n_k", value: c.crossPairs, max: c.fullPairs, dec: 0, c: "attn" }])],
    },
    { rows: [chipRow("Classification, tagging, retrieval", [{ t: "encoder-only", cls: "is-win" }]), chipRow("Open-ended generation", [{ t: "decoder-only", cls: "is-win" }]), chipRow("Translation, summarisation", [{ t: "encoder-decoder", cls: "is-win" }])] },
  ]);
};

/** 4.4.3; c = c443 values, ex = examples. */
export const costFigure = (c, ex) => {
  const [N, d] = [8, ex.cost.d];
  const kv = [1024, 2048, 4096].map((n) => ({ n, gib: attentionCost(n, ex.mem).kvCacheBytes / 2 ** 30 }));
  return rowsFigure(() => [
    { note: `Between token 1 and token ${N} a recurrent signal crosses ${N - 1} steps; attention needs 1.`, rows: [barsRow("Longest path between two tokens", [{ label: "recurrent: n − 1", value: N - 1, max: N - 1, dec: 0 }, { label: "self-attention", value: 1, max: N - 1, dec: 0, c: "attn" }])] },
    { note: "Sequential operations per layer: 1 for attention, n for recurrence.", rows: [barsRow("Sequential operations per layer", [{ label: "recurrent: n", value: N, max: N, dec: 0 }, { label: "self-attention", value: 1, max: N, dec: 0, c: "attn" }])] },
    { rows: [{ table: { caption: "Per-layer cost for length n, width d", head: ["Layer type", "Complexity per layer", "Sequential operations", "Maximum path length"], rows: [["Self-attention", "O(n²·d)", "O(1)", "O(1)"], ["Recurrent", "O(n·d²)", "O(n)", "O(n)"], ["Convolutional, kernel k", "O(k·n·d²)", "O(1)", "O(log_k n)"]], mark: 0 } }] },
    {
      note: `At n = ${ex.cost.nLong} attention costs ${fmt(c.ratioLong, 0)} times more than recurrence; at n = ${ex.cost.nShort} it costs less (width d = ${d}).`,
      rows: [barsRow(`n = ${ex.cost.nShort}`, [{ label: "attention n²d", value: c.attnShort, max: c.recShort, text: grp(c.attnShort), c: "attn" }, { label: "recurrent nd²", value: c.recShort, max: c.recShort, text: grp(c.recShort) }]), barsRow(`n = ${ex.cost.nLong}`, [{ label: "attention n²d", value: c.attnLong, max: c.attnLong, text: grp(c.attnLong), c: "attn" }, { label: "recurrent nd²", value: c.recLong, max: c.attnLong, text: grp(c.recLong) }])],
    },
    { note: `The score tables for n = 4096, 32 heads and 2 bytes: ${fmt(c.scoreGiBBig, 1)} GiB for one layer.`, rows: [barsRow(`Score tables, ${ex.small.heads} heads, ${ex.small.bytes} bytes`, [{ label: `n = ${ex.small.n}`, value: c.scoreMiBSmall, max: c.scoreMiBDoubled, text: `${fmt(c.scoreMiBSmall, 0)} MiB`, c: "attn" }, { label: `n = ${2 * ex.small.n}`, value: c.scoreMiBDoubled, max: c.scoreMiBDoubled, text: `${fmt(c.scoreMiBDoubled, 0)} MiB`, c: "attn" }])] },
    { note: "The cache grows by one row per generated token.", rows: [barsRow(`KV cache, ${ex.mem.layers} layers, $d_{\\text{model}}$ ${ex.mem.dModel}`, kv.map((x) => ({ label: `${x.n} tokens`, value: x.gib, max: kv[2].gib, text: `${fmt(x.gib, 1)} GiB` })))] },
  ]);
};
