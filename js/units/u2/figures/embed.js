// Figures of 2.4 (dense vectors, Word2Vec, negative sampling, GloVe, FastText). The skip-gram window slides and emits pairs. Numbers from js/core.
import {
  buildVocab, charNgrams, cooccurrence, cosine, createSgns, euclidean, gloveWeight, ngramOverlap, oneHot, oneHotMatrix, sgnsCost, sgnsGrad, sgnsTrain,
  sgnsUpdate, sigmoid, skipgramPairs, tableEntries, tokenize, unigramProbs, windowSize,
} from "../../../core/embeddings.js";
import { T, h, s } from "../../../ui/dom.js";
import { fmt, fmtVec } from "../../../ui/format.js";
import { rowsFigure, steppedFigure } from "../../u1/figures/rows.js";
import { subject as denseText } from "../text/u2-4-1.js";
import { subject as w2vText } from "../text/u2-4-2.js";
import { subject as nsText } from "../text/u2-4-3.js";
import { subject as gloveText } from "../text/u2-4-4.js";
import { subject as ftText } from "../text/u2-4-5.js";
import { angleRow as angleRowOf } from "./angle.js";
import { angleState, bar } from "./cosine.js";
import { logBar } from "./lang.js";
import { slideRow } from "./slide.js";

const int = (x) => fmt(x, 0);
const f4 = (x) => fmt(x, 4);
const vec = (v) => fmtVec(v, 4);
const commas = (n) => n.toLocaleString("en-US");
const chips = (ws, pre, cls = () => "") => ws.map((t, i) => ({ id: `${pre}${i}`, t, cls: cls(t, i) }));
const polar = (v) => ({ angle: (Math.atan2(v[1], v[0]) * 180) / Math.PI, len: Math.hypot(v[0], v[1]) });
// illustrative dense vectors for king and queen plus an invented contrast word
const ILLUSTRATIVE = { king: [0.21, -0.34, 0.89], queen: [0.19, -0.31, 0.86], banana: [-0.62, 0.47, -0.12] };
const signHue = (x) => (x < 0 ? "neg" : "pos");

