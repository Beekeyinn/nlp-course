// 4.4.1 Transformer block: layer rows, Add & Norm and FFN by hand, and the 14-box encoder-decoder data flow over a toy run.
import { decoderLayer, encoderLayer, matmul } from "../../../core/attention.js";
import { h, T } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { matrixEditor } from "../../../ui/forms.js";
import { dataflowFigure } from "../../../ui/pane.js";
import { TGT_WORDS, derive } from "../../../modules/attention/toy.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { grp } from "../bind.js";
import { barsRow, chipRow, matRow, vec } from "./blocks.js";

/** One picture per step of the 4.4.1 stepper (residual sum, mean and variance, normalise, widen, narrow). */
export function blockPicture(i, c, ex) {
  const [x, sub] = [ex.ln.x, ex.ln.sub];
  const pre = matmul(ex.ffnEx.x, ex.ffnEx.W1)[0].map((v, j) => v + ex.ffnEx.b1[j]);
  const row = (label, v, o = {}) => matRow(label, [v], { c: "ink", dec: 0, ...o });
  return [
    { rows: [row("Token x", x), row("Sub-layer output", sub), row("Sum z = x + Sublayer(x)", c.lnSum)] },
    { rows: [row("z", c.lnSum), chipRow("Over the four numbers of this token", [{ t: `mean ${fmt(c.lnMean, 0)}` }, { t: `variance ${fmt(c.lnVariance, 0)}` }])] },
    { legend: [{ t: "below zero", hue: "scalen" }, { t: "above zero", hue: "scalep" }], rows: [row("z", c.lnSum), row("LN(z) = (z − μ) / σ", c.lnOut, { div: true, domain: [-1, 1] })] },
    { legend: [{ t: "below zero", hue: "scalen" }, { t: "above zero", hue: "scalep" }], rows: [row("x·W1 + b1 (widened)", pre, { div: true }), row("After ReLU: negatives become 0", c.ffnHidden[0], { div: true })] },
    { rows: [row("Hidden vector", c.ffnHidden[0], {}), row("FFN(x) = hidden·W2 + b2", c.ffnOut[0], { dec: 1 })] },
  ][i];
}

/** 4.4.1 theory; c = c441 values, ex = examples. */
export const blockFigure = (c, ex) => {
  const d = derive({ src: ["the", "cat", "sleeps"], tgt: ["le", "chat"] });
  const probs = TGT_WORDS.map((w, i) => ({ label: w, value: d.probs[i], c: "attn" }));
  const sub = (t, s, cls) => chipRow(undefined, [{ t, sub: s, cls }]);
  return rowsFigure(() => [
    {
      note: "The source enters the encoder; the encoder's final output feeds every decoder layer.",
      rows: [
        chipRow("Top", [{ t: "Encoder memory", sub: "after N layers" }, { t: "Linear + softmax", sub: "next-token probabilities" }]),
        chipRow("Stacks", [{ t: "ENCODER × N" }, { t: "DECODER × N" }]),
        chipRow("Input", [{ t: "Source + PE" }, { t: "Shifted target + PE" }]),
      ],
    },
    { note: "Each sub-layer is added back to its own input (residual), then normalised.", rows: [sub("Add & Norm", "adds the input back", "is-new"), sub("Feed-forward", "each token on its own"), sub("Add & Norm", "adds the input back", "is-new"), sub("Self-attention", "no mask: all source tokens")] },
    { legend: [{ t: "below zero", hue: "scalen" }, { t: "above zero", hue: "scalep" }], rows: [matRow("z = x + Sublayer(x)", [c.lnSum], { c: "ink", dec: 0 }), matRow("LN(z): mean 0, variance 1", [c.lnOut], { c: "ink", dec: 0, div: true, domain: [-1, 1] })] },
    { note: "Widen to d_ff, keep the positives, narrow back; no arrows between tokens.", legend: [{ t: "below zero", hue: "scalen" }, { t: "above zero", hue: "scalep" }], rows: blockPicture(3, c, ex).rows },
    { note: "Decoder: masked self-attention, then cross-attention over the encoder memory, then feed-forward.", rows: [sub("Add & Norm", "after the feed-forward network", "is-new"), sub("Feed-forward"), sub("Add & Norm", "adds the input back", "is-new"), sub("Cross-attention", "K and V from the encoder memory", "is-win"), sub("Add & Norm", "adds the input back", "is-new"), sub("Masked self-attention", "no future tokens")] },
    { note: `Untrained toy weights: the guess "${d.best}" is not meaningful, only the path is.`, legend: [{ t: "probability", hue: "attn" }], rows: [barsRow("Last decoder row against the vocabulary", probs)] },
    { rows: [barsRow("One encoder layer (weights)", [{ label: "attention", value: c.attnParams, max: c.encLayerParams, text: grp(c.attnParams) }, { label: "feed-forward", value: c.ffnParams, max: c.encLayerParams, text: grp(c.ffnParams) }]), barsRow("One decoder layer (weights)", [{ label: "two attention blocks", value: 2 * c.attnParams, max: c.decLayerParams, text: grp(2 * c.attnParams) }, { label: "feed-forward", value: c.ffnParams, max: c.decLayerParams, text: grp(c.ffnParams) }])] },
  ]);
};

