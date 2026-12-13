// 8.1.3 ROUGE figures: coverage chips, the LCS table filling diagonally with its path drawn, data flow, row-by-row step-through.
import { clipTable, evalTokens, lcsSteps as coreLcsSteps, lcsTable, rougeL, rougeN } from "../../../core/evaluation.js";
import { ngrams } from "../../../core/ngram.js";
import { T } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { int, join, plain } from "../../u1/kit.js";
import { D, rougeFacts } from "../facts/rouge.js";
import { gramChips } from "./bleu.js";
import { bar, box, chip, edge, flowFigure, math, packet, stageFigure, stepFigure, textIn } from "./stage.js";

const f4 = (x) => fmt(x, 4);
export const ROUGE_LEGEND = [
  { t: "candidate word", cls: "is-cand" },
  { t: "reference word", cls: "is-ref" },
  { t: "matched or covered", cls: "is-match" },
  { t: "missed", cls: "is-miss" },
  { t: "skipped or clipped", cls: "is-clip" },
];

/** Reference n-grams, each covered (counted against the candidate), clipped or missed: the ROUGE direction. */
function coverChips(refTok, candTok, n, prefix) {
  const t = clipTable(refTok, [candTok], n);
  const left = new Map(t.rows.map((r) => [r.gram, r.clip]));
  const inCand = new Map(t.rows.map((r) => [r.gram, r.maxRef]));
  return ngrams(refTok, n).map((g, i) => {
    const k = g.join(" ");
    const credit = left.get(k) ?? 0;
    left.set(k, credit - 1);
    const id = `${prefix}${n}-${i}`;
    if (credit > 0) return chip(k, "is-ref is-match", "covered", id);
    return inCand.get(k) > 0 ? chip(k, "is-ref is-clip", "clipped", id) : chip(k, "is-ref is-miss", "missed", id);
  });
}

/** Reference and candidate words with the LCS words numbered; words outside it are skipped, or out of order when the other text has them. */
function lcsChips(refTok, candTok, matches) {
  const rm = new Map(matches.map(([i], k) => [i - 1, k + 1]));
  const cm = new Map(matches.map(([, j], k) => [j - 1, k + 1]));
  const other = (w, from) => (from.includes(w) ? ["is-miss", "out of order"] : ["is-clip", "skipped"]);
  return {
    ref: refTok.map((w, i) => (rm.has(i) ? chip(w, "is-ref is-match", `LCS ${rm.get(i)}`, `lr${i}`) : chip(w, `is-ref ${other(w, candTok)[0]}`, other(w, candTok)[1], `lr${i}`))),
    cand: candTok.map((w, i) => (cm.has(i) ? chip(w, "is-cand is-match", `LCS ${cm.get(i)}`, `lc${i}`) : chip(w, `is-cand ${other(w, refTok)[0]}`, other(w, refTok)[1], `lc${i}`))),
  };
}

/**
 * LCS table as a grid spec. filled = rows shown (the rest blank), now = the row just filled, showPath = traceback cells marked.
 * Cell sub = where the value came from: up-left on a match, up or left otherwise. order = column (cells fill left to right, rows diagonally).
 */
export function lcsGrid(refTok, candTok, { filled = refTok.length, now = -1, showPath = false } = {}) {
  const { table, path } = lcsTable(refTok, candTok);
  const from = new Map(coreLcsSteps(refTok, candTok).map((s) => [`${s.i}|${s.j}`, s.match ? "↖" : s.from[0] === s.i - 1 ? "↑" : "←"]));
  const onPath = new Map(path.filter(([i, j]) => i > 0 && j > 0).map(([i, j], k) => [`${i}|${j}`, k]));
  const zero = () => ({ t: 0, cls: "is-zero" });
  const rows = [["start", ...Array.from({ length: candTok.length + 1 }, zero)]];
  refTok.forEach((w, a) => {
    const i = a + 1;
    rows.push([
      w,
      zero(),
      ...candTok.map((y, b) => {
        const j = b + 1;
        if (i > filled) return { t: "", cls: "is-blank" };
        const cls = [w === y ? "is-match" : "", i === now ? "is-now" : "", showPath && onPath.has(`${i}|${j}`) ? "is-path" : ""].join(" ").trim();
        return { t: table[i][j], sub: from.get(`${i}|${j}`), cls, order: i + j, pi: showPath ? onPath.get(`${i}|${j}`) : undefined };
      }),
    ]);
  });
  return { id: "lcs", caption: "LCS table: reference words down, candidate words across", head: ["", "start", ...candTok], rows };
}

