// Figures of 2.5 (cosine, semantic similarity) and 2.6 (distributional hypothesis, limits). Every number comes from js/core.
import { analogyVector, angleDeg, composeVectors, cosine, dot, dotOps, euclidOps, euclidean, mixVectors, norm, scaleVec, subVec } from "../../../core/embeddings.js";
import { cooccurrence } from "../../../core/tfidf.js";
import { T, h } from "../../../ui/dom.js";
import { fmt, fmtVec } from "../../../ui/format.js";
import { rangeField } from "../../../ui/forms.js";
import { subject as cosText } from "../text/u2-5-1.js";
import { subject as semText } from "../text/u2-5-2.js";
import { subject as distText } from "../text/u2-6-1.js";
import { subject as limText } from "../text/u2-6-2.js";
import { rowsFigure, steppedFigure } from "../../u1/figures/rows.js";
import { angleRow } from "./angle.js";

export const bar = (id, label, value, max, d = 4) => ({ id, label, value, max, text: fmt(value, d), fmt: (n) => fmt(n, d) });
const int = (x) => fmt(x, 0);
const vec = (v) => fmtVec(v, 2);

/** State with an angle row first (the next state finds its arrows by id), then optional extra rows. */
export const angleState = (spec, extra = {}) => ({ angle: spec, ...extra, rows: [{ el: angleRow(spec) }, ...(extra.rows ?? [])] });

/** Two vectors as arrows: u along the axis (hue a), v at its angle from u (hue b). */
const pairArrows = (u, v, [nu, nv]) => [
  { id: "a", label: nu, angle: 0, len: norm(u), hue: "a" },
  { id: "b", label: nv, angle: angleDeg(u, v), len: norm(v), hue: "b" },
];
export const ARROW_LEGEND = (a, b) => [{ t: a, hue: "a" }, { t: b, hue: "b" }];

const D = cosText.data;

/** Numbers the 2.5.1 text and pitfalls quote. */
export function cosineFacts() {
  const { cat, dog, car, lion } = D.pets;
  const { p, q } = D.small;
  const { a, b } = D.ints;
  const s = D.stretch;
  return {
    pq: { dot: dot(p, q), np: norm(p), nq: norm(q), cos: cosine(p, q), deg: angleDeg(p, q) },
    catDog: { dot: dot(cat, dog), nc: norm(cat), nd: norm(dog), cos: cosine(cat, dog), deg: angleDeg(cat, dog) },
    catCar: { dot: dot(cat, car), nr: norm(car), cos: cosine(cat, car), deg: angleDeg(cat, car) },
    catLion: cosine(cat, lion),
    ints: { dot: dot(a, b), na: norm(a), nb: norm(b), cos: cosine(a, b) },
    stretch: { same: cosine(s.a, s.a), cos: cosine(s.a, s.b), dotSame: dot(s.a, s.a), dotStretch: dot(s.a, s.b) },
  };
}

// dial: one slider turns the second arrow between 0 and 180 degrees, the cosine follows
const dialSpec = (deg) => ({
  alt: "Dial of the cosine against the angle between two arrows",
  dial: true,
  arrows: [{ id: "a", label: "A", angle: 0, len: 1, hue: "a" }, { id: "b", label: "B", angle: deg, len: 1, hue: "b" }],
  arc: "b",
  read: [{ k: "angle", v: deg, d: 0 }, { k: "cosine", v: Math.cos((deg * Math.PI) / 180), d: 4 }],
});
const dialRow = (deg) => (ctx, info) => {
  const wrap = h("div", { class: "u2-dial-wrap" });
  const draw = (d, animate, prev) => wrap.replaceChildren(angleRow(dialSpec(d))(ctx, { animate, later: animate ? info.later : () => {}, prev }));
  draw(deg, info.animate, info.prev);
  const slider = rangeField("Angle between A and B", { min: 0, max: 180, step: 1, value: deg, show: (v) => `${v}°` }, (v) => draw(v, false, null));
  return h("div", {}, slider.el, wrap);
};

