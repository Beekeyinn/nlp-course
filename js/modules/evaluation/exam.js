// Exam-style problem cards: editable givens, live answer key, reveal-next-step checkers.
import { brevityPenalty, confusionStats, evalTokens, naivePrecision, prf, rougeL, rougeN } from "../../core/evaluation.js";
import { ngrams } from "../../core/ngram.js";
import { T, h } from "../../ui/dom.js";
import { controls, field, matrixEditor, textField } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { texRow } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";
import { refTokens, runBleu } from "./data.js";
import { problems } from "./problems.js";

const nat = (v, lo = 0, hi = 8) => Math.min(hi, Math.max(lo, Math.round(v)));
const COUNT = { min: 0, max: 999, step: 1, integer: true }; // whole counts, bounded
const ORDER = { min: 1, max: 8, step: 1, integer: true }; // n-gram order N
// Free text in the editors: capped so the clipping tables stay small.
const TEXT = { wide: true, maxLength: 120 };

// Square count matrix: one shared error line, entries rounded to whole non-negative counts.
const countGrid = (label, M, onChange) =>
  matrixEditor(label, M, { name: label, ...COUNT, onChange: (X) => onChange(X.map((r) => r.map((v) => Math.max(0, Math.round(v))))) });

// Each kind: editors(g, change), restate(g), key(g) -> [{label, value}], steps(g, stage) -> [thunk -> {text, tex?}].
const KINDS = {
  bleu: {
    editors: (g, change) => [
      textField("Candidate", g.cand, (cand) => change({ cand }), TEXT).el,
      textField("Reference", g.refs[0], (v) => change({ refs: [v] }), TEXT).el,
      field("Highest order N", g.N, (N) => change({ N: nat(N, 1) }), ORDER),
    ],
    restate: (g) => ({ "given candidate": g.cand, "given reference": g.refs[0], "given highest order N": String(g.N) }),
    key(g) {
      const r = runBleu(g);
      return [
        { label: "lengths c and r", value: `c = ${r.c}, r = ${r.r}` },
        { label: "clipped / candidate n-grams, for n = 1 to N", value: r.orders.map((o) => `${o.clipped}/${o.total}`).join(", ") },
        { label: "precisions $P_n$", value: r.orders.map((o) => o.p) },
        { label: "naive unigram precision (no clipping)", value: naivePrecision(evalTokens(g.cand), refTokens(g.refs), 1) },
        { label: "brevity penalty BP", value: r.bp },
        { label: "geometric mean of the $P_n$", value: r.geoMean },
        { label: "BLEU", value: r.bleu },
      ];
    },
    steps(g, stage) {
      const r = () => runBleu(g);
      if (stage === "p")
        return Array.from({ length: g.N }, (_, i) => () => {
          const o = r().orders[i];
          return { text: `<strong>n = ${o.n}.</strong> Credit each candidate ${o.n}-gram up to its largest count in the reference, then divide by the number of candidate ${o.n}-grams.`, tex: T`P_${o.n}=\dfrac{${o.clipped}}{${o.total}}=${fmt(o.p)}` };
        });
      if (stage === "naive")
        return [
          () => ({ text: "<strong>Naive.</strong> Count every candidate word that appears anywhere in the reference, however often it repeats.", tex: T`\text{naive}=${fmt(naivePrecision(evalTokens(g.cand), refTokens(g.refs), 1))}` }),
          () => ({ text: "<strong>Clipped.</strong> Each word earns credit only up to its count in the reference.", tex: T`P_1=\dfrac{${r().orders[0].clipped}}{${r().orders[0].total}}=${fmt(r().orders[0].p)}` }),
        ];
      if (stage === "bp")
        return [
          () => ({ text: `<strong>Lengths.</strong> The candidate has c = ${r().c} words, the reference r = ${r().r}.` }),
          () => ({ text: r().c >= r().r ? "<strong>No penalty.</strong> c is at least r, so BP = 1." : "<strong>Penalty.</strong> c is below r, so BP = $e^{1 - r/c}$.", tex: r().c >= r().r ? T`\mathrm{BP}=1` : T`\mathrm{BP}=e^{1-${r().r}/${r().c}}=${fmt(r().bp)}` }),
        ];
      return [
        () => ({ text: "<strong>Geometric mean.</strong> Average the logs of the precisions, then undo the log. A zero precision gives 0.", tex: T`\exp\Big(\tfrac1{${g.N}}\textstyle\sum\log P_n\Big)=${fmt(r().geoMean)}` }),
        () => ({ text: "<strong>Brevity penalty.</strong> Multiply by BP.", tex: T`\mathrm{BLEU}=${fmt(r().bp)}\times${fmt(r().geoMean)}=${fmt(r().bleu)}` }),
      ];
    },
  },
  prf: {
    editors: (g, change) => [
      controls(field("Entities found", g.found, (found) => change({ found: nat(found, 0, 999) }), COUNT), field("Of them correct", g.correct, (correct) => change({ correct: nat(correct, 0, 999) }), COUNT), field("True entities missed", g.missed, (missed) => change({ missed: nat(missed, 0, 999) }), COUNT)),
    ],
    restate: (g) => ({ "given entities found": String(g.found), "given correct": String(g.correct), "given missed": String(g.missed) }),
    key(g) {
      const [tp, fp, fn] = [g.correct, g.found - g.correct, g.missed];
      const r = prf(tp, fp, fn);
      return [
        { label: "TP, FP, FN", value: `${tp}, ${fp}, ${fn}` },
        { label: "precision", value: r.precision },
        { label: "recall", value: r.recall },
        { label: "F1", value: r.f },
      ];
    },
    steps(g) {
      const [tp, fp, fn] = [g.correct, g.found - g.correct, g.missed];
      const r = () => prf(tp, fp, fn);
      return [
        () => ({ text: "<strong>Counts.</strong> Correct entities are TP. Found but wrong are FP. True entities the tagger missed are FN.", tex: T`TP=${tp},\ FP=${g.found}-${tp}=${fp},\ FN=${fn}` }),
        () => ({ text: "<strong>Precision.</strong> Of what the tagger returned, how much was right.", tex: T`P=\dfrac{${tp}}{${tp + fp}}=${fmt(r().precision)}` }),
        () => ({ text: "<strong>Recall.</strong> Of the true entities, how many it found.", tex: T`R=\dfrac{${tp}}{${tp + fn}}=${fmt(r().recall)}` }),
        () => ({ text: "<strong>F1.</strong> The harmonic mean of the two.", tex: T`F_1=\dfrac{2PR}{P+R}=${fmt(r().f)}` }),
      ];
    },
  },
  bp: {
    editors: (g, change) => [controls(field("Reference length r", g.r, (r) => change({ r: nat(r, 1, 99) }), { ...COUNT, min: 1, max: 99 }), ...g.cs.map((c, i) => field(`Candidate length c${i + 1}`, c, (v) => change({ cs: g.cs.map((x, k) => (k === i ? nat(v, 1, 99) : x)) }), { ...COUNT, min: 1, max: 99 })))],
    restate: (g) => ({ "given reference length r": String(g.r), "given candidate lengths c": g.cs.join(", ") }),
    key: (g) => [{ label: "BP for each c", value: g.cs.map((c) => brevityPenalty(c, g.r)) }],
    steps: (g) =>
      g.cs.map((c) => () => ({
        text: c >= g.r ? `<strong>c = ${c}.</strong> The candidate is at least as long as the reference, so BP = 1.` : `<strong>c = ${c}.</strong> The candidate is shorter, so BP = $e^{1 - r/c}$.`,
        tex: c >= g.r ? T`\mathrm{BP}=1` : T`\mathrm{BP}=e^{1-${g.r}/${c}}=${fmt(brevityPenalty(c, g.r))}`,
      })),
  },
  ngrams: {
    editors: (g, change) => [textField("Sentence", g.text, (text) => change({ text }), TEXT).el, field("Highest order N", g.maxN, (maxN) => change({ maxN: nat(maxN, 1) }), ORDER)],
    restate: (g) => ({ "given sentence": g.text, "given highest order N": String(g.maxN) }),
    key(g) {
      const L = evalTokens(g.text).length;
      return [
        { label: "words L", value: String(L) },
        { label: "n-grams for n = 1 to N", value: Array.from({ length: g.maxN }, (_, i) => ngrams(evalTokens(g.text), i + 1).length).join(", ") },
        { label: "BLEU-N against itself", value: runBleu({ cand: g.text, refs: [g.text], N: g.maxN }).bleu },
      ];
    },
    steps: (g) => [
      () => ({ text: `<strong>Count.</strong> A text of L = ${evalTokens(g.text).length} words has L − n + 1 n-grams of length n.`, tex: T`${Array.from({ length: g.maxN }, (_, i) => `L-${i}=${ngrams(evalTokens(g.text), i + 1).length}`).join(",\\ ")}` }),
      () => ({ text: "<strong>Against itself.</strong> Nothing is clipped, so every $P_n$ = 1, BP = 1 and BLEU = 1." }),
    ],
  },
  conf: {
    editors: (g, change) => [countGrid("Confusion counts, rows true A, B, C", g.M, (M) => change({ M }))],
    restate: (g) => ({ "given confusion counts": g.M }),
    key(g) {
      const s = confusionStats(g.M);
      return [
        { label: "per-class precision", value: s.classes.map((c) => c.precision) },
        { label: "per-class recall", value: s.classes.map((c) => c.recall) },
        { label: "micro P = R = F1 (equals accuracy)", value: s.micro.f },
        { label: "macro precision, recall, F1", value: [s.macro.precision, s.macro.recall, s.macro.f] },
      ];
    },
    steps(g) {
      const s = () => confusionStats(g.M);
      return [
        () => ({ text: "<strong>One class against the rest.</strong> TP is the diagonal cell, FN the rest of its row, FP the rest of its column.", tex: T`\text{TP}=${texRow(s().classes.map((c) => c.tp), 0)},\ \text{FP}=${texRow(s().classes.map((c) => c.fp), 0)},\ \text{FN}=${texRow(s().classes.map((c) => c.fn), 0)}` }),
        () => ({ text: "<strong>Micro.</strong> Pool the counts first, then compute. For one label per item this equals accuracy.", tex: T`F_1^{micro}=${fmt(s().micro.f)}` }),
        () => ({ text: "<strong>Macro.</strong> Compute each class's score, then take the plain mean.", tex: T`P^{macro}=${fmt(s().macro.precision)},\ R^{macro}=${fmt(s().macro.recall)},\ F_1^{macro}=${fmt(s().macro.f)}` }),
      ];
    },
  },
  rouge: {
    editors: (g, change) => [textField("Candidate", g.cand, (cand) => change({ cand }), TEXT).el, textField("Reference", g.ref, (ref) => change({ ref }), TEXT).el],
    restate: (g) => ({ "given candidate": g.cand, "given reference": g.ref }),
    key(g) {
      const [c, r] = [evalTokens(g.cand), evalTokens(g.ref)];
      const l = rougeL(c, r);
      return [
        { label: "ROUGE-1 recall, precision", value: [rougeN(c, r, 1).recall, rougeN(c, r, 1).precision] },
        { label: "ROUGE-2 recall, precision", value: [rougeN(c, r, 2).recall, rougeN(c, r, 2).precision] },
        { label: "LCS length", value: String(l.lcs) },
        { label: "ROUGE-L recall, precision, F1", value: [l.recall, l.precision, l.f] },
      ];
    },
    steps(g) {
      const [c, r] = [evalTokens(g.cand), evalTokens(g.ref)];
      return [
        () => ({ text: "<strong>ROUGE-1.</strong> Shared words (clipped) divided by the reference's words.", tex: T`R_1=\dfrac{${rougeN(c, r, 1).match}}{${rougeN(c, r, 1).refTotal}}=${fmt(rougeN(c, r, 1).recall)}` }),
        () => ({ text: "<strong>ROUGE-2.</strong> Shared word pairs divided by the reference's word pairs.", tex: T`R_2=\dfrac{${rougeN(c, r, 2).match}}{${rougeN(c, r, 2).refTotal}}=${fmt(rougeN(c, r, 2).recall)}` }),
        () => ({ text: `<strong>LCS.</strong> Longest run of words that appears in both texts in the same order: ${rougeL(c, r).lcs}.` }),
        () => ({ text: "<strong>ROUGE-L F1.</strong> Recall is LCS over the reference length, precision LCS over the candidate length; F1 joins them.", tex: T`F_{lcs}=\dfrac{2R_{lcs}P_{lcs}}{R_{lcs}+P_{lcs}}=${fmt(rougeL(c, r).f)}` }),
      ];
    },
  },
};

