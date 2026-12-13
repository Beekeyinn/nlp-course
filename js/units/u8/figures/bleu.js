// 8.1.2 BLEU figures: theory states (n-grams light up, clipping caps, geometric mean, brevity penalty), data flow, step-through.
import { clipTable, evalTokens } from "../../../core/evaluation.js";
import { ngrams } from "../../../core/ngram.js";
import { refTokens, runBleu } from "../../../modules/evaluation/data.js";
import { T } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { bleuFacts, D, example, limitScore, LIMITS } from "../facts/bleu.js";
import { bar, box, chip, edge, flowFigure, math, packet, stageFigure, stepFigure, textIn } from "./stage.js";
import { int, plain } from "../../u1/kit.js";

const f4 = (x) => fmt(x, 4);
const LEGEND = [
  { t: "candidate word", cls: "is-cand" },
  { t: "reference word", cls: "is-ref" },
  { t: "counted match", cls: "is-match" },
  { t: "no match", cls: "is-miss" },
  { t: "clipped away", cls: "is-clip" },
];

/** One chip per candidate n-gram occurrence: counted (within the reference's count), clipped (over it) or no match. */
export function gramChips(candTok, refToks, n, prefix = "g") {
  const t = clipTable(candTok, refToks, n);
  const left = new Map(t.rows.map((r) => [r.gram, r.clip]));
  const inRef = new Map(t.rows.map((r) => [r.gram, r.maxRef]));
  return ngrams(candTok, n).map((g, i) => {
    const k = g.join(" ");
    const credit = left.get(k) ?? 0;
    left.set(k, credit - 1);
    if (credit > 0) return chip(k, "is-cand is-match", "counted", `${prefix}${n}-${i}`);
    return inRef.get(k) > 0 ? chip(k, "is-cand is-clip", "clipped", `${prefix}${n}-${i}`) : chip(k, "is-cand is-miss", "no match", `${prefix}${n}-${i}`);
  });
}

const words = (text, cls, id) => evalTokens(text).map((w, i) => chip(w, cls, "", `${id}${i}`));