export function cosineStates() {
  const { cat, dog, car } = D.pets;
  const { p, q } = D.small;
  const s = D.stretch;
  const pq = pairArrows(p, q, ["p", "q"]);
  const k = 1.5;
  const grown = [
    ...pq,
    { id: "a2", label: `${k}p`, angle: 0, len: norm(p) * k, hue: "a", dash: true },
    { id: "b2", label: `${k}q`, angle: angleDeg(p, q), len: norm(q) * k, hue: "b", dash: true },
  ];
  const c = cosine(p, q);
  const f = cosineFacts();
  const lead = [
    angleState(
      { alt: "Two arrows and a longer copy of each at the same angle", arrows: grown, arc: "b", read: [{ k: "cos(p, q)", v: c, d: 4 }, { k: `cos(${k}p, ${k}q)`, v: cosine(scaleVec(p, k), scaleVec(q, k)), d: 4 }] },
      { legend: ARROW_LEGEND("p, and its longer copy (dashed)", "q, and its longer copy (dashed)"), note: "Both arrows stretched: angle and cosine unchanged." },
    ),
    angleState(
      { alt: "Two arrows with the angle between them", arrows: pq, arc: "b", read: [{ k: "cos(p, q)", v: c, d: 4 }] },
      {
        legend: ARROW_LEGEND("A (p)", "B (q)"),
        rows: [{ chips: [{ id: "dot", t: "A · B", sub: fmt(f.pq.dot, 4) }, { id: "na", t: "|A|", sub: fmt(f.pq.np, 4) }, { id: "nb", t: "|B|", sub: fmt(f.pq.nq, 4) }, { id: "cos", t: "cos", sub: fmt(c, 4), cls: "is-win" }] }],
        note: "Dot product on top, the two lengths below: three numbers make the cosine.",
      },
    ),
    angleState(
      { alt: "p along the axis and q at 45 degrees", arrows: pq, arc: "b", read: [{ k: "dot", v: f.pq.dot, d: 4 }, { k: "|q|", v: f.pq.nq, d: 4 }, { k: "cosine", v: c, d: 4 }] },
      { legend: ARROW_LEGEND("p = [3, 0]", "q = [4, 4]") },
    ),
    { rows: [{ el: dialRow(90) }], legend: ARROW_LEGEND("A", "B"), note: "Move the slider and read the cosine at each angle." },
  ];
  const named = [
    { id: "a", label: "cat", angle: 0, len: norm(cat), hue: "a" },
    { id: "b", label: "dog", angle: angleDeg(cat, dog), len: norm(dog), hue: "b" },
    { id: "c", label: "car", angle: angleDeg(cat, car), len: norm(car), hue: "c" },
  ];
  const stretch = [
    { id: "a", label: "a", angle: 0, len: norm(s.a), hue: "a" },
    { id: "b", label: "3a", angle: angleDeg(s.a, s.b), len: norm(s.b), hue: "b", dash: true },
  ];
  return [
    ...lead,
    angleState(
      { alt: "Cat, dog and car as arrows, angles measured from cat", arrows: named, arc: ["b", "c"], read: [{ k: "cos(cat, dog)", v: cosine(cat, dog), d: 4 }, { k: "cos(cat, car)", v: cosine(cat, car), d: 4 }] },
      { legend: [{ t: "cat", hue: "a" }, { t: "dog", hue: "b" }, { t: "car", hue: "c" }], note: "Angles are measured from cat." },
    ),
    angleState(
      { alt: "A vector and its stretched copy lie on top of each other", arrows: stretch, read: [{ k: "cos(a, 3a)", v: f.stretch.cos, d: 4 }] },
      {
        legend: ARROW_LEGEND("a = [1, 2]", "3a = [3, 6] (dashed)"),
        rows: [{ bars: [bar("d1", "a · a", f.stretch.dotSame, f.stretch.dotStretch, 0), bar("d3", "a · 3a", f.stretch.dotStretch, f.stretch.dotStretch, 0), bar("cs", "cosine", f.stretch.cos, 1, 4)] }],
      },
    ),
  ];
}
export const cosineFigure = rowsFigure(() => cosineStates());