// ---- 2.4.1 ----
export function denseFacts() {
  const D = denseText.data;
  const toks = tokenize(D.onehotText)[0];
  const vocab = buildVocab([toks]);
  const V = vocab.words.length;
  const { man, woman } = D.features;
  return {
    tokens: toks.length,
    V,
    first: vocab.words.slice(0, 2),
    onehotCos: cosine(oneHot(0, V), oneHot(1, V)),
    onehotDist: euclidean(oneHot(0, V), oneHot(1, V)),
    manWoman: { cos: cosine(man, woman), dist: euclidean(man, woman), oneHotCos: cosine(oneHot(0, 2), oneHot(1, 2)) },
    kq: cosine(ILLUSTRATIVE.king, ILLUSTRATIVE.queen),
    kb: cosine(ILLUSTRATIVE.king, ILLUSTRATIVE.banana),
    entries: tableEntries(D.table.M, D.table.N),
  };
}
export function denseStates() {
  const f = denseFacts();
  const D = denseText.data;
  const words = ["cat", "dog", "airplane", "banana"];
  const oh = oneHotMatrix(words.length);
  const { man, woman } = D.features;
  const cell = (x, i) => ({ id: `${i}`, t: fmt(x, 2), hue: signHue(x) });
  const spec = {
    alt: "Man and woman on the Gender and Age plane",
    arrows: [{ id: "a", label: "man", ...polar(man), hue: "a" }, { id: "b", label: "woman", ...polar(woman), hue: "b" }],
    read: [{ k: "distance", v: f.manWoman.dist, d: 4 }, { k: "cosine", v: f.manWoman.cos, d: 4 }, { k: "one-hot cosine", v: f.manWoman.oneHotCos, d: 4 }],
  };
  return [
    { legend: [{ t: "1", cls: "is-win" }, { t: "0", cls: "is-off" }], rows: words.map((w, i) => ({ label: `${w}: one-hot`, chips: oh[i].map((x, k) => ({ id: `${w}${k}`, t: int(x), cls: x ? "is-win" : "is-off" })) })), note: "Each word lights one position of its vector." },
    {
      rows: [
        { label: `Distance between the one-hot vectors (text of ${int(f.tokens)} tokens, ${int(f.V)} words)`, bars: [bar("d1", `${f.first[0]} and ${f.first[1]}`, f.onehotDist, 2), bar("d2", `${f.first[0]} and any other word`, f.onehotDist, 2)] },
        { label: "Cosine", bars: [bar("c1", `${f.first[0]} and ${f.first[1]}`, f.onehotCos, 1)] },
      ],
      note: "Both pairs show the same distance; the cosine is 0.",
    },
    {
      legend: [{ t: "below zero", hue: "neg" }, { t: "above zero", hue: "pos" }],
      rows: [
        ...Object.entries(ILLUSTRATIVE).map(([w, v]) => ({ label: w, chips: v.map(cell) })),
        { label: "Cosine (illustrative values)", bars: [bar("kq", "king and queen", f.kq, 1), bar("kb", "king and banana", Math.max(f.kb, 0), 1)] },
      ],
      note: `king and queen are close (${f4(f.kq)}); banana is not (${f4(f.kb)}, drawn from 0).`,
    },
    angleState(spec, { legend: [{ t: "man [1, 7]", hue: "a" }, { t: "woman [9, 7]", hue: "b" }] }),
    {
      rows: [{ label: "Numbers stored for one word (bar length: number of digits)", bars: [logBar("oh", "one-hot vector, M entries", D.table.M, f.entries), logBar("de", "dense vector, N entries", D.table.N, f.entries), logBar("tb", "table of all words, M × N", f.entries, f.entries)] }],
      note: `Each word needs ${int(D.table.N)} numbers, not ${commas(D.table.M)}.`,
    },
    {
      legend: [{ t: "frequency-based", hue: "a" }, { t: "prediction-based", hue: "b" }, { t: "contextual", hue: "c" }],
      rows: [
        { label: "Frequency-based: from counts", chips: ["bag of words", "TF-IDF", "co-occurrence"].map((t, i) => ({ id: `f${i}`, t, hue: "a" })) },
        { label: "Prediction-based: learned by predicting words", chips: ["Word2Vec", "GloVe", "FastText"].map((t, i) => ({ id: `p${i}`, t, hue: "b", cls: "is-win" })) },
        { label: "Contextual: a new vector in each sentence", chips: ["ELMo", "BERT", "GPT"].map((t, i) => ({ id: `c${i}`, t, hue: "c" })) },
      ],
      note: "The next pages follow the middle row.",
    },
  ];
}
export const denseFigure = rowsFigure(() => denseStates());