// ---- data flow ----

// 5 columns x 100 + 4 gaps of 40 = 660 units (+ pad): .df-stage min-width (0.8 x viewBox) stays under the 609 px pane at 1440, no sideways scroll
const B = (id, label, col, row, colorVar, math) => ({ id, label, x: col * 140, y: row * 140, w: 100, h: 64, colorVar, math });
const E = (from, to, shape) => ({ from, to, shape });
const pk = (edge, label, colorVar, shape) => ({ edge, label, colorVar, shape });
const M = (tex, inWords, values) => ({ tex, inWords, values });

const run = (s, toy) => {
  const enc = encoderLayer(s.X, toy.enc);
  return { enc, dec: decoderLayer(s.Y, enc.output, toy.dec) };
};

/** Flow spec over state { X, Y }; every number comes from encoderLayer / decoderLayer. */
function blockSpec(toy) {
  const sh = (rows) => (s) => `[${s[rows].length}, ${s.X[0].length}]`;
  const [n, m] = [sh("X"), sh("Y")];
  const R = (s) => run(s, toy);
  const boxes = [
    B("src", "Source + PE", 0, 0, "--c-emb", (s) => M(T`X=E(\text{source})+\pos{PE}`, "one row per source token: its embedding plus its position code.", { X: s.X })),
    B("enc-sa", "Self-attention", 1, 0, null, (s) => M(T`\mathrm{MHA}(X)`, "every source token reads every other source token, in 2 heads.", { "head 1 weights": R(s).enc.mh.heads[0].weights, output: R(s).enc.mh.output })),
    B("enc-an1", "Add & Norm", 2, 0, null, (s) => M(T`\mathrm{LN}(X+\mathrm{MHA}(X))`, "add the input back, then rescale each row.", { "X′": R(s).enc.an1 })),
    B("enc-ffn", "Feed-forward", 3, 0, null, (s) => M(T`\max(0,xW_1+b_1)W_2+b_2`, "the same small network on every token, no mixing between tokens.", { hidden: R(s).enc.ffn.hidden, output: R(s).enc.ffn.output })),
    B("enc-an2", "Add & Norm", 4, 0, null, (s) => M(T`\mathrm{LN}(X'+\mathrm{FFN}(X'))`, "second residual add and rescale: the encoder layer is done.", { H: R(s).enc.output })),
    B("memory", "Encoder memory", 4, 1, "--c-emb", (s) => M(T`H_{\text{enc}}\;\to\;\k{K},\;\v{V}`, "the finished source representation supplies keys and values.", { H: R(s).enc.output })),
    B("tgt", "Shifted target + PE", 0, 2, "--c-emb", (s) => M(T`Y=E(\text{target shifted right})+\pos{PE}`, "the target so far, shifted right, plus position codes.", { Y: s.Y })),
    B("dec-msa", "Masked self-attention", 1, 2, null, (s) => M(T`\mathrm{softmax}(QK^{\top}/\sqrt{d_k}+\mask{M})V`, "each target token reads itself and earlier ones only; masked scores are −∞.", { "head 1 weights": R(s).dec.msa.heads[0].weights })),
    B("dec-an1", "Add & Norm", 2, 2, null, (s) => M(T`\mathrm{LN}(Y+\cdot)`, "add the input back, then rescale.", { "Y′": R(s).dec.an1 })),
    B("dec-xa", "Cross-attention", 3, 2, null, (s) => M(T`\mathrm{softmax}(Q_dK_e^{\top}/\sqrt{d_k})V_e`, "queries from the decoder, keys and values from the encoder memory; no mask.", { "head 1 weights": R(s).dec.cross.heads[0].weights })),
    B("dec-an2", "Add & Norm", 4, 2, null, (s) => M(T`\mathrm{LN}(Y'+\cdot)`, "second residual add and rescale.", { "Y″": R(s).dec.an2 })),
    B("dec-ffn", "Feed-forward", 4, 3, null, (s) => M(T`\max(0,xW_1+b_1)W_2+b_2`, "the same small network on every target token.", { output: R(s).dec.ffn.output })),
    B("dec-an3", "Add & Norm", 3, 3, null, (s) => M(T`\mathrm{LN}(Y''+\cdot)`, "third residual add and rescale: the decoder layer is done.", { states: R(s).dec.output })),
    B("out", "Linear + softmax", 2, 3, "--c-attn", (s) => M(T`\mathrm{softmax}(YW_{\text{vocab}})`, "a real model scores each position against the vocabulary; this toy stops at the decoder states.", { states: R(s).dec.output })),
  ];
  const edges = [
    E("src", "enc-sa", n), E("enc-sa", "enc-an1", n), E("enc-an1", "enc-ffn", n), E("enc-ffn", "enc-an2", n), E("enc-an2", "memory", n), E("memory", "dec-xa", n),
    E("tgt", "dec-msa", m), E("dec-msa", "dec-an1", m), E("dec-an1", "dec-xa", m), E("dec-xa", "dec-an2", m), E("dec-an2", "dec-ffn", m), E("dec-ffn", "dec-an3", m), E("dec-an3", "out", m),
  ];
  const steps = (s) => {
    const { enc, dec } = R(s);
    const [sn, sm] = [`[${s.X.length}, ${s.X[0].length}]`, `[${s.Y.length}, ${s.Y[0].length}]`];
    return [
      { caption: "The source tokens enter as embeddings plus positional encodings, one row per token.", active: ["src"], packets: [pk("src>enc-sa", "X", "--c-emb", sn)], values: { X: s.X } },
      { caption: "Encoder self-attention runs over all source tokens, with no mask.", active: ["enc-sa"], packets: [pk("enc-sa>enc-an1", "MHA", "--c-attn", sn)], values: { "head 1 weights": enc.mh.heads[0].weights } },
      { caption: "Add & Norm adds the input back and normalises each token.", active: ["enc-an1"], packets: [pk("enc-an1>enc-ffn", "X′", null, sn)], values: { "X′": enc.an1 } },
      { caption: "The feed-forward network transforms each token on its own, then Add & Norm closes the layer.", active: ["enc-ffn", "enc-an2"], packets: [pk("enc-an2>memory", "H", "--c-emb", sn)], values: { FFN: enc.ffn.output, H: enc.output } },
      { caption: "After N layers the encoder output becomes the memory that supplies keys and values.", active: ["memory"], packets: [pk("memory>dec-xa", "K, V", "--c-k", sn)], values: { memory: enc.output } },
      { caption: "The shifted target tokens enter the decoder as embeddings plus positional encodings.", active: ["tgt"], packets: [pk("tgt>dec-msa", "Y", "--c-emb", sm)], values: { Y: s.Y } },
      { caption: "Masked self-attention: each target token reads itself and earlier target tokens only.", active: ["dec-msa", "dec-an1"], packets: [pk("dec-an1>dec-xa", "Y′", "--c-q", sm)], values: { "head 1 weights": dec.msa.heads[0].weights } },
      { caption: "Cross-attention takes queries from the decoder and keys and values from the encoder memory.", active: ["dec-xa", "dec-an2"], packets: [pk("dec-an2>dec-ffn", "Y″", null, sm)], values: { "head 1 weights": dec.cross.heads[0].weights } },
      { caption: "The feed-forward network and a last Add & Norm finish the decoder layer.", active: ["dec-ffn", "dec-an3"], packets: [pk("dec-an3>out", "Y‴", null, sm)], values: { states: dec.output } },
      { caption: "A linear layer and softmax turn each position's vector into next-token probabilities (the toy keeps the vectors).", active: ["out"], packets: [pk("dec-an3>out", "p", "--c-attn", `[${s.Y.length}, vocab]`)], values: { states: dec.output } },
    ];
  };
  return { boxes, edges, steps };
}

/** Data-flow figure with the toy X and Y editable; editing re-runs encoderLayer and decoderLayer. */
export const blockFlow = (toy) => (host, api) => {
  const state = { X: toy.X.map((r) => r.slice()), Y: toy.Y.map((r) => r.slice()) };
  const root = h("div");
  let fig = null;
  const edit = (key, label, cls) => matrixEditor(label, state[key], { cls, name: label, onChange: (M) => ((state[key] = M), fig?.controller.update(state)) });
  host.append(h("div", { class: "ctl-row" }, edit("X", "Source X (3 tokens)", "c-emb"), edit("Y", "Target Y (2 tokens)", "c-emb")), root);
  fig = dataflowFigure({ ...blockSpec(toy), state })(root, api);
  return { ...fig, destroy: () => (fig.destroy(), root.remove()) };
};

