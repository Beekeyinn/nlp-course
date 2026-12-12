// Foundation-model toy core (Units 5-6). Pure, no DOM. Imports attention core only. Seeded: same inputs, same numbers.
// Exports below: signature -> meaning. Every model here is a TOY (tiny corpus or fixed untrained weights): mechanics, not meaning.

// MLM vs autoregressive: toy bigram language model, add-k smoothing.

// LM_CORPUS: string[]. 14 tiny sentences, each ends with ".".
// START = "<s>". Left context of a sentence's first word.

// lmTokens(text) -> string[]. Lowercase words ([\p{L}\p{M}\p{N}]+, inner apostrophe ' or ’ kept); . ! ? all become ".".

// trainBigram(sentences = LM_CORPUS) -> { vocab, uni, bi, V }. vocab[0] = START; V = real words.
// uni[a] = times vocab[a] was a left context. bi[a][b] = count of bigram a -> b.

// bigramProb(model, left, word, k = 0.1) -> (c(left,word) + k) / (c(left) + k V). Unknown word counts 0. k = 1 is Laplace.

// predictAR(model, left, k) -> [{word, p}] best first, ties by vocab order. p = P(word | left); sums to 1.

// predictMLM(model, left, right, k) -> same shape. p ~ P(w | left) P(right | w), renormalised.
// right = null (mask is last) equals predictAR up to floating-point rounding.

// maskDemo(model, tokens, t, k) -> { tokens, t, truth, left, right, ar, mlm, pAR, pMLM, lossAR, lossMLM }.
// loss = -ln p(truth) in nats. p and loss are NaN when truth is not in the toy vocabulary.

// contextRow(n, t, kind) -> boolean[n]. Positions read when token t is the target.
// "mlm": every j != t. "ar": j < t (causalMask row, minus t).

// Prompting as conditioning: toy next-token distribution over 4 answer types.

// PROMPT_CLASSES: ["Positive","Neutral","Negative","(rambling text)"]. DEMO_REVIEWS: string[4], fixed demo texts.

// cueCounts(text) -> { tokens, pos, neg, neu, found: {pos, neg, neu} }. Lexicon hits; found = matched words.

// promptLogits(query, { demos = [], cot = false }) -> { classes, prior, cue, format, demo, logits, probs, counts, fmt }.
// demos = class indices 0..2. logit = prior + cue + format + demo. cue = 1.6 per lexicon hit (x1.5 with cot).

// fmt = s/(s+1) for s demos: format +0.5 fmt on labels, -2.5 fmt on rambling.
// demo = label share among demos (majority bias). cot: -0.5 on rambling.

// buildPrompt(query, { demos, cot }) -> string. The text a user would send.

// LoRA and parameter counts.

// loraParams(d, k, r) -> d r + r k.
// loraSummary({ d, k, r, targets = 2, layers = 1 }) -> { perMatrix, frozen, fraction, perLayer, total, adapted }.

// loraDelta(B, A, alpha, r) -> (alpha / r) B A. B is d x r, A is r x k.
// matrixRank(M, tol = 1e-9) -> integer, Gaussian elimination.

// LORA_DEMO: { W0, B, A } seeded 4 x 4 matrices. Use the first r columns of B and the first r rows of A.

// modelParams({ kind, layers, dModel, dff, vocab, ffn = "relu", untied = false, decLayers = layers }) -> { attn, ff, emb, head, perLayer, body, total }.
// kind "encoder" | "decoder" | "encdec". attn = 4 d^2. ff = 2 d dff (relu) or 3 d dff (swiglu).
// encdec decoder adds cross-attention 4 d^2. Ignores biases, norms, position tables: approximate.

// MODEL_PRESETS: bert, gpt2, t5, llama7b configs for modelParams.

// LLaMA pieces.

// rms(x, eps = 1e-6) -> sqrt(mean(x^2) + eps). rmsNorm(x, eps) -> x / rms(x), gain 1, no mean subtraction.

// silu(z) -> z sigmoid(z). swiGLU(x, Wg, Wu, Wd) -> { g, u, gate, hidden, output } = (silu(x Wg) * (x Wu)) Wd, x a row vector.

// rope(x, pos, base = 10000) -> pairs (x0,x1),(x2,x3).. rotated by pos / base^(2i/d). Radians. Even length.
// ropeScore(q, k, m, n) -> dot(rope(q, m), rope(k, n)). Depends only on m - n.

// BERT vs GPT vs T5 vs LLaMA toy: one head, Q = K = V = X, untrained, d = 4.

// FAM_D = 4. FAM_WORDS: 7 words. FAM_VEC: word -> 4 numbers. MASK_VEC, BOS_VEC. FAM_W: seeded SwiGLU weights { Wg, Wu, Wd }.