/** Step part: cat and dog from the exam, one sub-computation per step. */
export function cosineSteps() {
  const { cat, dog } = D.pets;
  const f = cosineFacts().catDog;
  const spec = (read) => ({ alt: "Cat and dog arrows", arrows: pairArrows(cat, dog, ["cat", "dog"]), arc: "b", read });
  const lg = ARROW_LEGEND("cat", "dog");
  const row = (v) => v.map((x) => fmt(x, 2)).join(", ");
  return [
    { label: "The two vectors", caption: "Two word vectors with three numbers each.", latex: T`\text{cat}=[${row(cat)}],\;\text{dog}=[${row(dog)}]`, values: { cat: vec(cat), dog: vec(dog) }, ...angleState(spec([]), { legend: lg }) },
    { label: "Dot product", caption: "Multiply matching entries and add them up.", latex: T`\text{cat}\cdot\text{dog}=${cat.map((x, i) => `${fmt(x, 2)}\\times${fmt(dog[i], 2)}`).join("+")}=${fmt(f.dot, 2)}`, values: { "cat · dog": f.dot }, highlight: "cat · dog", ...angleState(spec([{ k: "dot", v: f.dot, d: 4 }]), { legend: lg }) },
    { label: "Lengths", caption: "Each length is the square root of the vector's dot product with itself.", latex: T`\lVert\text{cat}\rVert=${fmt(f.nc, 4)},\;\lVert\text{dog}\rVert=${fmt(f.nd, 4)}`, values: { "|cat|": f.nc, "|dog|": f.nd }, highlight: "|cat|", ...angleState(spec([{ k: "|cat|", v: f.nc, d: 4 }, { k: "|dog|", v: f.nd, d: 4 }]), { legend: lg }) },
    { label: "Divide", caption: "Divide the dot product by the product of the two lengths.", latex: T`\cos=\dfrac{${fmt(f.dot, 2)}}{${fmt(f.nc, 4)}\times${fmt(f.nd, 4)}}=${fmt(f.cos, 4)}`, values: { cosine: f.cos }, highlight: "cosine", ...angleState(spec([{ k: "cosine", v: f.cos, d: 4 }]), { legend: lg }) },
    { label: "Read the angle", caption: "The cosine is close to 1, so the two arrows point almost the same way.", latex: T`\theta=\arccos(${fmt(f.cos, 4)})=${fmt(f.deg, 2)}^{\circ}`, values: { angle: `${fmt(f.deg, 2)} degrees`, cosine: f.cos }, highlight: "angle", ...angleState(spec([{ k: "cosine", v: f.cos, d: 4 }, { k: "angle", v: f.deg, d: 2 }]), { legend: lg }) },
  ];
}
export const cosineStepper = steppedFigure(() => cosineSteps());

