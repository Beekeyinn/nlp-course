// Exam-style problem cards: editable givens, live answer key, reveal-next-step checkers.
import { attention, dot, matmul, transpose } from "../../core/attention.js";
import { cooccurrence, cosineMatrix, readRow, strongestPair, tokenize } from "../../core/heatmaps.js";
import { WORD } from "../../core/text.js";
import { esc, h, T } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, field, matrixEditor, textField } from "../../ui/forms.js";
import { texMat, texRow } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";
import { confusionAnswer, labels } from "./q6.js";
import { problems } from "./problems.js";

const NUM = { min: -1e6, max: 1e6 };

// Free text feeds an n x n map (labels or distinct words), so cap the count and say so.
const MAX_ITEMS = 40;
const SPACED = /\S+/g;
function capItems(text, re) {
  let n = 0;
  for (const m of text.matchAll(re)) if (++n === MAX_ITEMS) return text.slice(0, m.index + m[0].length);
  return text;
}
/** forms.textField that trims itself to MAX_ITEMS matches of re and shows the hint. */
function capField(label, value, onInput, re, noun) {
  const f = textField(
    label,
    value,
    (v) => {
      const t = capItems(v, re);
      if (t !== v) f.input.value = t;
      onInput(t);
    },
    { wide: true, hint: `Up to ${MAX_ITEMS} ${noun}; extra ones are cut.` },
  );
  return f;
}
const flat = (v) => `[${[].concat(v).flat(Infinity).map((x) => fmt(x, 4)).join(", ")}]`;