// theory: one state per beat
function theoryStates() {
  const f = bleuFacts();
  const lot = example("lot");
  const [lc, lr] = [evalTokens(lot.cand), evalTokens(lot.refs[0])];
  const sentence = evalTokens("I love Nepal very much");
  const clipEx = example("clip");
  const [cc, cr] = [evalTokens(clipEx.cand), refTokens(clipEx.refs)];
  const s5 = example("worked");
  const [s5c, s5r] = [evalTokens(s5.cand), refTokens(s5.refs)];
  const o = (r, k) => r.orders[k];
  const dx = f.dx;
  const para = limitScore(LIMITS.paraphrase);
  const rev = limitScore(LIMITS.reversed);
  const clipRows = clipTable(cc, cr, 1).rows[0];
  return [
    {
      legend: LEGEND,
      rows: [
        { label: "Reference", chips: lr.map((w, i) => chip(w, "is-ref", "", `r${i}`)) },
        { label: "Candidate", chips: lc.map((w, i) => (lr.includes(w) ? chip(w, "is-cand is-match", "in reference", `c${i}`) : chip(w, "is-cand is-miss", "no match", `c${i}`))) },
      ],
      note: `${int(lc.filter((w) => lr.includes(w)).length)} of ${int(lc.length)} candidate words appear in the reference.`,
    },
    {
      rows: [1, 2, 3, 4].map((n) => ({ label: `n = ${n}: L - n + 1 = ${int(sentence.length)} - ${n} + 1 = ${int(f.grams(n))} n-grams`, chips: ngrams(sentence, n).map((g, i) => chip(g.join(" "), "is-ref", "", `n${n}-${i}`)) })),
    },
    {
      legend: LEGEND,
      rows: [
        { label: "Reference", chips: evalTokens(clipEx.refs[0]).map((w, i) => chip(w, "is-ref", "", `r${i}`)) },
        { label: `Candidate: the reference holds the ${int(clipRows.maxRef)} times`, chips: gramChips(cc, cr, 1, "k") },
        { bars: [bar("Naive precision", f.clip.naive, { d: 2 }), bar("Clipped P1", f.clip.p1)] },
      ],
      note: `Clip: min(${int(f.clip.cand)}, ${int(f.clip.cap)}) = ${int(f.clip.clipped)} counted of ${int(f.clip.cand)}, so P1 = ${f4(f.clip.p1)}.`,
    },
    {
      legend: LEGEND,
      rows: [
        { label: "Reference", chips: words(s5.refs[0], "is-ref", "r") },
        { label: `Unigrams: P1 = ${int(o(f.s5, 0).clipped)}/${int(o(f.s5, 0).total)}`, chips: gramChips(s5c, s5r, 1) },
        { label: `Bigrams: P2 = ${int(o(f.s5, 1).clipped)}/${int(o(f.s5, 1).total)}`, chips: gramChips(s5c, s5r, 2) },
        { bars: [bar("P1", o(f.s5, 0).p), bar("P2", o(f.s5, 1).p)] },
      ],
    },
    {
      rows: [
        {
          bars: [
            bar("P1", o(f.s5, 0).p),
            bar("P2", o(f.s5, 1).p),
            bar("Geometric mean", f.s5.geoMean, { text: `${f4(f.s5.geoMean)} (plain mean ${plain(f.mean.arith)} is the tick)`, ticks: [{ at: f.mean.arith, label: `plain mean ${plain(f.mean.arith)}` }] }),
          ],
        },
      ],
      note: `${plain(o(f.s5, 0).p)} × ${plain(o(f.s5, 1).p)} = ${plain(o(f.s5, 0).p * o(f.s5, 1).p)}, and its square root is ${f4(f.mean.geo)}.`,
    },
    {
      rows: [{ label: `Brevity penalty for r = ${int(f.r4)}`, bars: D.bpTable.candidateLengths.map((c) => bar(`c = ${c}`, f.bpAt(c))) }],
      note: `BP for each candidate length c against r = ${int(f.r4)}.`,
    },
    {
      rows: [
        {
          bars: [
            bar("P1", o(dx, 0).p),
            bar("P2", o(dx, 1).p),
            bar("Geometric mean", dx.geoMean),
            bar("Brevity penalty", dx.bp),
            bar("BLEU-2", dx.bleu, { cls: "is-out" }),
          ],
        },
      ],
      note: `BLEU-2 = BP × geometric mean = ${f4(dx.bp)} × ${f4(dx.geoMean)} = ${f4(dx.bleu)}.`,
    },
    {
      legend: LEGEND,
      rows: [
        { label: "Reference", chips: words(LIMITS.ref, "is-ref", "r") },
        { label: "Paraphrase, same meaning", chips: evalTokens(LIMITS.paraphrase).map((w, i) => (evalTokens(LIMITS.ref).includes(w) ? chip(w, "is-cand is-match", "in reference", `p${i}`) : chip(w, "is-cand is-miss", "no match", `p${i}`))) },
        { label: "Meaning reversed", chips: evalTokens(LIMITS.reversed).map((w, i) => (evalTokens(LIMITS.ref).includes(w) ? chip(w, "is-cand is-match", "in reference", `v${i}`) : chip(w, "is-cand is-miss", "no match", `v${i}`))) },
        { bars: [bar("BLEU-1, paraphrase", para.bleu), bar("BLEU-1, reversed", rev.bleu)] },
      ],
      note: `Unigram BLEU: paraphrase ${f4(para.bleu)}, reversed copy ${f4(rev.bleu)}.`,
    },
  ];
}

export const bleuFigure = stageFigure(theoryStates);

// ---- data flow ----
export const BLEU_FLOW_LABELS = D.flow.map((x) => x.label);
const flowState = () => ({ cand: "I love beautiful Nepal", ref: "I really love beautiful Nepal", N: 2 });
const R = (s) => runBleu({ cand: s.cand, refs: [s.ref], N: s.N });
const list = (r, key) => r.orders.map((x) => x[key]).join(", ");