// ---- data flow: two typed vectors ----
const nums = (t) => {
  const v = String(t).split(/[\s,;]+/).map(Number).filter(Number.isFinite).slice(0, 8);
  return v.length ? v : [0];
};
const same = (a, b) => {
  const n = Math.min(a.length, b.length);
  return [a.slice(0, n), b.slice(0, n)];
};
export const COSINE_FLOW_LABELS = ["Two vectors in", "Dot product", "Lengths", "Divide", "Cosine and angle out"];
export function cosineFlowDef([ta, tb]) {
  const [a, b] = same(nums(ta), nums(tb));
  const [d, na, nb, c] = [dot(a, b), norm(a), norm(b), cosine(a, b)];
  const deg = angleDeg(a, b);
  const boxes = [
    { ...bx("vec", "Vectors A and B", 0, 0), math: () => M(T`A,B\in\mathbb{R}^{n}`, "two lists of the same length.", { A: vec(a), B: vec(b) }) },
    { ...bx("dot", "Dot product", 1, 0), math: () => M(T`A\cdot B=\sum_i A_iB_i`, "multiply matching entries, then add.", { "A · B": d }) },
    { ...bx("norms", "Two lengths", 1, 1), math: () => M(T`\lVert A\rVert=\sqrt{A\cdot A}`, "the length of each arrow.", { "|A|": na, "|B|": nb }) },
    { ...bx("div", "Divide", 2, 0), math: () => M(T`\cos=\dfrac{A\cdot B}{\lVert A\rVert\lVert B\rVert}`, "the dot product over both lengths.", { cosine: c }) },
    { ...bx("out", "Cosine and angle", 3, 0), math: () => M(T`\theta=\arccos(\cos)`, "1 same direction, 0 right angle, −1 opposite.", { cosine: c, "angle (degrees)": deg }) },
  ];
  const edges = [E("vec", "dot", () => shapeOf(a)), E("vec", "norms", () => shapeOf(a)), E("dot", "div", () => "1 number"), E("norms", "div", () => "2 numbers"), E("div", "out", () => "1 number")];
  const none = Number.isNaN(c) ? " A zero vector has no cosine." : "";
  const steps = [
    { caption: `Two vectors with ${int(a.length)} numbers each go in.`, active: ["vec"], packets: [pk("vec>dot", "A, B"), pk("vec>norms", "A, B")], values: { A: vec(a), B: vec(b) } },
    { caption: `Dot product: multiply matching entries and add them, ${fmt(d, 4)}.`, active: ["dot"], packets: [pk("dot>div", "A·B")], values: { "A · B": d } },
    { caption: `Lengths: ${fmt(na, 4)} and ${fmt(nb, 4)}.`, active: ["norms"], packets: [pk("norms>div", "|A|, |B|")], values: { "|A|": na, "|B|": nb } },
    { caption: `Divide the dot product by the two lengths.${none}`, active: ["div"], packets: [pk("div>out", "cos")], values: { cosine: c } },
    { caption: `The cosine is ${fmt(c, 4)}, an angle of ${fmt(deg, 2)} degrees.${none}`, active: ["out"], packets: [], values: { cosine: c, "angle (degrees)": deg } },
  ];
  return { boxes, edges, steps };
}
const bx = (id, label, col, row) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar: null });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const E = (from, to, shape) => ({ from, to, shape });
const pk = (edge, label) => ({ edge, label, colorVar: null });
const shapeOf = (v) => `[${v.length}]`;

// ---- 2.5.2 semantic similarity ----
export function semanticFacts() {
  const r = semText.data.royal;
  const pl = semText.data.plane;
  const n = semText.data.n;
  const [c, ch, inf, mean] = [subVec(pl.boy, pl.mean), subVec(pl.child, pl.mean), subVec(pl.infant, pl.mean), pl.mean];
  const target = analogyVector(r.man, r.king, r.woman);
  return {
    dist: { girl: euclidean(r.boy, r.girl), queen: euclidean(r.boy, r.queen) },
    cos: { girl: cosine(r.boy, r.girl), queen: cosine(r.boy, r.queen) },
    ops: { dot: dotOps(n), euclid: euclidOps(n), n },
    raw: { child: cosine(pl.boy, pl.child), infant: cosine(pl.boy, pl.infant) },
    centred: { child: cosine(c, ch), infant: cosine(c, inf) },
    centredVecs: { boy: c, child: ch, infant: inf },
    dists: { child: euclidean(pl.boy, pl.child), infant: euclidean(pl.boy, pl.infant) },
    mean,
    analogy: { vector: target, queen: euclidean(target, r.queen), princess: euclidean(target, r.princess) },
  };
}

const polar = (v) => ({ angle: (Math.atan2(v[1], v[0]) * 180) / Math.PI, len: norm(v) });
const planeArrows = (vs) => [
  { id: "boy", label: "boy", hue: "a", ...polar(vs.boy) },
  { id: "child", label: "child", hue: "b", ...polar(vs.child) },
  { id: "infant", label: "infant", hue: "c", ...polar(vs.infant) },
];