// ---- 2.4.2 Word2Vec ----
const sentenceIds = (text) => {
  const toks = tokenize(text)[0];
  const v = buildVocab([toks]);
  return { toks, ids: toks.map((w) => v.index.get(w)), words: v.words };
};
// skip-gram pairs grouped by target position, chunked from the core's own pair list
function pairsByTarget(text, C) {
  const { toks, ids, words } = sentenceIds(text);
  const all = skipgramPairs([ids], C);
  let at = 0;
  return toks.map((w, i) => {
    const n = Math.min(i, C) + Math.min(toks.length - 1 - i, C);
    const mine = all.slice(at, at + n).map(([c, x]) => [words[c], words[x]]);
    at += n;
    return { i, w, pairs: mine };
  });
}
export function w2vFacts() {
  const D = w2vText.data;
  const [cat, fox] = [D.targets.sat, D.targets.fox];
  const byT = pairsByTarget(cat, 2);
  const { ids } = sentenceIds(cat);
  const foxT = pairsByTarget(fox, 2).find((t) => t.w === "fox");
  const { M, N, C } = D.tables;
  return {
    sat: byT.find((t) => t.w === "sat").pairs.map((p) => p[1]),
    p1: skipgramPairs([ids], 1).length,
    p2: skipgramPairs([ids], 2).length,
    cbow: ids.length,
    fox: foxT.pairs.map((p) => p[1]),
    win: windowSize(C),
    one: tableEntries(M, N),
    both: 2 * tableEntries(M, N),
    byT,
    C,
  };
}
export function w2vStates() {
  const D = w2vText.data;
  const f = w2vFacts();
  const toks = tokenize(D.targets.sat)[0];
  const foxToks = tokenize(D.targets.fox)[0];
  const trained = createSgns(D.sentences.join("\n"), { dim: 3, window: 2, k: 3, lr: 0.2, seed: 1 });
  sgnsTrain(trained, 25);
  const fi = trained.words.indexOf("fox");
  const frames = f.byT.map((t) => ({ win: [Math.max(0, t.i - f.C), Math.min(toks.length, t.i + f.C + 1)], mid: t.i, emit: t.pairs.map(([c, x]) => ({ t: `(${c}, ${x})`, hue: "ctx" })) }));
  const run = (n) => frames.slice(0, n + 1).reduce((a, fr) => a + fr.emit.length, 0);
  const ctxWords = ["quick", "brown", "jumps", "over"];
  return [
    {
      legend: [{ t: "target", cls: "is-new" }, { t: "neighbour", cls: "is-win" }],
      rows: [
        { label: "Words around fox", chips: chips(foxToks, "w", (t) => (t === "fox" ? "is-new" : ctxWords.includes(t) ? "is-win" : "")) },
        { label: "The vector Word2Vec learns for fox (3 numbers, toy training)", chips: trained.E[fi].map((x, i) => ({ id: `e${i}`, t: fmt(x, 2), hue: x < 0 ? "neg" : "pos" })) },
      ],
      note: "The vector for fox is read off the trained model.",
    },
    {
      legend: [{ t: "input", cls: "is-new" }, { t: "predicted", cls: "is-merged" }],
      rows: [
        { label: "CBOW: the context words go in, the target comes out", chips: [...ctxWords.map((t, i) => ({ id: `cb${i}`, t, cls: "is-new" })), { id: "cbt", t: "→ fox", cls: "is-merged" }] },
        { label: "Skip-gram: the target goes in, each context word comes out", chips: [{ id: "sg", t: "fox", cls: "is-new" }, ...ctxWords.map((t, i) => ({ id: `sc${i}`, t: `→ ${t}`, cls: "is-merged" }))] },
      ],
    },
    {
      legend: [{ t: "pair (centre, context)", hue: "ctx" }],
      rows: [{ el: slideRow({ tokens: toks, frames, count: { label: "skip-gram pairs so far:", of: run } }) }],
      note: `Window C = ${int(f.C)} gives ${int(f.win)} words. For sat the context is ${f.sat.join(", ")}.`,
    },
    {
      rows: [
        { label: `Examples from "${D.targets.sat}"`, bars: [bar("sg1", "skip-gram, window 1", f.p1, f.p2, 0), bar("sg2", "skip-gram, window 2", f.p2, f.p2, 0), bar("cb", "CBOW: one per target", f.cbow, f.p2, 0)] },
      ],
      note: "Number of training examples per method for the same text.",
    },
    {
      rows: [{ table: { caption: "CBOW against skip-gram", head: ["", "CBOW", "Skip-gram"], rows: [["Input", "context words, averaged", "the target word"], ["Output", "the target word", "each context word"], ["Examples", `${int(f.cbow)} for the sentence`, `${int(f.p2)} for the sentence`], ["Speed", "faster", "slower"], ["Best for", "frequent words", "rare words, large corpora"]] } }],
    },
  ];
}
export const w2vFigure = rowsFigure(() => w2vStates());

/** Step part: the window moves to each target in turn; its pairs join the list. */
export function w2vSteps() {
  const D = w2vText.data;
  const f = w2vFacts();
  const toks = tokenize(D.targets.sat)[0];
  let seen = 0;
  const steps = f.byT.map((t) => {
    seen += t.pairs.length;
    const upto = seen;
    return {
      label: `Target "${t.w}"`,
      caption: `Window ${int(f.C)}: ${int(t.pairs.length)} context word${t.pairs.length === 1 ? "" : "s"} for ${t.w}.`,
      latex: T`\text{pairs for a target}=\#\text{context words in the window}=${int(t.pairs.length)}`,
      values: { target: t.w, "context words": t.pairs.map((p) => p[1]).join(", "), "pairs so far": int(upto) },
      highlight: "pairs so far",
      rows: [
        { chips: toks.map((w, i) => ({ id: `t${i}`, t: w, cls: i === t.i ? "is-new" : Math.abs(i - t.i) <= f.C ? "is-win" : "is-off" })) },
        { label: "Pairs from this target", chips: t.pairs.map(([c, x], k) => ({ id: `p${k}`, t: `(${c}, ${x})`, hue: "ctx" })) },
      ],
    };
  });
  steps.push({ label: "Totals", caption: "Skip-gram makes one example per pair, CBOW one per target.", values: { "window 1": int(f.p1), "window 2": int(f.p2), "CBOW examples": int(f.cbow) }, rows: [{ bars: [bar("a", "window 1", f.p1, f.p2, 0), bar("b", "window 2", f.p2, f.p2, 0), bar("c", "CBOW", f.cbow, f.p2, 0)] }] });
  return steps;
}
export const w2vStepper = steppedFigure(() => w2vSteps());

