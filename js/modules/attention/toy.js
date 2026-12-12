// Toy sentence: vocab, fixed weights, shared store, derived tensors. All math is js/core; this file holds parameters only.
import { add, decoderLayer, dot, encoderLayer, gaussian, makeRng, positionalEncodingMatrix, softmax } from "../../core/attention.js";
import { h, store } from "../../ui/dom.js";
import { maxOf } from "../../core/num.js";

export const D_MODEL = 4;
export const D_FF = 16; // 4 x d_model, as in the slides

// Dims = [noun, verb, animal, tech]. Aligned across languages so cross-attention has something to find.
export const SRC_VOCAB = {
  I: [1.5, 0, 0.5, 0.5],
  love: [0, 2, 0, 0.5],
  NLP: [1.5, 0, 0, 2],
  the: [0.5, 0, 0, 0],
  cat: [1.5, 0, 2, 0],
  dog: [1.5, 0, 1.8, 0.2],
  sleeps: [0, 1.5, 1, 0],
  barks: [0, 1.5, 1.8, 0],
};
export const TGT_VOCAB = {
  le: [0.5, 0, 0, 0],
  chat: [1.5, 0, 2, 0],
  dort: [0, 1.5, 1, 0],
  chien: [1.5, 0, 1.8, 0.2],
  aboie: [0, 1.5, 1.8, 0],
  "<eos>": [0, 0, 0, 0.5],
};
const BOS = [0.2, 0.2, 0.2, 0.2];
export const TGT_WORDS = Object.keys(TGT_VOCAB);

const seeded = (r, c, seed, std) => {
  const rng = makeRng(seed);
  return Array.from({ length: r }, () => Array.from({ length: c }, () => std * gaussian(rng)));
};
const zeros = (n) => Array(n).fill(0);
const eye = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
const mixed = (seed) => add(eye(D_MODEL), seeded(D_MODEL, D_MODEL, seed, 0.3)); // W_O = I + small noise

/** h heads, head i reads features [i*d_k, (i+1)*d_k). Real models learn these; slices make the split visible. */
export function headSlices(nHeads) {
  const dk = D_MODEL / nHeads;
  return Array.from({ length: nHeads }, (_, i) => {
    const W = Array.from({ length: D_MODEL }, (_, r) => Array.from({ length: dk }, (_, c) => (r === i * dk + c ? 1 : 0)));
    return { Wq: W, Wk: W, Wv: W };
  });
}
export const WO = mixed(11);

const HEADS2 = headSlices(2);
const ENC = { heads: HEADS2, Wo: WO, W1: seeded(D_MODEL, D_FF, 12, 0.5), b1: zeros(D_FF), W2: seeded(D_FF, D_MODEL, 13, 0.5), b2: zeros(D_MODEL) };
const DEC = {
  self: { heads: HEADS2, Wo: mixed(21) },
  cross: { heads: HEADS2, Wo: mixed(22) },
  W1: seeded(D_MODEL, D_FF, 23, 0.5),
  b1: zeros(D_FF),
  W2: seeded(D_FF, D_MODEL, 24, 0.5),
  b2: zeros(D_MODEL),
};

export const createToy = () => store({ src: ["the", "cat", "sleeps"], tgt: ["le", "chat"] });

let memo = { key: "", val: null };

/** Everything the flows need for the current sentence (memoised). Toy weights are untrained: shapes and flow matter, not the prediction. */
export function derive({ src, tgt }) {
  const key = `${src}|${tgt}`;
  if (memo.key === key) return memo.val;
  const X = src.map((w) => SRC_VOCAB[w]);
  const PE = positionalEncodingMatrix(X.length, D_MODEL);
  const Xp = add(X, PE);
  const enc = encoderLayer(Xp, ENC);
  const yTok = ["<s>", ...tgt];
  const Y = yTok.map((w) => (w === "<s>" ? BOS : TGT_VOCAB[w]));
  const Yp = add(Y, positionalEncodingMatrix(Y.length, D_MODEL));
  const dec = decoderLayer(Yp, enc.output, DEC);
  const last = dec.output[dec.output.length - 1];
  const logits = TGT_WORDS.map((w) => dot(last, TGT_VOCAB[w]));
  const probs = softmax(logits);
  const val = { src, tgt, yTok, X, PE, Xp, enc, Y, Yp, dec, logits, probs, best: TGT_WORDS[probs.indexOf(maxOf(probs))] };
  memo = { key, val };
  return val;
}

/** Selects bound to toy.get()[which]. which: "src" (3 tokens) or "tgt" (2 tokens). */
export function toyEditor(parent, toy, which) {
  const src = which === "src";
  const words = src ? Object.keys(SRC_VOCAB) : TGT_WORDS.filter((w) => w !== "<eos>");
  const name = src ? "Source sentence" : "Target so far";
  const selects = toy.get()[which].map((cur, i) => {
    const sel = h(
      "select",
      { "data-live": true, "aria-label": `${name}, token ${i + 1}`, onchange: () => toy.set({ [which]: toy.get()[which].map((w, k) => (k === i ? sel.value : w)) }) },
      ...words.map((w) => h("option", { value: w, selected: w === cur }, w)),
    );
    return sel;
  });
  toy.on((s) => selects.forEach((sel, i) => (sel.value = s[which][i])));
  parent.append(h("div", { class: "toy", role: "group", "aria-label": name }, h("span", { class: "fld-l" }, name), ...selects));
}