export function semanticStates() {
  const f = semanticFacts();
  const pl = semText.data.plane;
  const rawSpec = { alt: "Boy, child and infant as arrows from the origin", arrows: planeArrows(pl), read: [{ k: "cos(boy, child)", v: f.raw.child, d: 4 }, { k: "cos(boy, infant)", v: f.raw.infant, d: 4 }] };
  const cenSpec = { alt: "The same arrows after the mean is subtracted", arrows: planeArrows(f.centredVecs), read: [{ k: "cos(boy, child)", v: f.centred.child, d: 4 }, { k: "cos(boy, infant)", v: f.centred.infant, d: 4 }], from: rawSpec };
  const r = semText.data.royal;
  const lg = [{ t: "boy", hue: "a" }, { t: "child", hue: "b" }, { t: "infant", hue: "c" }];
  return [
    {
      rows: [
        { label: "Very similar", chips: [["car", "automobile"], ["doctor", "physician"], ["happy", "joyful"]].map(([a, b]) => ({ id: `${a}${b}`, t: `${a} ~ ${b}`, cls: "is-win" })) },
        { label: "Moderate", chips: [{ id: "cd", t: "cat ~ dog", cls: "is-merged" }] },
        { label: "Low", chips: [{ id: "ca", t: "cat ~ airplane", cls: "is-off" }] },
      ],
      note: "Each pair sits in the row for its similarity: very similar, moderate or low.",
    },
    {
      rows: [
        { label: "Euclidean distance from boy (smaller is closer)", bars: [bar("dg", "girl (closer)", f.dist.girl, f.dist.queen), bar("dq", "queen", f.dist.queen, f.dist.queen)] },
        { label: "Cosine with boy (bigger is closer)", bars: [bar("cq", "queen (closer)", f.cos.queen, 1), bar("cg", "girl", f.cos.girl, 1)] },
      ],
      note: `boy = ${vec(r.boy)}, girl = ${vec(r.girl)}, queen = ${vec(r.queen)}. The two measures rank girl and queen in opposite order.`,
    },
    {
      rows: [{ label: `Operations for vectors of n = ${int(f.ops.n)} numbers`, bars: [bar("dot", "dot product, 2n − 1", f.ops.dot, f.ops.euclid, 0), bar("euc", "Euclidean distance, 3n − 1", f.ops.euclid, f.ops.euclid, 0)] }],
      note: "Each measure scans the vectors once; the counters tally the operations.",
    },
    angleState(rawSpec, {
      legend: lg,
      rows: [{ el: angleRow(cenSpec) }],
      note: `Top: the raw vectors. Bottom: the mean ${vec(f.mean)} is subtracted, so each arrow turns and the order of the cosines flips. Distances stay ${fmt(f.dists.child, 4)} and ${fmt(f.dists.infant, 4)}.`,
    }),
    {
      rows: [
        { label: "king − man + woman", chips: [{ id: "k", t: "king", sub: vec(r.king) }, { id: "m", t: "− man", sub: vec(r.man), cls: "is-miss" }, { id: "w", t: "+ woman", sub: vec(r.woman), cls: "is-new" }, { id: "res", t: "= result", sub: vec(f.analogy.vector), cls: "is-win" }] },
        { label: "Distance from the result (smaller is closer)", bars: [bar("q", "queen (nearest)", f.analogy.queen, f.analogy.princess, 4), bar("p", "princess", f.analogy.princess, f.analogy.princess, 4)] },
      ],
      note: "The input words king, man and woman are left out of the search.",
    },
  ];
}
export const semanticFigure = rowsFigure(() => semanticStates());

export function semanticSteps() {
  const f = semanticFacts();
  const r = semText.data.royal;
  const bars = (items) => [{ bars: items }];
  return [
    { label: "Distance to girl", caption: "Subtract, square, add, take the root.", latex: T`d(\text{boy},\text{girl})=\sqrt{${r.boy.map((x, i) => `(${x}-${r.girl[i]})^2`).join("+")}}=${fmt(f.dist.girl, 4)}`, values: { "d(boy, girl)": f.dist.girl }, highlight: "d(boy, girl)", rows: bars([bar("dg", "boy to girl", f.dist.girl, f.dist.queen)]) },
    { label: "Distance to queen", caption: "The same for queen: farther away.", latex: T`d(\text{boy},\text{queen})=${fmt(f.dist.queen, 4)}`, values: { "d(boy, queen)": f.dist.queen }, highlight: "d(boy, queen)", rows: bars([bar("dg", "boy to girl", f.dist.girl, f.dist.queen), bar("dq", "boy to queen", f.dist.queen, f.dist.queen)]) },
    { label: "Cosine with girl", caption: "Now the angle: dot product over both lengths.", latex: T`\cos(\text{boy},\text{girl})=${fmt(f.cos.girl, 4)}`, values: { "cos(boy, girl)": f.cos.girl }, highlight: "cos(boy, girl)", rows: bars([bar("cg", "boy and girl", f.cos.girl, 1)]) },
    { label: "Cosine with queen", caption: "Queen points almost the same way as boy.", latex: T`\cos(\text{boy},\text{queen})=${fmt(f.cos.queen, 4)}`, values: { "cos(boy, queen)": f.cos.queen }, highlight: "cos(boy, queen)", rows: bars([bar("cg", "boy and girl", f.cos.girl, 1), bar("cq", "boy and queen", f.cos.queen, 1)]) },
    { label: "Compare the rankings", caption: "By distance girl is closer; by cosine queen is closer. Compare the two rankings.", values: { "closer by distance": "girl", "closer by cosine": "queen" }, rows: bars([bar("dg", "distance to girl", f.dist.girl, f.dist.queen), bar("dq", "distance to queen", f.dist.queen, f.dist.queen)]) },
  ];
}
export const semanticStepper = steppedFigure(() => semanticSteps());