// famForward(kind, tokens) -> { kind, n, X, Xp, att, headRow, hidden, logits, probs, best, ... }.
// "bert": last token becomes [MASK]; full attention; head reads the [MASK] row.

// "gpt": causalMask(n); head reads the last row (next token).

// "t5": encoder memory; decoder reads <s>, cross-attends to memory; head reads that row. Extra: enc, Y, msa, cross.
// "llama": no PE. RMSNorm, RoPE on Q and K, causal attention, residual, RMSNorm, SwiGLU, residual. Extra: norm1, Qr, res1, norm2, ff, res2.

// logits[w] = hidden . FAM_VEC[w] (tied embeddings). probs = softmax(logits).

import { WORD } from "./text.js";
import { maxOf } from "./num.js";
import { add, attention, causalMask, dot, gaussian, makeRng, matmul, positionalEncodingMatrix, softmax } from "./attention.js";

const sum = (v) => v.reduce((a, b) => a + b, 0);

// ---- bigram LM ----

export const LM_CORPUS = [
  "the cat sat on the mat .",
  "the dog sat on the rug .",
  "the cat chased the mouse .",
  "the dog chased the cat .",
  "the mouse ate the cheese .",
  "the cat ate the fish .",
  "the dog ate the bone .",
  "a cat sat on a mat .",
  "the bank approved the loan .",
  "the bank raised the interest rate .",
  "the river bank was muddy .",
  "the farmer sat on the bank .",
  "the loan has a low rate .",
  "the cat likes the fish .",
];

export const START = "<s>";
const TOKEN = new RegExp(`${WORD.source}|[.!?]`, "gu");

export const lmTokens = (text) => (String(text).toLowerCase().match(TOKEN) ?? []).map((t) => (/^[.!?]$/.test(t) ? "." : t));

export function trainBigram(sentences = LM_CORPUS) {
  const lists = sentences.map(lmTokens);
  const words = [...new Set(lists.flat())];
  const vocab = [START, ...words];
  const uni = vocab.map(() => 0);
  const bi = vocab.map(() => vocab.map(() => 0));
  for (const l of lists) {
    const seq = [START, ...l];
    for (let i = 0; i + 1 < seq.length; i++) {
      const a = vocab.indexOf(seq[i]);
      const b = vocab.indexOf(seq[i + 1]);
      uni[a] += 1;
      bi[a][b] += 1;
    }
  }
  return { vocab, uni, bi, V: words.length };
}

export function bigramProb(model, left, word, k = 0.1) {
  const a = model.vocab.indexOf(left);
  const b = model.vocab.indexOf(word);
  const c = a < 0 ? 0 : model.uni[a];
  const cw = a < 0 || b < 0 ? 0 : model.bi[a][b];
  return (cw + k) / (c + k * model.V);
}

const ranked = (words, p) =>
  words
    .map((word, i) => ({ word, p: p[i], i }))
    .sort((a, b) => b.p - a.p || a.i - b.i)
    .map(({ word, p: q }) => ({ word, p: q }));

export function predictAR(model, left, k = 0.1) {
  const words = model.vocab.slice(1);
  return ranked(words, words.map((w) => bigramProb(model, left, w, k)));
}

export function predictMLM(model, left, right, k = 0.1) {
  const words = model.vocab.slice(1);
  const s = words.map((w) => bigramProb(model, left, w, k) * (right == null ? 1 : bigramProb(model, w, right, k)));
  const z = sum(s);
  return ranked(words, s.map((x) => x / z));
}

export function maskDemo(model, tokens, t, k = 0.1) {
  const truth = tokens[t];
  const left = t > 0 ? tokens[t - 1] : START;
  const right = t + 1 < tokens.length ? tokens[t + 1] : null;
  const ar = predictAR(model, left, k);
  const mlm = predictMLM(model, left, right, k);
  const find = (d) => d.find((x) => x.word === truth)?.p ?? NaN;
  const pAR = find(ar);
  const pMLM = find(mlm);
  return { tokens, t, truth, left, right, ar, mlm, pAR, pMLM, lossAR: -Math.log(pAR), lossMLM: -Math.log(pMLM) };
}

export function contextRow(n, t, kind) {
  if (kind === "mlm") return Array.from({ length: n }, (_, j) => j !== t);
  return causalMask(n)[t].map((v, j) => v === 0 && j < t);
}

// ---- prompting toy ----

export const PROMPT_CLASSES = ["Positive", "Neutral", "Negative", "(rambling text)"];
export const DEMO_REVIEWS = ["The setup was effortless.", "It works, but nothing stands out.", "I love the fast screen.", "The case arrived broken."];