// the path cells light one after another, from the bottom-right corner back to the start
const drawPath = (m, body) => body.querySelectorAll("[data-pi]").forEach((el) => m.animate(el, [{ backgroundColor: "transparent", outlineColor: "transparent" }], { dur: 300, delay: 760 + m.stagger(Number(el.dataset.pi), 700), ease: "--ease-out" }));

function theoryStates() {
  const f = rougeFacts();
  const { was, police, short, swap } = f;
  const wasL = lcsChips(short.ref, short.cand, short.lcs.matches);
  const swapL = lcsChips(swap.ref, swap.cand, swap.lcs.matches);
  const m = was.r1;
  return [
    {
      legend: ROUGE_LEGEND,
      rows: [
        { label: "Reference summary: is each word covered?", chips: coverChips(was.ref, was.cand, 1, "r") },
        { label: "Candidate summary", chips: gramChips(was.cand, [was.ref], 1, "c") },
      ],
      note: `ROUGE: ${int(m.match)} of ${int(m.refTotal)} reference words covered. BLEU: ${int(m.match)} of ${int(m.candTotal)} candidate words found in the reference.`,
    },
    {
      legend: ROUGE_LEGEND,
      rows: [
        { label: `ROUGE-1: ${int(was.r1.match)} of ${int(was.r1.refTotal)} reference unigrams covered`, chips: coverChips(was.ref, was.cand, 1, "u") },
        { label: `ROUGE-2: ${int(was.r2.match)} of ${int(was.r2.refTotal)} reference bigrams covered`, chips: coverChips(was.ref, was.cand, 2, "b") },
        { bars: [bar("ROUGE-1 recall", was.r1.recall, { text: `${int(was.r1.match)}/${int(was.r1.refTotal)} = ${f4(was.r1.recall)}` }), bar("ROUGE-2 recall", was.r2.recall, { text: `${int(was.r2.match)}/${int(was.r2.refTotal)} = ${f4(was.r2.recall)}` })] },
      ],
    },
    {
      legend: ROUGE_LEGEND,
      rows: [
        { label: `Reference: ${int(police.r1.refTotal)} words`, chips: coverChips(police.ref, police.cand, 1, "r") },
        { label: `Candidate: ${int(police.r1.candTotal)} words`, chips: gramChips(police.cand, [police.ref], 1, "c") },
        { bars: [bar("Recall", police.r1.recall, { d: 2 }), bar("Precision", police.r1.precision, { d: 2 }), bar("F1", police.r1.f, { d: 2, cls: "is-out" })] },
      ],
      note: `Recall = ${int(police.r1.match)}/${int(police.r1.refTotal)}, precision = ${int(police.r1.match)}/${int(police.r1.candTotal)}.`,
    },
    {
      legend: ROUGE_LEGEND,
      rows: [
        { label: "Reference", chips: wasL.ref },
        { label: "Candidate", chips: wasL.cand },
        { bars: [bar("R_lcs", short.l.recall, { text: `${int(short.l.lcs)}/${int(short.l.m)} = ${f4(short.l.recall)}` }), bar("P_lcs", short.l.precision, { text: `${int(short.l.lcs)}/${int(short.l.n)} = ${f4(short.l.precision)}` })] },
      ],
      note: `The LCS is ${short.lcs.lcs.join(" ")}: ${int(short.l.lcs)} words matched in order.`,
    },
    {
      rows: [{ grid: lcsGrid(short.ref, short.cand, { showPath: true }), after: drawPath }],
      note: `Bottom-right cell = ${int(short.l.lcs)}. Outlined cells: the path traced back from it.`,
    },
    {
      legend: ROUGE_LEGEND,
      rows: [
        { label: "Reference", chips: swapL.ref },
        { label: "Candidate: the same six words, mat and cat swapped", chips: swapL.cand },
        { bars: [bar("ROUGE-1 recall", swap.r1.recall), bar("ROUGE-2 recall", swap.r2.recall), bar("ROUGE-L recall", swap.l.recall, { cls: "is-out" })] },
      ],
      note: `ROUGE-1 recall = ${plain(swap.r1.recall, 1)}; the LCS ${swap.lcs.lcs.join(" ")} gives ROUGE-L recall = ${f4(swap.l.recall)}.`,
    },
    {
      rows: [
        {
          grid: {
            id: "cmp",
            caption: "BLEU against ROUGE",
            head: ["", "BLEU", "ROUGE"],
            rows: [
              ["Divides by", "the candidate (precision)", "the reference (recall)"],
              ["Short output", "brevity penalty", "no penalty"],
              ["Typical task", "translation", "summarisation"],
            ],
          },
        },
        { label: `The same pair, reference "the cat sat on the mat" and candidate "the cat on the mat"`, bars: [bar("BLEU-2", short.bleu2.bleu), bar("ROUGE-1 recall", short.r1.recall), bar("ROUGE-L F1", short.l.f)] },
      ],
      note: "One reference-candidate pair scored three ways.",
    },
  ];
}