// ---- 2.6.1 distributional hypothesis ----
export function distFacts() {
  const d = distText.data;
  const M = cooccurrence(d.sentences, d.vocab, d.window);
  const row = (w) => M[d.vocab.indexOf(w)];
  return { M, row, vocab: d.vocab, catDog: cosine(row("cat"), row("dog")), catMilk: cosine(row("cat"), row("milk")) };
}
export function distStates() {
  const d = distText.data;
  const f = distFacts();
  const sent = (s, i) => ({ label: i === 0 ? "Sentence 1" : "Sentence 2", chips: s.map((w, k) => ({ id: `s${i}${k}`, t: w, cls: w === "cat" || w === "dog" ? "is-win" : w === "the" || w === "drinks" ? "is-new" : "" })) });
  const neighbours = (w) => d.vocab.map((v, j) => ({ w: v, n: f.row(w)[j] })).filter((x) => x.n > 0);
  return [
    {
      rows: [
        { label: "cat keeps this company", chips: [{ id: "c1", t: "cat", cls: "is-win" }, ...neighbours("cat").map((x) => ({ id: `cn${x.w}`, t: x.w, cls: "is-new", sub: `${int(x.n)} next to cat` }))] },
        { label: "dog keeps the same company", chips: [{ id: "d1", t: "dog", cls: "is-win" }, ...neighbours("dog").map((x) => ({ id: `dn${x.w}`, t: x.w, cls: "is-new", sub: `${int(x.n)} next to dog` }))] },
      ],
      legend: [{ t: "the word", cls: "is-win" }, { t: "a neighbour", cls: "is-new" }],
    },
    { rows: [...d.sentences.map(sent), { label: "Cosine of the neighbour rows", bars: [bar("cd", "cat and dog", f.catDog, 1), bar("cm", "cat and milk", f.catMilk, 1)] }], note: "Window 1: the words directly left and right of the target." },
    {
      rows: [
        { label: "apple, orange, banana share", chips: ["fruit", "sweet", "eat", "juice"].map((w) => ({ id: `f${w}`, t: w, cls: "is-win" })) },
        { label: "doctor keeps different company", chips: ["hospital", "patient", "medicine", "nurse"].map((w) => ({ id: `m${w}`, t: w, cls: "is-merged" })) },
      ],
      note: "Neighbour chips shared by two words are linked.",
    },
    { rows: [{ table: { caption: "Co-occurrence counts, window 1", head: ["", ...f.vocab], rows: f.vocab.map((w, i) => [w, ...f.M[i].map(int)]) } }], note: `Each row of counts is one word's vector; the cosine of the cat and dog rows is ${fmt(f.catDog, 4)}.` },
    { rows: [{ label: "The fingerprint of dog in this corpus", bars: neighbours("dog").map((x) => bar(`fp${x.w}`, x.w, x.n, 1, 0)) }], note: "Add sentences: the stable neighbour bars rise and the accidental ones fade." },
  ];
}
export const distFigure = rowsFigure(() => distStates());