// Each kind: editors(g, change), key(g) -> [{label, value}], steps(g, partIndex) -> [thunk -> {text, tex?}].
const KINDS = {
  confusion: {
    editors: (g, change) => [
      controls(capField("True labels (separated by spaces)", g.truth, (truth) => change({ truth }), SPACED, "labels").el),
      controls(capField("Predicted labels (separated by spaces)", g.pred, (pred) => change({ pred }), SPACED, "labels").el),
    ],
    key(g) {
      const a = confusionAnswer(g);
      const [n1, n2] = [labels(g.truth).length, labels(g.pred).length];
      return [
        { label: "classes (rows and columns)", value: g.classes.join(", ") },
        { label: "counts", value: a.C },
        { label: "row-normalised", value: a.R },
        { label: "darkest cell", value: `true ${a.row}, predicted ${a.col}: ${fmt(a.value, 4)}` },
        ...(n1 !== n2 ? [{ label: "check", value: `${n1} true labels but ${n2} predictions: extra items are ignored` }] : []),
      ];
    },
    steps(g, part) {
      const a = () => confusionAnswer(g);
      const pairs = () => esc(labels(g.truth).map((t, i) => `(${t}, ${labels(g.pred)[i] ?? "?"})`).join(" ")); // typed labels, rendered as HTML
      if (part === 0)
        return [
          () => ({ text: `<strong>Pair them up.</strong> (true, predicted) for each item: ${pairs()}` }),
          () => ({ text: "<strong>Tally.</strong> Cell (a, b) counts pairs with true class a and predicted class b.", tex: T`C=${texMat(a().C, 0)}` }),
        ];
      return [
        () => ({ text: "<strong>Row totals.</strong> Add each row of the counts.", tex: T`\sum_b C_{ab}=${texRow(a().C.map((r) => r.reduce((x, y) => x + y, 0)), 0)}` }),
        () => ({ text: "<strong>Divide.</strong> Each cell is divided by the total of its row.", tex: T`R=${texMat(a().R, 4)}` }),
      ];
    },
  },
  read: {
    editors: (g, change) => [
      controls(...g.row.map((v, i) => field(`Weight ${i + 1}`, v, (x) => change({ row: g.row.map((y, k) => (k === i ? x : y)) }), NUM))),
    ],
    key(g) {
      const r = readRow(g.row);
      return [
        { label: "sum of the shown weights", value: r.sum },
        { label: "brightest column (1 = first)", value: r.argmax + 1 },
        { label: "largest weight", value: r.max },
        { label: "weight left for <PAD>", value: r.remainder },
      ];
    },
    steps: (g) => [
      () => ({ text: "<strong>Brightest cell.</strong> The largest weight is the brightest cell. Count its column from 1.", tex: T`\text{row}=${texRow(g.row, 4)}` }),
      () => ({ text: "<strong>Rows add up to 1.</strong> Softmax makes every row sum to 1, so the missing cell is what is left over.", tex: T`1-\sum=${fmt(readRow(g.row).remainder, 4)}` }),
    ],
  },
  cooc: {
    editors: (g, change) => [controls(capField("Sentence", g.text, (text) => change({ text }), WORD, "words").el)],
    key(g) {
      const c = cooccurrence(tokenize(g.text));
      return [
        { label: "words in order", value: c.order.join(", ") },
        { label: "co-occurrence matrix", value: c.M },
        { label: "brightest pair", value: pairOf(c) },
      ];
    },
    steps: (g) => [
      () => ({ text: `<strong>Neighbours.</strong> Window 1 means each word pairs with the word right after it: ${tokenize(g.text).slice(0, -1).map((w, i) => `(${w}, ${tokenize(g.text)[i + 1]})`).join(" ")}. Each pair adds 1 to both (a, b) and (b, a).` }),
      () => ({ text: "<strong>The matrix.</strong> Symmetric, with the words in order of first appearance.", tex: T`M=${texMat(cooccurrence(tokenize(g.text)).M, 0)}` }),
    ],
  },
  cosine: {
    editors: (g, change) => [matrixEditor("Vectors (one per row)", g.V, { cls: "c-emb", name: "Vector", min: -1e6, max: 1e6, onChange: (V) => change({ V }) })],
    key(g) {
      const S = cosineMatrix(g.V);
      const p = strongestPair(S);
      return [
        { label: "length of each vector (‖v‖)", value: g.V.map((v) => Math.sqrt(dot(v, v))) },
        { label: "dot products (change with length; cosine does not)", value: matmul(g.V, transpose(g.V)) },
        { label: "cosine matrix", value: S },
        { label: "most similar pair (rows i, j)", value: p ? `${p.i + 1} and ${p.j + 1}: ${fmt(p.value, 4)}` : "—" },
      ];
    },
    steps: (g) => [
      () => ({ text: "<strong>Dot products.</strong> Entry (i, j) is the dot product of vector i and vector j.", tex: T`VV^{\top}=${texMat(matmul(g.V, transpose(g.V)), 4)}` }),
      () => ({ text: "<strong>Divide by lengths.</strong> Divide entry (i, j) by the length of vector i times the length of vector j.", tex: T`\cos=${texMat(cosineMatrix(g.V), 4)}` }),
    ],
  },
  attn: {
    editors: (g, change) => [matrixEditor("Q = K (one token per row)", g.Q, { cls: "c-q", name: "Q", min: -100, max: 100, onChange: (Q) => change({ Q }) })],
    key(g) {
      const r = attention(g.Q, g.Q, g.Q);
      return [
        { label: "scores Q Kᵀ", value: r.scores },
        { label: "after dividing by √dₖ", value: r.scaled },
        { label: "weights", value: r.weights },
        { label: "row sums", value: r.weights.map((w) => w.reduce((a, b) => a + b, 0)) },
      ];
    },
    steps: (g) => {
      const dk = g.Q[0].length;
      const r = () => attention(g.Q, g.Q, g.Q);
      return [
        () => ({ text: "<strong>Scores.</strong> Dot every query row with every key row.", tex: T`QK^{\top}=${texMat(r().scores, 4)}` }),
        () => ({ text: `<strong>Scale.</strong> Divide by $\\sqrt{d_k}$ = √${dk} = ${fmt(Math.sqrt(dk), 4)}.`, tex: T`\hat S=${texMat(r().scaled, 4)}` }),
        () => ({ text: "<strong>Softmax each row.</strong> Every row becomes shares that add up to 1.", tex: T`A=${texMat(r().weights, 4, "c-attn")}` }),
      ];
    },
  },
};
KINDS.theory = KINDS.confusion;

function pairOf(c) {
  const p = strongestPair(c.M);
  return p ? `${c.order[p.i]} and ${c.order[p.j]}: ${p.value}` : "—";
}

export function card(parent, env, p) {
  const { ctx } = env;
  const kind = KINDS[p.kind];
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");

  const dl = h("dl", { class: "st-values" });
  const checkers = h("div", { class: "checkers" });

  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    p.parts.forEach((part, k) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(g), tol: 1e-3, steps: kind.steps(g, k) }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    renderValues(dl, Object.fromEntries(kind.key(g).map((e) => [e.label, e.value])));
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
    ...(p.id === "pb-heatmaps-02" ? [h("p", { class: "erratum", html: "<strong>Erratum note.</strong> One printed exercise lists the rows for on and mat as [1,0,1,0,1] and [1,0,0,1,0]. The words on and mat never sit side by side in this sentence, so the correct entries are 0, as the key shows." })] : []),
    h("div", { class: "given" }, ...kind.editors(g, change)),
    checkers,
  );
  // collapsed by default so the key does not spoil practice; the live numbers sit inside it
  ctx.sections.answerKey(fig, { title: "Answer key", hint: "Try the problem first, then open this." }).body.append(dl);
  refresh();
}

export function buildExam(body, env) {
  const [lead, ...more] = problems;
  card(body, env, lead);
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  extra.parentElement.open = true;
  more.forEach((p) => card(extra, env, p));
}