export function bleuFlowSpec() {
  const [cand, ref] = ["--c-cand", "--c-ref"];
  const boxes = [
    box("in", "Candidate and references", 0, 0, (s) => math(T`\htmlClass{c-cand}{\text{candidate}},\ \htmlClass{c-ref}{\text{reference}_1}`, "plain text goes in: the system output and a trusted reference.", { candidate: s.cand, reference: s.ref })),
    box("cnt", "Count n-grams", 1, 0, (s) => math(T`L-n+1\ \text{n-grams of length }n`, "a text of L words has L - n + 1 runs of n words.", { "candidate n-grams per n": list(R(s), "total") })),
    box("clip", "Clip matches", 2, 0, (s) => math(T`\mathrm{Count}_{clip}(g)=\min\big(\htmlClass{c-cand}{\mathrm{Count}_{cand}(g)},\ \htmlClass{c-ref}{\mathrm{Count}_{ref}(g)}\big)`, "credit an n-gram only as many times as the reference holds it.", { "candidate per n": list(R(s), "total"), "clipped per n": list(R(s), "clipped") })),
    box("prec", "Precision Pₙ", 3, 0, (s) => math(T`P_n=\dfrac{\sum_g \mathrm{Count}_{clip}(g)}{\sum_g \mathrm{Count}_{cand}(g)}`, "clipped matches divided by the candidate's n-gram count.", Object.fromEntries(R(s).orders.map((x) => [`P_${x.n}`, `${x.clipped} / ${x.total} = ${f4(x.p)}`])))),
    box("gm", "Geometric mean", 3, 1, (s) => math(T`\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big),\quad w_n=\tfrac1N`, "multiply the precisions and take the N-th root. A zero precision gives 0.", { "w_n": R(s).weight, "geometric mean": R(s).geoMean })),
    box("bp", "Brevity penalty", 1, 1, (s) => math(T`\mathrm{BP}=\begin{cases}1&c\ge r\\e^{1-r/c}&c<r\end{cases}`, "a short candidate is punished; a long one is not rewarded.", { c: String(R(s).c), r: String(R(s).r), BP: R(s).bp })),
    box("out", "BLEU", 2, 1, (s) => math(T`\mathrm{BLEU}=\mathrm{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big)`, "the geometric mean, shrunk by the brevity penalty.", { BP: R(s).bp, "geometric mean": R(s).geoMean, BLEU: R(s).bleu })),
  ];
  const edges = [
    edge("in", "cnt", (s) => `${1 + 1} texts`),
    edge("cnt", "clip", (s) => `${s.N} count tables`),
    edge("clip", "prec", (s) => `[${s.N}, 2]`),
    edge("prec", "gm", (s) => `[${s.N}]`),
    edge("gm", "out", () => "[1]"),
    edge("in", "bp", (s) => `c = ${R(s).c}, r = ${R(s).r}`),
    edge("bp", "out", () => "[1]"),
  ];
  const at = (i) => D.flow[i];
  const steps = (s) => {
    const r = R(s);
    return [
      { caption: at(0).caption, active: ["in"], packets: [packet("in>cnt", "candidate", cand), packet("in>cnt", "reference", ref)], values: { candidate: s.cand, reference: s.ref } },
      { caption: at(1).caption, active: ["cnt"], packets: [packet("cnt>clip", at(1).packet)], values: { "candidate n-grams per n": list(r, "total") } },
      { caption: at(2).caption, active: ["clip"], packets: [packet("clip>prec", at(2).packet, "--c-match")], values: { "candidate per n": list(r, "total"), "clipped per n": list(r, "clipped") } },
      { caption: at(3).caption, active: ["prec"], packets: [packet("prec>gm", at(3).packet)], values: Object.fromEntries(r.orders.map((x) => [`P_${x.n}`, x.pUsed])) },
      { caption: at(4).caption, active: ["gm"], packets: [packet("gm>out", at(4).packet)], values: { "Σ w_n log P_n": r.logMean, "geometric mean": r.geoMean } },
      { caption: at(5).caption, active: ["bp"], packets: [packet("in>bp", "c, r")], values: { c: String(r.c), r: String(r.r), BP: r.bp } },
      { caption: at(6).caption, active: ["out"], packets: [packet("gm>out", "mean"), packet("bp>out", "BP")], values: { BP: r.bp, "geometric mean": r.geoMean, BLEU: r.bleu } },
    ];
  };
  return { initial: flowState, fields: [textIn("Candidate", "cand"), textIn("Reference", "ref")], spec: { boxes, edges, steps } };
}

export const bleuFlow = flowFigure(bleuFlowSpec());

// ---- step-through (second worked example: c < r, so every part of the formula is visible) ----
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const STEP_LABELS = D.steps.map(cap);

