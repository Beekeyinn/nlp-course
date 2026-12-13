// Exam-style problem cards: editable givens, live answer key, reveal-next-step checkers. Maths from js/core.
import { GLOVE_TEXT } from "./data.js";
import { analogyVector, buildVocab, charNgrams, cosine, dot, dotOps, euclidOps, euclidean, norm, sgnsUpdate, subVec, tableEntries, tokenize, unigramProbs, windowSize } from "../../core/embeddings.js";
import { T, h } from "../../ui/dom.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { matrixEditor, numInput, textField } from "../../ui/forms.js";
import { texRow } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";
import { problems } from "./problems.js";

const f4 = (x) => fmt(x, 4);
const V = (v) => fmtVec(v, 4);
const argName = (names, vals) => names[vals.indexOf(Math.max(...vals))];

// One entry per problem id: g -> array of step lists, one list per part. A step is html or { text, tex }.
const STEPS = {
  "exam-q5": (g) => [[
    () => `Dot product: cat·dog = ${fmt(dot(g.cat, g.dog), 4)}.`,
    () => `Lengths: |cat| = ${f4(norm(g.cat))}, |dog| = ${f4(norm(g.dog))}, |car| = ${f4(norm(g.car))}.`,
    () => ({ text: "Divide the dot product by both lengths.", tex: T`\cos(\text{cat},\text{dog})=\dfrac{${f4(dot(g.cat, g.dog))}}{${f4(norm(g.cat))}\times${f4(norm(g.dog))}}=${f4(cosine(g.cat, g.dog))}` }),
    () => `cos(cat, car) = ${f4(cosine(g.cat, g.car))}. Close to 1 for dog (same direction), near or below 0 for car (different direction).`,
  ]],
  "pb-embeddings-01": (g) => [
    [() => `cat·dog = ${f4(dot(g.cat, g.dog))}.`, () => `|cat| = ${f4(norm(g.cat))}, |dog| = ${f4(norm(g.dog))}.`],
    [() => `cosine = ${f4(dot(g.cat, g.dog))} ÷ (${f4(norm(g.cat))} × ${f4(norm(g.dog))}) = ${f4(cosine(g.cat, g.dog))}.`],
  ],
  "pb-embeddings-02": (g) => [[
    () => `cos(cat, dog) = ${f4(cosine(g.cat, g.dog))}.`,
    () => `cos(cat, car) = ${f4(cosine(g.cat, g.car))}.`,
    () => `cos(cat, lion) = ${f4(cosine(g.cat, g.lion))}.`,
    () => `The largest is ${argName(["dog", "car", "lion"], [cosine(g.cat, g.dog), cosine(g.cat, g.car), cosine(g.cat, g.lion)])}, so that is the most similar word.`,
  ]],
  "pb-embeddings-04": (g) => [[
    () => `Differences boy − girl = ${V(subVec(g.boy, g.girl))}; squares add to ${f4(euclidean(g.boy, g.girl) ** 2)}; square root ${f4(euclidean(g.boy, g.girl))}.`,
    () => `Differences boy − queen = ${V(subVec(g.boy, g.queen))}; squares add to ${f4(euclidean(g.boy, g.queen) ** 2)}; square root ${f4(euclidean(g.boy, g.queen))}.`,
  ]],
  "pb-embeddings-05": (g) => {
    const v = analogyVector(g.man, g.king, g.woman);
    return [
      [() => `king − man = ${V(subVec(g.king, g.man))}.`, () => `Add woman: ${V(v)}.`],
      [() => `Distance to queen: ${f4(euclidean(v, g.queen))}.`, () => `Distance to princess: ${f4(euclidean(v, g.princess))}. Queen is nearer.`],
    ];
  },
  "pb-embeddings-07": (g) => {
    const [b, c, i] = [subVec(g.boy, g.mean), subVec(g.child, g.mean), subVec(g.infant, g.mean)];
    return [
      [() => `Raw vectors: cos(boy, child) = ${f4(cosine(g.boy, g.child))}, cos(boy, infant) = ${f4(cosine(g.boy, g.infant))}.`],
      [
        () => `Subtract the mean ${V(g.mean)}: boy ${V(b)}, child ${V(c)}, infant ${V(i)}.`,
        () => `cos(boy, child) = ${f4(cosine(b, c))}; cos(boy, infant) = ${f4(cosine(b, i))}. Infant is now nearer in angle.`,
      ],
    ];
  },
  "pb-embeddings-08": (g) => [[
    () => `Dot product: ${g.n} multiplications and ${g.n - 1} additions = ${fmt(dotOps(g.n), 0)}.`,
    () => `Euclidean: ${g.n} subtractions, ${g.n} squarings and ${g.n - 1} additions = ${fmt(euclidOps(g.n), 0)}.`,
  ]],
  "pb-embeddings-09": (g) => [[
    () => `One table: M × N = ${fmt(g.M, 0)} × ${fmt(g.N, 0)} = ${fmt(tableEntries(g.M, g.N), 0)}.`,
    () => `Two tables (E and U): ${fmt(2 * tableEntries(g.M, g.N), 0)}.`,
    () => `Window: 2C + 1 = ${fmt(windowSize(g.C), 0)}.`,
  ]],
  "pb-embeddings-11": (g) => {
    const sentences = tokenize(GLOVE_TEXT);
    const parts = (a, b) =>
      sentences
        .map((s) => [s.indexOf(a), s.indexOf(b)])
        .filter(([i, j]) => i >= 0 && j >= 0 && Math.abs(i - j) <= g.window)
        .map(([i, j]) => `1/${Math.abs(i - j)}`)
        .join(" + ");
    return [[
      () => "Number the words in each sentence from 0. A pair at distance d adds 1/d, once per sentence where both words appear.",
      () => `(is, it): ${parts("is", "it") || "none"}.   (a, it): ${parts("a", "it") || "none"}.`,
      () => `(nice, it): ${parts("nice", "it") || "none"}.   (evening, it): ${parts("evening", "it") || "none"}.`,
    ]];
  },
  "pb-embeddings-14": (g) => [
    [
      () => `Split on spaces: ${tokenize(g.text).flat().length} tokens.`,
      () => `Keep each word once: V = ${buildVocab(tokenize(g.text)).words.length} (${buildVocab(tokenize(g.text)).words.join(", ")}).`,
    ],
    [() => "Two different one-hot vectors have their 1s in different places, so the dot product is 0 and so is the cosine."],
  ],
  "var-embeddings-1": (g) => [
    [() => `a·b = ${g.a.map((x, i) => `${x}×${g.b[i]}`).join(" + ")} = ${f4(dot(g.a, g.b))}.`],
    [() => `|a| = ${f4(norm(g.a))}, |b| = ${f4(norm(g.b))}.`, () => `cosine = ${f4(dot(g.a, g.b))} ÷ (${f4(norm(g.a))} × ${f4(norm(g.b))}) = ${f4(cosine(g.a, g.b))}.`],
  ],
  "var-embeddings-2": (g) => {
    const r = sgnsUpdate(g.e, g.up, [g.un], g.lr);
    return [
      [() => `Scores: e·u⁺ = ${f4(r.scores[0])}, e·u⁻ = ${f4(r.scores[1])}.`],
      [() => `Probabilities σ(s) = ${V(r.probs)}.`, () => `J = −ln ${f4(r.probs[0])} − ln(1 − ${f4(r.probs[1])}) = ${f4(r.loss)}.`],
      [
        () => ({ text: "Errors g = p − label, then the gradient for e.", tex: T`g=${texRow(r.probs.map((p, t) => p - r.labels[t]), 4)},\;\; \dfrac{\partial J}{\partial \emb{e}}=${texRow(r.gE, 4)}` }),
        () => `e′ = e − η·gradient = ${V(r.e)}.`,
      ],
    ];
  },
  "var-embeddings-3": (g) => {
    const grams = charNgrams(g.word, g.nMin, g.nMax, { boundary: g.boundary === 1 });
    return [[() => `With ${g.boundary === 1 ? "markers: <" + g.word + ">" : "the bare word: " + g.word}, the n-grams are ${grams.join(" ")}.`, () => `Count them: ${grams.length}.`]];
  },
  "var-embeddings-4": (g) => {
    const w = g.counts.map((c) => c ** 0.75);
    const p = unigramProbs(g.counts);
    return [[() => `Raise each count to 0.75: ${V(w)}.`, () => `Their sum is ${f4(w.reduce((a, b) => a + b, 0))}.`, () => `Divide each by the sum: ${V(p)}.`]];
  },
};