export function card(parent, env, p) {
  const { ctx } = env;
  const kind = KINDS[p.kind];
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: p.title });
  fig.parentElement.dataset.tag = p.tag; // tag = data only, heading shows title
  fig.parentElement.classList.add("problem");

  const dl = h("dl", { class: "st-values" });
  // Native <details>, closed until opened, so practice is not spoiled. The live key sits inside.
  const key = ctx.sections.answerKey(h("div"), { title: "Live answer key", hint: "Try the problem first, then open this." });
  key.body.append(dl);
  const checkers = h("div", { class: "checkers" });
  const restated = h("dl", { class: "st-values" }); // givens stay visible as live outputs while the key is hidden

  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    p.parts.forEach((part, k) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(g), tol: 1e-3, steps: kind.steps(g, part.stage) }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    renderValues(dl, Object.fromEntries(kind.key(g).map((e) => [e.label, e.value])));
    renderValues(restated, kind.restate(g));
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
    h("div", { class: "given" }, ...kind.editors(g, change)),
    restated,
    key.el,
    checkers,
  );
  refresh();
}

export function buildExam(body, env) {
  const exam = problems.filter((p) => p.id.startsWith("exam-"));
  const more = problems.filter((p) => !p.id.startsWith("exam-"));
  exam.forEach((p) => card(body, env, p));
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  extra.parentElement.open = true;
  more.forEach((p) => card(extra, env, p));
}