export function bleuSteps(ctx) {
  const e = example("worked2");
  const r = runBleu(e);
  const [candTok, refToks] = [evalTokens(e.cand), refTokens(e.refs)];
  const [p1, p2] = r.orders;
  const table = (n) => {
    const t = clipTable(candTok, refToks, n);
    return { id: `clip${n}`, caption: `n = ${n}`, head: ["n-gram", "candidate", "reference", "clip = min"], rows: t.rows.map((x) => [x.gram, x.cand, x.maxRef, { t: x.clip, cls: x.clip > 0 ? "is-match" : "is-miss", sub: x.clip > 0 ? "counted" : "no match" }]) };
  };
  const bars = (items) => [{ bars: items }];
  const pBars = r.orders.map((x) => bar(`P${x.n}`, x.p, { text: `${int(x.clipped)}/${int(x.total)} = ${f4(x.p)}` }));
  const sample = [
    { rows: [{ label: "Reference", chips: words(e.refs[0], "is-ref", "r") }, { label: "Candidate", chips: words(e.cand, "is-cand", "c") }], note: `c = ${int(r.c)} candidate words, r = ${int(r.r)} reference words.` },
    { rows: Array.from({ length: r.maxN }, (_, k) => ({ label: `n = ${k + 1}: ${int(r.orders[k].total)} candidate n-grams`, chips: ngrams(candTok, k + 1).map((g, i) => chip(g.join(" "), "is-cand", "", `g${k + 1}-${i}`)) })) },
    { rows: Array.from({ length: r.maxN }, (_, k) => ({ grid: table(k + 1) })) },
    { rows: bars(pBars) },
    { rows: bars([...pBars, bar("Geometric mean", r.geoMean)]) },
    { rows: bars([bar("Length ratio c / r", r.c / r.r, { text: `${int(r.c)}/${int(r.r)} = ${f4(r.c / r.r)}` }), bar("Brevity penalty", r.bp)]) },
    { rows: bars([bar("Geometric mean", r.geoMean), bar("Brevity penalty", r.bp), bar("BLEU-2", r.bleu, { cls: "is-out" })]) },
  ];
  const content = [
    { caption: `The candidate has c = ${int(r.c)} words and the reference r = ${int(r.r)}.`, latex: T`c=${r.c},\qquad r=${r.r}`, values: { c: String(r.c), r: String(r.r) } },
    { caption: "Count the candidate's n-grams of each length: L - n + 1 of them.", latex: T`\#\text{n-grams}=L-n+1`, values: Object.fromEntries(r.orders.map((x) => [`n = ${x.n}`, String(x.total)])) },
    { caption: "Each candidate n-gram earns credit up to the number of times a reference holds it.", latex: T`\mathrm{Count}_{clip}=\min(\mathrm{Count}_{cand},\ \mathrm{Count}_{ref})`, values: { "clipped / candidate": r.orders.map((x) => `${x.clipped}/${x.total}`).join(", ") } },
    { caption: "Divide the clipped matches by the candidate's n-gram count.", latex: T`P_1=\dfrac{${p1.clipped}}{${p1.total}}=${f4(p1.p)},\qquad P_2=\dfrac{${p2.clipped}}{${p2.total}}=${f4(p2.p)}`, values: Object.fromEntries(r.orders.map((x) => [`P_${x.n}`, x.p])), highlight: "P_2" },
    { caption: "Average the logs of the precisions with equal weights, then undo the log.", latex: T`\exp\Big(\tfrac1{${r.maxN}}\textstyle\sum\log P_n\Big)=${f4(r.geoMean)}`, values: { "mean of logs": r.logMean, "geometric mean": r.geoMean }, highlight: "geometric mean" },
    { caption: r.c >= r.r ? "The candidate is at least as long as the reference: no penalty." : "The candidate is shorter than the reference, so the score is shrunk by e^(1 - r/c).", latex: r.c >= r.r ? T`\mathrm{BP}=1` : T`\mathrm{BP}=e^{1-${r.r}/${r.c}}=${f4(r.bp)}`, values: { BP: r.bp }, highlight: "BP" },
    { caption: "Multiply the brevity penalty by the geometric mean.", latex: T`\mathrm{BLEU}=${f4(r.bp)}\times${f4(r.geoMean)}=${f4(r.bleu)}`, values: { BP: r.bp, "geometric mean": r.geoMean, BLEU: r.bleu }, highlight: "BLEU" },
  ];
  return content.map((c, i) => ({ label: `${i + 1}. ${STEP_LABELS[i]}`, ...c, ...sample[i], legend: i < 3 ? LEGEND : undefined }));
}

export const bleuStepper = stepFigure(bleuSteps);
export const bleuStepList = () => bleuSteps(null);