export const rougeFigure = stageFigure(theoryStates);

// ---- data flow ----
export const ROUGE_FLOW_LABELS = D.flow.map((x) => x.label);
const R = (s) => {
  const [cand, ref] = [evalTokens(s.cand), evalTokens(s.ref)];
  return { cand, ref, r1: rougeN(cand, ref, 1), r2: rougeN(cand, ref, 2), l: rougeL(cand, ref) };
};

export function rougeFlowSpec() {
  const boxes = [
    box("in", "Candidate and reference", 0, 0, (s) => math(T`\htmlClass{c-cand}{\text{candidate}},\ \htmlClass{c-ref}{\text{reference}}`, "both summaries as lower-case word lists.", { candidate: s.cand, reference: s.ref })),
    box("cnt", "Count n-grams or build the LCS table", 1, 0, () => math(T`L[i][j]=\begin{cases}L[i-1][j-1]+1 & x_i=y_j\\ \max(L[i-1][j],\,L[i][j-1]) & \text{otherwise}\end{cases}`, "ROUGE-N counts clipped n-grams; ROUGE-L fills this table.")),
    box("mat", "Matches", 2, 0, (s) => math(T`\text{match}=\sum_g\min(\mathrm{Count}_{cand},\mathrm{Count}_{ref}),\quad \text{LCS}=L[m][n]`, "the number of shared n-grams, or the length of the longest common subsequence.", { "ROUGE-1 matches": String(R(s).r1.match), "ROUGE-2 matches": String(R(s).r2.match), "LCS length": String(R(s).l.lcs) })),
    box("rp", "Recall and precision", 2, 1, (s) => math(T`R=\dfrac{\text{match}}{\#\text{ref}},\quad P=\dfrac{\text{match}}{\#\text{cand}}`, "recall divides by the reference size, precision by the candidate size.", { "ROUGE-1 recall": R(s).r1.recall, "ROUGE-1 precision": R(s).r1.precision, "ROUGE-L recall": R(s).l.recall, "ROUGE-L precision": R(s).l.precision })),
    box("f1", "F1", 1, 1, (s) => math(T`F_1=\dfrac{2PR}{P+R}`, "one score that is high only when both are high.", { "ROUGE-1 F1": R(s).r1.f, "ROUGE-L F1": R(s).l.f })),
  ];
  const edges = [
    edge("in", "cnt", (s) => `${R(s).cand.length} and ${R(s).ref.length} words`),
    edge("cnt", "mat", (s) => `${R(s).ref.length} by ${R(s).cand.length} table`),
    edge("mat", "rp", () => "match counts"),
    edge("rp", "f1", () => "R, P"),
  ];
  const at = (i) => D.flow[i];
  const steps = (s) => {
    const r = R(s);
    return [
      { caption: at(0).caption, active: ["in"], packets: [packet("in>cnt", at(0).packet)], values: { "candidate words": String(r.cand.length), "reference words": String(r.ref.length) } },
      { caption: at(1).caption, active: ["cnt"], packets: [packet("cnt>mat", at(1).packet)], values: { "reference unigrams": String(r.r1.refTotal), "reference bigrams": String(r.r2.refTotal), "LCS table": `${r.ref.length + 1} by ${r.cand.length + 1}` } },
      { caption: at(2).caption, active: ["mat"], packets: [packet("mat>rp", at(2).packet, "--c-match")], values: { "ROUGE-1 matches": String(r.r1.match), "ROUGE-2 matches": String(r.r2.match), "LCS length": String(r.l.lcs) } },
      { caption: at(3).caption, active: ["rp"], packets: [packet("rp>f1", at(3).packet)], values: { "ROUGE-1 recall": r.r1.recall, "ROUGE-1 precision": r.r1.precision, "ROUGE-L recall": r.l.recall, "ROUGE-L precision": r.l.precision } },
      { caption: at(4).caption, active: ["f1"], packets: [], values: { "ROUGE-1 F1": r.r1.f, "ROUGE-2 F1": r.r2.f, "ROUGE-L F1": r.l.f } },
    ];
  };
  return { initial: () => ({ cand: D.lcsStep.candidate, ref: D.lcsStep.reference }), fields: [textIn("Candidate", "cand"), textIn("Reference", "ref")], spec: { boxes, edges, steps } };
}