const LEX = {
  pos: new Set(["effortless", "great", "love", "excellent", "fast", "good", "easy", "perfect", "happy"]),
  neg: new Set(["died", "broken", "slow", "bad", "terrible", "poor", "crashed", "refund", "disappointed", "worst"]),
  neu: new Set(["okay", "average", "fine", "works", "nothing"]),
};
const CUE_W = 1.6;

export function cueCounts(text) {
  const tokens = lmTokens(text);
  const found = { pos: [], neg: [], neu: [] };
  for (const t of tokens) for (const k of Object.keys(found)) if (LEX[k].has(t)) found[k].push(t);
  return { tokens, pos: found.pos.length, neg: found.neg.length, neu: found.neu.length, found };
}

export function promptLogits(query, { demos = [], cot = false } = {}) {
  const counts = cueCounts(query);
  const s = demos.length;
  const fmt = s / (s + 1);
  const w = CUE_W * (cot ? 1.5 : 1);
  const prior = [0.2, 0.3, 0.2, 1.5];
  const cue = [w * counts.pos, w * (counts.neu + (counts.pos + counts.neg === 0 ? 0.4 : 0)), w * counts.neg, 0];
  const format = [0.5 * fmt, 0.5 * fmt, 0.5 * fmt, -2.5 * fmt - (cot ? 0.5 : 0)];
  const demo = [0, 1, 2].map((c) => (s ? demos.filter((d) => d === c).length / s : 0)).concat(0);
  const logits = prior.map((p, i) => p + cue[i] + format[i] + demo[i]);
  return { classes: PROMPT_CLASSES, prior, cue, format, demo, logits, probs: softmax(logits), counts, fmt };
}

export function buildPrompt(query, { demos = [], cot = false } = {}) {
  const lines = ["Classify the sentiment as Positive, Neutral or Negative."];
  demos.forEach((label, i) => lines.push(`Review: ${DEMO_REVIEWS[i]}`, `Label: ${PROMPT_CLASSES[label]}`));
  lines.push(`Review: ${query}`);
  lines.push(cot ? "Think step by step, then give the label." : "Label:");
  return lines.join("\n");
}

// ---- LoRA and parameter counts ----

export const loraParams = (d, k, r) => d * r + r * k;

export function loraSummary({ d, k, r, targets = 2, layers = 1 }) {
  const perMatrix = loraParams(d, k, r);
  const frozen = d * k;
  return { perMatrix, frozen, fraction: perMatrix / frozen, perLayer: perMatrix * targets, total: perMatrix * targets * layers, adapted: frozen * targets * layers };
}

export const loraDelta = (B, A, alpha, r) => matmul(B, A).map((row) => row.map((x) => (x * alpha) / r));