// Readable labels for raw given keys; keys stay unchanged (answers read g[key]). Unmapped keys show as-is.
const GIVEN_LABELS = { nMin: "Smallest n-gram length", nMax: "Largest n-gram length", boundary: "Boundary markers (1 = on, 0 = off)" };
const labelOf = (k) => GIVEN_LABELS[k] ?? k;

// limits: optional { key: { min, max } } so a nudged input stays in a range where outputs still move.
function editors(g, change, limits = {}) {
  return Object.entries(g).map(([k, v]) => {
    // default bounds keep a typo from feeding a huge number into the answers; per-problem limits win
    if (typeof v === "number") return h("label", { class: "fld" }, h("span", { class: "fld-l" }, labelOf(k)), numInput(v, labelOf(k), (x) => change({ [k]: x }), { min: -1e6, max: 1e6, ...limits[k] }));
    // free text feeds a vocabulary and one-hot table: 200 characters is about 40 words
    if (typeof v === "string") return textField(labelOf(k), v, (x) => change({ [k]: x }), { wide: true, maxLength: 200 }).el;
    return matrixEditor(labelOf(k), v, { cls: "c-emb", name: labelOf(k), onChange: (x) => change({ [k]: x }) });
  });
}

export function card(parent, env, p) {
  const { ctx } = env;
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");
  const dl = h("dl", { class: "st-values" });
  const checkers = h("div", { class: "checkers" });

  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    const steps = STEPS[p.id]?.(g) ?? [];
    p.parts.forEach((part, k) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(g), tol: 1e-3, steps: steps[k] ?? [] }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    // whole-number answers (counts) print without decimals
    const show = (a) => ([].concat(a).every(Number.isInteger) ? `[${[].concat(a).map((x) => fmt(x, 0)).join(", ")}]` : a);
    renderValues(dl, Object.fromEntries(p.parts.map((part) => [part.label, show(part.answer(g))])));
    mountCheckers();
  }
  const change = (patch) => {
    Object.assign(g, patch);
    refresh();
  };

  fig.append(
    h("p", { class: "q-meta" }, h("span", { class: "marks" }, `${p.marks} marks`)),
    ...(p.prompt ? [h("p", { class: "q-text" }, p.prompt)] : []),
    h("p", { class: "q-text" }, p.ask),
    ...(p.type === "theory" ? [h("p", { class: "fld-l" }, "The model answer and marking scheme are in the 10-mark answer trainer below.")] : []),
    h("div", { class: "given" }, ...editors(g, change, p.limits)),
    checkers,
  );
  // collapsed by default so the key does not spoil practice; the live numbers sit inside it
  ctx.sections.answerKey(fig, { title: "Answer key", hint: "Try the problem first, then open this." }).body.append(dl);
  refresh();
}

export function buildExam(body, env) {
  const main = problems.filter((p) => p.id.startsWith("exam-") || p.id.startsWith("pb-"));
  const more = problems.filter((p) => p.id.startsWith("var-"));
  main.forEach((p) => card(body, env, p));
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  extra.parentElement.open = true;
  more.forEach((p) => card(extra, env, p));
}