export const rougeFlow = flowFigure(rougeFlowSpec());

// ---- step-through: one reference word (one table row) per step ----
export function rougeSteps() {
  const ref = evalTokens(D.lcsStep.reference);
  const cand = evalTokens(D.lcsStep.candidate);
  const { table, length, lcs } = lcsTable(ref, cand);
  const l = rougeL(cand, ref);
  const cells = coreLcsSteps(ref, cand);
  const RECUR = T`L[i][j]=\begin{cases}L[i-1][j-1]+1 & x_i=y_j\\ \max(L[i-1][j],\,L[i][j-1]) & \text{otherwise}\end{cases}`;
  const out = [
    {
      label: "Set up the table",
      caption: "Reference words go down the side, candidate words across the top. Row 0 and column 0 start at zero.",
      latex: RECUR,
      values: { "reference words m": String(ref.length), "candidate words n": String(cand.length) },
      rows: [{ grid: lcsGrid(ref, cand, { filled: 0 }) }],
    },
  ];
  ref.forEach((w, a) => {
    const k = a + 1;
    const hits = cells.filter((c) => c.i === k && c.match).map((c) => c.b);
    out.push({
      label: `Row ${k}: ${w}`,
      caption: hits.length ? `${w} matches ${join(hits)}: that cell is the diagonal cell plus 1. The other cells take the larger of the cell above and the cell to the left.` : `${w} matches no candidate word, so every cell takes the larger of the cell above and the cell to the left.`,
      latex: RECUR,
      values: { [`row ${k}`]: table[k].slice(1).join(", ") },
      rows: [{ grid: lcsGrid(ref, cand, { filled: k, now: k }) }],
    });
  });
  out.push({
    label: "Read the result",
    caption: `The bottom-right cell is the LCS length, ${int(length)}. The traceback from it (outlined) picks out the words ${lcs.join(" ")}.`,
    latex: T`R_{lcs}=\dfrac{${length}}{${ref.length}}=${f4(l.recall)},\quad P_{lcs}=\dfrac{${length}}{${cand.length}}=${f4(l.precision)},\quad F_{lcs}=${f4(l.f)}`,
    values: { "LCS length": String(length), recall: l.recall, precision: l.precision, F1: l.f },
    highlight: "F1",
    rows: [{ grid: lcsGrid(ref, cand, { showPath: true }), after: drawPath }],
  });
  return out;
}

export const rougeStepper = stepFigure(rougeSteps);