export const W2V_FLOW_LABELS = ["Pick a word", "Row of E", "Row of U", "Dot product", "Probability"];
/** Data flow of 2.4.2 on a typed sentence: tiny trained E and U, the second word as centre, the third as the candidate context. */
export function w2vFlowDef([text]) {
  const m = createSgns(text.trim() ? text : "the cat sat on the mat", { dim: 2, window: 2, k: 2, lr: 0.2, seed: 1 });
  sgnsTrain(m, 15);
  const [c, o] = [Math.min(1, m.words.length - 1), Math.min(2, m.words.length - 1)];
  const e = m.E[c];
  const u = m.U[o];
  const score = e[0] * u[0] + e[1] * u[1];
  const p = sigmoid(score);
  const tab = { M: m.words.length, N: m.dim };
  const bx = (id, label, col, row, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar: null, math });
  const mm = (tex, inWords, values) => ({ tex, inWords, values });
  const boxes = [
    bx("idx", "Word index", 0, 0, () => mm(T`i\in\{1,\dots,M\}`, "the centre word's position in the vocabulary.", { word: m.words[c], index: int(c), "table entries (one table)": `${int(tab.M)} x ${int(tab.N)} = ${int(tableEntries(tab.M, tab.N))}` })),
    bx("e", "Row of E", 1, 0, () => mm(T`e=E[i,:]`, "the index picks one row of the centre table.", { e: vec(e) })),
    bx("u", "Row of U", 1, 1, () => mm(T`u=U[j,:]`, "the candidate context word's row of the context table.", { candidate: m.words[o], u: vec(u) })),
    bx("dot", "Dot product", 2, 0, () => mm(T`s=e\cdot u`, "how well the centre word matches the candidate.", { score: score })),
    bx("prob", "Sigmoid", 3, 0, () => mm(T`p=\sigma(s)=\dfrac{1}{1+e^{-s}}`, "the chance that the pair is a real neighbour pair.", { probability: p })),
  ];
  const edges = [
    { from: "idx", to: "e", shape: () => `[1, ${int(tab.N)}]` },
    { from: "e", to: "dot", shape: () => `[1, ${int(tab.N)}]` },
    { from: "u", to: "dot", shape: () => `[1, ${int(tab.N)}]` },
    { from: "dot", to: "prob", shape: () => "1 number" },
  ];
  const pk = (edge, label) => ({ edge, label, colorVar: null });
  const steps = [
    { caption: `The centre word "${m.words[c]}" is word number ${int(c)} of ${int(tab.M)}.`, active: ["idx"], packets: [pk("idx>e", "i")], values: { word: m.words[c] } },
    { caption: `The index picks row ${int(c)} of E: ${int(tab.N)} numbers.`, active: ["e"], packets: [pk("e>dot", "e")], values: { e: vec(e) } },
    { caption: `A candidate context word "${m.words[o]}" picks its row of U.`, active: ["u"], packets: [pk("u>dot", "u")], values: { u: vec(u) } },
    { caption: `Dot product of the two rows: score ${f4(score)}.`, active: ["dot"], packets: [pk("dot>prob", "s")], values: { score } },
    { caption: `The sigmoid turns the score into a probability, ${f4(p)}.`, active: ["prob"], packets: [], values: { probability: p } },
  ];
  return { boxes, edges, steps };
}