// ---- 2.6.2 limits ----
export function limitFacts() {
  const d = limText.data;
  const blend = mixVectors(d.senses.finance, d.senses.river, 0.5);
  const mean = composeVectors(d.idiom.parts.map((w) => d.idiom.vectors[w]), "mean");
  return {
    senses: cosine(d.senses.finance, d.senses.river),
    blend,
    blendFin: cosine(blend, d.senses.finance),
    blendRiv: cosine(blend, d.senses.river),
    near: Object.entries(d.neighbours).map(([w, v]) => ({ w, c: cosine(blend, v) })),
    mean,
    meanDie: cosine(mean, d.idiom.vectors.die),
    meanKick: cosine(mean, d.idiom.vectors.kick),
  };
}
export function limitStates() {
  const d = limText.data;
  const f = limitFacts();
  const { finance, river } = d.senses;
  const spec = {
    alt: "Two sense arrows at right angles and their blend between them",
    arrows: [
      { id: "a", label: "finance", angle: 0, len: norm(finance), hue: "a" },
      { id: "b", label: "river", angle: angleDeg(finance, river), len: norm(river), hue: "b" },
      { id: "c", label: "blend", angle: angleDeg(finance, f.blend), len: norm(f.blend), hue: "c", dash: true },
    ],
    arc: ["c", "b"],
    read: [{ k: "cos(finance, river)", v: f.senses, d: 4 }, { k: "cos(blend, finance)", v: f.blendFin, d: 4 }, { k: "cos(blend, river)", v: f.blendRiv, d: 4 }],
  };
  const cards = [
    ["Polysemy", "bank: money, river"],
    ["Homonymy", "bat: animal, club"],
    ["No world knowledge", "penguin, fly"],
    ["No true reasoning", "kick the bucket"],
    ["Bias", "pairs seen in the text"],
    ["Context independence", "bank, two sentences"],
  ];
  return [
    { rows: [{ chips: cards.map(([t, sub], i) => ({ id: `lim${i}`, t, sub, cls: i === 5 ? "is-win" : "" })) }], note: "Six limitations, one card each." },
    angleState(spec, { legend: [{ t: "finance sense", hue: "a" }, { t: "river sense", hue: "b" }, { t: "the one static vector for bank (dashed)", hue: "c" }], rows: [{ label: "Cosine of the blend with neighbour words", bars: f.near.map((x) => bar(`n${x.w}`, x.w, x.c, 1)) }] }),
    {
      rows: [
        { label: "Two unrelated words", chips: [{ id: "b1", t: "bat", sub: "flying mammal", cls: "is-new" }, { id: "b2", t: "bat", sub: "sports equipment", cls: "is-merged" }] },
        { label: "Older embeddings", chips: [{ id: "b3", t: "bat", sub: "one vector per spelling", cls: "is-miss" }] },
      ],
    },
    {
      rows: [
        { label: "kick the bucket = die", bars: [bar("mk", "cos(mean of kick and bucket, kick)", f.meanKick, 1), bar("md", "cos(mean of kick and bucket, die)", f.meanDie, 1)] },
        { label: "Mean of kick and bucket", chips: [{ id: "mean", t: "mean", sub: vec(f.mean.slice(0, 2)) + " …" }] },
      ],
      note: "Cosine of the averaged parts with die is shown against kick.",
    },
    {
      rows: [
        { label: "Seen together in text", chips: [{ id: "p", t: "penguin" }, { id: "bird", t: "bird" }, { id: "fly", t: "fly" }] },
        { label: "Read off the counts", chips: [{ id: "pf", t: "penguins fly", cls: "is-miss", sub: "false" }] },
      ],
      note: "penguin sits near fly and bird in the counts.",
    },
    {
      rows: [
        { label: "Static model", chips: [{ id: "s1", t: "bank", sub: "He sat by the bank" }, { id: "s2", t: "bank", sub: "She went to the bank" }, { id: "s3", t: "= same vector", cls: "is-miss" }] },
        { label: "Contextual model", chips: [{ id: "c1", t: "bank", sub: "river", cls: "is-new" }, { id: "c2", t: "bank", sub: "money", cls: "is-merged" }] },
      ],
      note: "Both uses of bank share one vector in the static model and get one each in the contextual model.",
    },
  ];
}
export const limitFigure = rowsFigure(() => limitStates());