export function matrixRank(M, tol = 1e-9) {
  const A = M.map((r) => r.slice());
  let rank = 0;
  for (let c = 0; c < (A[0]?.length ?? 0) && rank < A.length; c++) {
    let p = rank;
    for (let i = rank + 1; i < A.length; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
    if (Math.abs(A[p][c]) < tol) continue;
    [A[rank], A[p]] = [A[p], A[rank]];
    for (let i = rank + 1; i < A.length; i++) {
      const f = A[i][c] / A[rank][c];
      for (let j = c; j < A[0].length; j++) A[i][j] -= f * A[rank][j];
    }
    rank += 1;
  }
  return rank;
}

export function modelParams({ kind, layers, dModel, dff, vocab, ffn = "relu", untied = false, decLayers = layers }) {
  const attn = 4 * dModel * dModel;
  const ff = (ffn === "swiglu" ? 3 : 2) * dModel * dff;
  const emb = vocab * dModel;
  const head = untied ? emb : 0;
  const body = kind === "encdec" ? layers * (attn + ff) + decLayers * (2 * attn + ff) : layers * (attn + ff);
  return { attn, ff, emb, head, perLayer: attn + ff, body, total: body + emb + head };
}

export const MODEL_PRESETS = {
  bert: { label: "BERT-base", kind: "encoder", layers: 12, dModel: 768, dff: 3072, vocab: 30522, ffn: "relu" },
  gpt2: { label: "GPT-2 small", kind: "decoder", layers: 12, dModel: 768, dff: 3072, vocab: 50257, ffn: "relu" },
  t5: { label: "T5-base", kind: "encdec", layers: 12, decLayers: 12, dModel: 768, dff: 3072, vocab: 32128, ffn: "relu" },
  llama7b: { label: "LLaMA-7B", kind: "decoder", layers: 32, dModel: 4096, dff: 11008, vocab: 32000, ffn: "swiglu", untied: true },
};

// ---- LLaMA pieces ----

export const rms = (x, eps = 1e-6) => Math.sqrt(sum(x.map((v) => v * v)) / x.length + eps);
export const rmsNorm = (x, eps = 1e-6) => {
  const r = rms(x, eps);
  return x.map((v) => v / r);
};
export const silu = (z) => z / (1 + Math.exp(-z));

export function swiGLU(x, Wg, Wu, Wd) {
  const g = matmul([x], Wg)[0];
  const u = matmul([x], Wu)[0];
  const gate = g.map(silu);
  const hidden = gate.map((v, i) => v * u[i]);
  return { g, u, gate, hidden, output: matmul([hidden], Wd)[0] };
}

export function rope(x, pos, base = 10000) {
  const d = x.length;
  const out = [];
  for (let i = 0; i < d / 2; i++) {
    const a = pos / base ** ((2 * i) / d);
    const c = Math.cos(a);
    const s = Math.sin(a);
    out.push(x[2 * i] * c - x[2 * i + 1] * s, x[2 * i] * s + x[2 * i + 1] * c);
  }
  return out;
}
export const ropeScore = (q, k, m, n) => dot(rope(q, m), rope(k, n));

// ---- family toy ----

export const FAM_D = 4;
export const FAM_WORDS = ["the", "cat", "dog", "sat", "slept", "on", "mat"];
// dims: [noun, verb, animal, place]. Hand-set so the numbers are readable; nothing is trained.
export const FAM_VEC = {
  the: [0.5, 0, 0, 0],
  cat: [1.5, 0, 2, 0],
  dog: [1.5, 0, 1.8, 0.2],
  sat: [0, 1.5, 0.2, 0],
  slept: [0, 1.4, 0.4, 0],
  on: [0.2, 0.3, 0, 0.6],
  mat: [1.2, 0, 0, 1.5],
};
export const MASK_VEC = [0.4, 0.4, 0.4, 0.4];
export const BOS_VEC = [0.2, 0.2, 0.2, 0.2];

const seeded = (r, c, seed, std) => {
  const rng = makeRng(seed);
  return Array.from({ length: r }, () => Array.from({ length: c }, () => std * gaussian(rng)));
};
export const FAM_W = { Wg: seeded(FAM_D, 6, 31, 0.6), Wu: seeded(FAM_D, 6, 32, 0.6), Wd: seeded(6, FAM_D, 33, 0.6) };
export const LORA_DEMO = { W0: seeded(4, 4, 41, 0.5), B: seeded(4, 4, 42, 0.5), A: seeded(4, 4, 43, 0.5) };

const vecOf = (w) => (Object.hasOwn(FAM_VEC, w) ? FAM_VEC[w] : [0, 0, 0, 0]);

function readout(hidden) {
  const logits = FAM_WORDS.map((w) => dot(hidden, FAM_VEC[w]));
  const probs = softmax(logits);
  return { hidden, logits, probs, best: FAM_WORDS[probs.indexOf(maxOf(probs))] };
}

export function famForward(kind, tokens) {
  const n = tokens.length;
  const emb = tokens.map(vecOf);
  if (kind === "llama") {
    const norm1 = emb.map((r) => rmsNorm(r));
    const Qr = norm1.map((r, i) => rope(r, i));
    const att = attention(Qr, Qr, norm1, { mask: causalMask(n) });
    const res1 = add(emb, att.output);
    const norm2 = res1.map((r) => rmsNorm(r));
    const ff = norm2.map((r) => swiGLU(r, FAM_W.Wg, FAM_W.Wu, FAM_W.Wd));
    const res2 = add(res1, ff.map((f) => f.output));
    return { kind, n, X: emb, norm1, Qr, att, res1, norm2, ff, res2, headRow: n - 1, ...readout(res2[n - 1]) };
  }
  const pe = positionalEncodingMatrix(n, FAM_D);
  if (kind === "bert") {
    const maskAt = n - 1;
    const X = emb.map((v, i) => (i === maskAt ? MASK_VEC : v));
    const Xp = add(X, pe);
    const att = attention(Xp, Xp, Xp);
    return { kind, n, X, Xp, mask: null, att, headRow: maskAt, ...readout(att.output[maskAt]) };
  }
  const Xp = add(emb, pe);
  if (kind === "gpt") {
    const mask = causalMask(n);
    const att = attention(Xp, Xp, Xp, { mask });
    return { kind, n, X: emb, Xp, mask, att, headRow: n - 1, ...readout(att.output[n - 1]) };
  }
  const enc = attention(Xp, Xp, Xp);
  const Y = add([BOS_VEC], positionalEncodingMatrix(1, FAM_D));
  const msa = attention(Y, Y, Y, { mask: causalMask(1) });
  const cross = attention(msa.output, enc.output, enc.output);
  return { kind, n, X: emb, Xp, enc, Y, msa, cross, headRow: 0, ...readout(cross.output[0]) };
}