// ---- 2.4.3 negative sampling ----
export function nsFacts() {
  const D = nsText.data;
  const { e, uPos, uNeg, lr } = D.update;
  const r = sgnsUpdate(e, uPos, [uNeg], lr);
  const after = sgnsGrad(r.e, r.uPos, r.uNegs);
  return {
    r,
    lossAfter: after.loss,
    cost: sgnsCost(D.cost.V, D.cost.d, D.cost.k),
    terms: [-Math.log(r.probs[0]), -Math.log(1 - r.probs[1])],
    raw: unigramProbs(D.samplerCounts, 1),
    pow: unigramProbs(D.samplerCounts),
    lossInit: (D.cost.k + 1) * Math.LN2,
  };
}
const learnModel = () => {
  const text = ["the cat drinks milk", "the dog drinks milk", "the cat sat on the mat", "the dog sat on the mat"].join("\n");
  const m = createSgns(text, { dim: 2, window: 2, k: 3, lr: 0.2, seed: 1 });
  const before = m.E.map((v) => v.slice());
  sgnsTrain(m, 60);
  return { words: m.words, before, after: m.E.map((v) => v.slice()) };
};
// words as dots on a 2-D plane; from the untrained table to the trained one each word moves to its place
const scatterRow = (L) => (ctx, info) => {
  const [W, H, pad] = [340, 240, 28];
  const all = [...L.before, ...L.after];
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const at = (p) => [pad + ((p[0] - x0) / (x1 - x0 || 1)) * (W - 2 * pad), H - pad - ((p[1] - y0) / (y1 - y0 || 1)) * (H - 2 * pad)];
  const svg = s("svg", { class: "u2-angle", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Words as points before and after training" });
  const dots = L.words.map((w, i) => {
    const [x, y] = at(L.after[i]);
    const hue = w === "cat" ? "a" : w === "dog" ? "b" : "";
    const g = s("g", { class: "u2-dot", "data-hue": hue || null, style: `transform:translate(${x}px,${y}px)` }, s("circle", { r: hue ? 6 : 4 }), s("text", { x: 8, y: 4 }, w));
    svg.append(g);
    return { g, from: at(L.before[i]), to: [x, y] };
  });
  const cb = cosine(L.before[L.words.indexOf("cat")], L.before[L.words.indexOf("dog")]);
  const ca = cosine(L.after[L.words.indexOf("cat")], L.after[L.words.indexOf("dog")]);
  const num = h("b", { class: "u2-rv" }, f4(ca));
  const el = h("div", { class: "u2-angle-wrap" }, svg, h("p", { class: "u2-read" }, h("span", { class: "u2-rk" }, "cos(cat, dog) = "), num));
  if (info.animate && ctx.motion.live()) {
    info.later(() => {
      dots.forEach(({ g, from, to }) => ctx.motion.animate(g, [{ transform: `translate(${from[0]}px,${from[1]}px)` }], { dur: 900, ease: "--ease-in-out" }));
      ctx.motion.tween(num, cb, ca, { dur: 900, fmt: f4 });
    });
  }
  return el;
};
export function nsStates() {
  const D = nsText.data;
  const f = nsFacts();
  const r = f.r;
  const before = { alt: "Centre vector, true context vector and negative vector before the update", arrows: [{ id: "e", label: "e", ...polar(D.update.e), hue: "a" }, { id: "p", label: "u+", ...polar(D.update.uPos), hue: "b" }, { id: "n", label: "u−", ...polar(D.update.uNeg), hue: "c" }], read: [{ k: "loss", v: r.loss, d: 4 }] };
  const aft = { ...before, alt: "The same vectors after one update", arrows: before.arrows.map((a) => ({ ...a, ...polar({ e: r.e, p: r.uPos, n: r.uNegs[0] }[a.id]) })), read: [{ k: "loss", v: f.lossAfter, d: 4 }], from: before };
  const learn = learnModel();
  return [
    { rows: [{ label: `One training pair, V = ${commas(D.cost.V)}, d = ${int(D.cost.d)}, k = ${int(D.cost.k)} (bar length: number of digits)`, bars: [logBar("fs", "full softmax, V × d", f.cost.fullSoftmax, f.cost.fullSoftmax), logBar("ng", "negative sampling, (k + 1) × d", f.cost.sgns, f.cost.fullSoftmax)] }] },
    {
      legend: [{ t: "label 1: real context", cls: "is-win" }, { t: "label 0: random word", cls: "is-miss" }],
      rows: [{ label: "Pairs for the target sat", chips: [{ id: "pos", t: "(sat, cat)", sub: "label 1", cls: "is-win" }, ...D.slideNegatives.map((w) => ({ id: w, t: `(sat, ${w})`, sub: "label 0", cls: "is-miss" }))] }],
    },
    {
      rows: [
        { label: "Probability that the pair is real", bars: [bar("p1", "true context (want high)", r.probs[0], 1), bar("p2", "random word (want low)", r.probs[1], 1)] },
        { label: "Loss terms", bars: [bar("t1", "−ln σ(e·u⁺)", f.terms[0], r.loss), bar("t2", "−ln σ(−e·u⁻)", f.terms[1], r.loss), bar("tj", "J, their sum", r.loss, r.loss)] },
      ],
      note: `Scores ${f4(r.scores[0])} and ${f4(r.scores[1])} become probabilities with the sigmoid.`,
    },
    angleState(before, { legend: [{ t: "e centre", hue: "a" }, { t: "u+ true context", hue: "b" }, { t: "u− random word", hue: "c" }], rows: [{ el: angleRowOf(aft) }], note: `Top: before. Bottom: after one update with learning rate ${D.update.lr}. e swings toward u+ and away from u−.` }),
    { rows: [{ label: `Counts ${D.samplerCounts.join(", ")}: share of negative draws`, bars: D.samplerCounts.flatMap((c, i) => [bar(`r${i}`, `count ${int(c)}, raw`, f.raw[i], 1), bar(`q${i}`, `count ${int(c)}, power 3/4`, f.pow[i], 1)]) }] },
    { legend: [{ t: "cat", hue: "a" }, { t: "dog", hue: "b" }], rows: [{ el: scatterRow(learn) }], note: "Toy corpus, two numbers per word. Words that share neighbours (cat, dog) drift together as the positives pull and the negatives push." },
  ];
}
export const nsFigure = rowsFigure(() => nsStates());

export function nsSteps() {
  const D = nsText.data;
  const f = nsFacts();
  const r = f.r;
  const spec = (e, up, un, read) => ({ alt: "Centre, positive and negative vectors", arrows: [{ id: "e", label: "e", ...polar(e), hue: "a" }, { id: "p", label: "u+", ...polar(up), hue: "b" }, { id: "n", label: "u−", ...polar(un), hue: "c" }], read });
  const lg = [{ t: "e centre", hue: "a" }, { t: "u+ true context", hue: "b" }, { t: "u− random word", hue: "c" }];
  const g = r.probs.map((p, t) => p - r.labels[t]);
  const now = (read) => angleState(spec(D.update.e, D.update.uPos, D.update.uNeg, read), { legend: lg });
  return [
    { label: "Set up", caption: "One centre vector, one true context vector (label 1) and one random word (label 0).", latex: T`e=${vec(D.update.e)},\;u^{+}=${vec(D.update.uPos)},\;u^{-}=${vec(D.update.uNeg)}`, values: { e: vec(D.update.e), "u+": vec(D.update.uPos), "u−": vec(D.update.uNeg), "learning rate": D.update.lr }, ...now([]) },
    { label: "Scores", caption: "Dot the centre vector with each context vector.", latex: T`s_t=e\cdot u_t=[${r.scores.map(f4).join(",\\,")}]`, values: { scores: r.scores }, highlight: "scores", ...now([{ k: "score u+", v: r.scores[0], d: 4 }, { k: "score u−", v: r.scores[1], d: 4 }]) },
    { label: "Sigmoid", caption: "The sigmoid turns each score into a probability.", latex: T`p_t=\sigma(s_t)=[${r.probs.map(f4).join(",\\,")}]`, values: { probabilities: r.probs }, highlight: "probabilities", ...now([{ k: "p u+", v: r.probs[0], d: 4 }, { k: "p u−", v: r.probs[1], d: 4 }]) },
    { label: "Loss", caption: "The true word should score near 1, the random word near 0.", latex: T`J=-\ln p_0-\ln(1-p_1)=${f4(f.terms[0])}+${f4(f.terms[1])}=${f4(r.loss)}`, values: { J: r.loss }, highlight: "J", ...now([{ k: "loss", v: r.loss, d: 4 }]) },
    { label: "Errors", caption: "The error is p minus its label.", latex: T`g_t=p_t-y_t=[${g.map(f4).join(",\\,")}]`, values: { "g = p − y": g }, ...now([]) },
    { label: "Gradient for e", caption: "The centre vector moves by a mix of the context vectors, each weighted by its error.", latex: T`\dfrac{\partial J}{\partial e}=\sum_t g_t\,u_t=${vec(r.gE)}`, values: { "∂J/∂e": r.gE }, highlight: "∂J/∂e", ...now([]) },
    { label: "Update", caption: "Move against the gradient: e turns toward u+ and away from u−.", latex: T`e'=e-\eta\,\dfrac{\partial J}{\partial e}=${vec(r.e)}`, values: { "new e": r.e }, highlight: "new e", ...angleState({ ...spec(r.e, r.uPos, r.uNegs[0], [{ k: "loss", v: f.lossAfter, d: 4 }]), from: spec(D.update.e, D.update.uPos, D.update.uNeg, [{ k: "loss", v: r.loss, d: 4 }]) }, { legend: lg }) },
  ];
}
export const nsStepper = steppedFigure(() => nsSteps());

// ---- 2.4.4 GloVe ----
export function gloveFacts() {
  const D = gloveText.data;
  const sents = D.text.map((t) => tokenize(t)[0]);
  const { words, X } = cooccurrence(sents, D.window);
  const at = (a, b) => X[words.indexOf(a)][words.indexOf(b)];
  const one = (sent) => {
    const r = cooccurrence([sent], D.window);
    return r.X[r.words.indexOf("is")]?.[r.words.indexOf("it")] ?? 0;
  };
  return {
    sents,
    words,
    X,
    cells: D.cells.map(([a, b]) => ({ a, b, x: at(a, b) })),
    isIt: at("is", "it"),
    isItBy: [one(sents[0]), one(sents[2])],
    weights: [1, 2, 10, 50, 100, 200].map((x) => ({ x, f: gloveWeight(x) })),
  };
}
export function gloveStates() {
  const D = gloveText.data;
  const f = gloveFacts();
  const toks = [...f.sents[0], "·", ...f.sents[2]];
  const first = f.sents[0].length;
  const frames = [
    { win: [0, first], mid: f.sents[0].indexOf("it"), emit: [{ t: "(is, it)", sub: `+${int(1)}/${int(1)}`, hue: "ctx" }] },
    { win: [first + 1, toks.length], mid: first + 1 + f.sents[2].indexOf("it"), emit: [{ t: "(is, it)", sub: `+${int(1)}/${int(1)}`, hue: "ctx" }] },
  ];
  const run = (i) => (i === 0 ? f.isItBy[0] : f.isIt);
  const flipped = f.cells.slice(0, 4).map((c) => c);
  return [
    { rows: [{ label: "Global counts, then two thin tables of vectors", chips: [{ id: "x", t: "X", sub: "V × V co-occurrence counts", hue: "ctx" }, { id: "f", t: "→ factorise →", cls: "is-off" }, { id: "w", t: "w", sub: "V × d word vectors", hue: "prob" }, { id: "wt", t: "w̃", sub: "V × d context vectors", hue: "prob" }] }], note: "Counts X on the left, the two vector tables on the right." },
    { legend: [{ t: "pair added to X", hue: "ctx" }], rows: [{ el: slideRow({ tokens: toks, frames, count: { label: "X[is][it] =", of: run } }) }], note: `Window ${int(D.window)}: each time two words meet at distance d, 1/d is added. It appears in two sentences, so X[is][it] reaches ${f4(f.isIt)}.` },
    { rows: [{ label: "Row of X for it (window 4)", bars: flipped.map((c) => bar(`x${c.a}`, `X[${c.a}][it]`, c.x, f.isIt)) }], note: "a is one or two positions from it, evening three or four." },
    { rows: [{ label: "Weight f(X) of a pair, rising to 1 at the cutoff 100", bars: f.weights.map((w) => bar(`w${w.x}`, `X = ${int(w.x)}`, w.f, 1)) }], note: "f rises from near 0 for rare pairs to 1 at the cutoff, and stays at 1 for frequent pairs." },
    { rows: [{ table: { caption: "What each method uses", head: ["", "Word2Vec", "GloVe", "FastText"], rows: [["Uses context", "yes", "yes", "yes"], ["Global statistics", "no", "yes", "partly"], ["Unseen words", "no", "no", "yes"], ["Subword information", "no", "no", "yes"]] } }] },
  ];
}
export const gloveFigure = rowsFigure(() => gloveStates());

// ---- 2.4.5 FastText ----
export function ftFacts() {
  const D = ftText.data;
  const [pl, pd, wh] = D.words;
  const o = (a, b) => ngramOverlap(a, b, D.n, D.n, { boundary: true });
  const known = new Set(D.words.flatMap((w) => charNgrams(w, D.n, D.n, { boundary: true })));
  const fresh = "player";
  return {
    plain: charNgrams(pl, D.n, D.n),
    marked: charNgrams(pl, D.n, D.n, { boundary: true }),
    whereMarked: charNgrams(wh, D.n, D.n, { boundary: true }),
    en: o(pl, pd),
    ne: o(D.nepali[0], D.nepali[1]),
    fresh,
    freshPieces: charNgrams(fresh, D.n, D.n, { boundary: true }),
    known,
  };
}
const windows = (pieces, n) => pieces.map((p, i) => ({ win: [i, i + n], emit: [{ t: p, hue: "match" }] }));
export function ftStates() {
  const D = ftText.data;
  const f = ftFacts();
  const [pl, pd] = D.words;
  const plain = Array.from(pl);
  const wrapped = Array.from(`<${pl}>`);
  const forms = D.nepali.map((w) => ({ w, pieces: charNgrams(w, D.n, D.n, { boundary: true }) }));
  const stem = new Set(forms[0].pieces);
  return [
    { legend: [{ t: "character 3-gram", hue: "match" }], rows: [{ el: slideRow({ tokens: plain, frames: windows(f.plain, D.n), count: { label: "pieces:", of: (i) => i + 1 } }) }], note: "A window of three letters moves along the word; each stop is one piece." },
    {
      legend: [{ t: "character 3-gram", hue: "match" }],
      rows: [
        { el: slideRow({ tokens: wrapped, frames: windows(f.marked, D.n), count: { label: "pieces:", of: (i) => i + 1 } }) },
        { label: `${D.words[2]} with markers`, chips: f.whereMarked.map((t, i) => ({ id: `wh${i}`, t, hue: "match" })) },
      ],
      note: "Wrap the word in < and > before cutting; the markers join the first and last pieces.",
    },
    {
      legend: [{ t: "shared piece", cls: "is-win" }],
      rows: [
        { label: pl, chips: f.marked.map((t, i) => ({ id: `a${i}`, t, cls: ngramOverlap(pl, pd, D.n, D.n, { boundary: true }).shared.includes(t) ? "is-win" : "" })) },
        { label: pd, chips: charNgrams(pd, D.n, D.n, { boundary: true }).map((t, i) => ({ id: `b${i}`, t, cls: f.en.shared.includes(t) ? "is-win" : "" })) },
        { label: "Overlap of the piece sets", bars: [bar("en", `${pl} and ${pd}, Jaccard`, f.en.jaccard, 1), bar("ne", `${D.nepali[0]} and ${D.nepali[1]}, Jaccard`, f.ne.jaccard, 1)] },
      ],
      note: `${int(f.en.shared.length)} shared pieces out of ${int(f.en.union)} distinct ones for the English pair; ${int(f.ne.shared.length)} of ${int(f.ne.union)} for the Nepali pair.`,
    },
    {
      legend: [{ t: "piece seen in training words", cls: "is-win" }, { t: "new piece", cls: "is-off" }],
      rows: [{ label: `Unseen word: ${f.fresh}`, chips: f.freshPieces.map((t, i) => ({ id: `u${i}`, t, cls: f.known.has(t) ? "is-win" : "is-off" })) }],
      note: "Look up each piece of the new word and add the vectors.",
    },
    {
      legend: [{ t: "shared with the stem form", cls: "is-win" }],
      rows: forms.map((fm) => ({ label: fm.w, chips: fm.pieces.map((t, i) => ({ id: `${fm.w}${i}`, t, cls: stem.has(t) ? "is-win" : "" })) })),
      note: "One stem, several surface forms: the shared pieces link them.",
    },
  ];
}
export const ftFigure = rowsFigure(() => ftStates());
