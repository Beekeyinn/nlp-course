// Exam-style problems, reused by the mock exam. Node-safe. answer() = all part numbers, flat.
// Item: { id, tag, kind, type, title, source, marks, prompt?, ask, given, parts:[{label, stage, answer(given)}], answer(), modelAnswer?, mistakes? }.
import { brevityPenalty, confusionStats, evalTokens, naivePrecision, modifiedPrecision, prf, rougeL, rougeN } from "../../core/evaluation.js";
import { ngrams } from "../../core/ngram.js";
import { bleuAnswer, prfAnswer } from "./answers.js";
import { CLIP, CONF, DOCX_BLEU2, DOCX_LOT, ENTITY, ROUGE_PAIR, SLIDE5, VAR1, VAR2, refTokens, runBleu } from "./data.js";

const make = (p) => ({ type: "numeric", ...p, answer: () => p.parts.flatMap((q) => [].concat(q.answer(structuredClone(p.given))).flat()) });
const copy = (e) => ({ cand: e.cand, refs: e.refs.slice(), N: e.N });
const ps = (label) => ({ label, stage: "p", answer: (g) => runBleu(g).orders.map((o) => o.p) });
const BLEU_SRC = "class_materials/BLEU_Complete_Tutorial.pptx";
const DOCX_SRC = "class_materials/BLEU_Score_Detailed_Tutorial.docx";

export const problems = [
  make({
    id: "exam-bleu",
    tag: "Exam-style BLEU",
    kind: "bleu",
    type: "theory",
    title: "Explain BLEU and compute BLEU-2",
    source: `${DOCX_SRC} section 10 (numbers); sample-exam wording`,
    marks: 10,
    prompt: "Explain BLEU, including the brevity penalty and clipping.",
    ask: "Compute BLEU-2 (uniform weights, no smoothing) for the candidate and reference below: the precisions $P_n$, the brevity penalty and BLEU.",
    given: copy(DOCX_BLEU2),
    parts: [ps("$P_n$ for n = 1 to N"), { label: "Brevity penalty BP", stage: "bp", answer: (g) => runBleu(g).bp }, { label: "BLEU (order N as set)", stage: "bleu", answer: (g) => runBleu(g).bleu }],
    ...bleuAnswer(),
  }),
  make({
    id: "exam-prf",
    tag: "Exam-style F1",
    kind: "prf",
    type: "theory",
    title: "Define precision, recall and F1, then compute them",
    source: "notes/problem-bank.md VAR-evaluation-4; not covered in slides (standard forms)",
    marks: 10,
    prompt: "Define precision, recall and F1-score, and explain why F1 uses the harmonic mean.",
    ask: "A tagger finds 8 entities, 6 of them correct, and misses 4 true entities. Compute precision, recall and F1.",
    given: { ...ENTITY },
    parts: [{ label: "Precision, recall, F1 (3 numbers)", stage: "prf", answer: (g) => { const r = prf(g.correct, g.found - g.correct, g.missed); return [r.precision, r.recall, r.f]; } }],
    ...prfAnswer(),
  }),
  make({
    id: "pb-evaluation-01",
    tag: "Practice 1",
    kind: "bleu",
    title: "n-gram precisions of I love Nepal a lot",
    source: `${DOCX_SRC} section 6 (PB-evaluation-01)`,
    marks: 10,
    ask: "Explain what a modified n-gram precision is. Compute $P_1$ to $P_4$ for the candidate against the reference:",
    given: copy(DOCX_LOT),
    parts: [ps("$P_1$ to $P_4$ (4 numbers)")],
  }),
  make({
    id: "pb-evaluation-03",
    tag: "Practice 2",
    kind: "bleu",
    title: "BLEU-2 for India versus Nepal",
    source: `${BLEU_SRC} slides 5-7 (PB-evaluation-03a)`,
    marks: 10,
    ask: "Explain why BLEU uses a geometric mean. Compute $P_1$, $P_2$ and BLEU-2 for the candidate against the reference:",
    given: copy(SLIDE5),
    parts: [ps("$P_1$ and $P_2$ (2 numbers)"), { label: "BLEU-2", stage: "bleu", answer: (g) => runBleu(g).bleu }],
  }),
  make({
    id: "pb-evaluation-02",
    tag: "Practice 3",
    kind: "bleu",
    title: "Clipping: the the the the the the",
    source: `${BLEU_SRC} slide 4 (PB-evaluation-02)`,
    marks: 10,
    ask: "Explain why BLEU clips counts. Compute the naive unigram precision and the clipped (modified) precision $P_1$ for the candidate against the reference:",
    given: copy(CLIP),
    parts: [{ label: "Naive precision and clipped $P_1$ (2 numbers)", stage: "naive", answer: (g) => [naivePrecision(evalTokens(g.cand), refTokens(g.refs), 1), modifiedPrecision(evalTokens(g.cand), refTokens(g.refs), 1)] }],
  }),
  make({
    id: "pb-evaluation-04",
    tag: "Practice 4",
    kind: "bp",
    title: "Brevity penalty table",
    source: `${BLEU_SRC} slide 8 (PB-evaluation-04)`,
    marks: 10,
    ask: "Explain why BLEU needs a brevity penalty. For the reference length below, compute BP for each candidate length c:",
    given: { r: 4, cs: [4, 3, 2, 1] },
    parts: [{ label: "BP for the four values of c (4 numbers)", stage: "bp-table", answer: (g) => g.cs.map((c) => brevityPenalty(c, g.r)) }],
  }),
  make({
    id: "pb-evaluation-05",
    tag: "Practice 5",
    kind: "ngrams",
    title: "Counting n-grams",
    source: `${BLEU_SRC} slide 3 and ${DOCX_SRC} section 2 (PB-evaluation-05)`,
    marks: 5,
    ask: "A text of L words has L - n + 1 n-grams of length n. Count the n-grams for each n from 1 to N, then give BLEU-N of the sentence against itself:",
    given: { text: "I love Nepal very much", maxN: 4 },
    parts: [
      { label: "Number of n-grams for n = 1 to N", stage: "count", answer: (g) => Array.from({ length: g.maxN }, (_, i) => ngrams(evalTokens(g.text), i + 1).length) },
      { label: "BLEU-N of the sentence against itself", stage: "self", answer: (g) => runBleu({ cand: g.text, refs: [g.text], N: g.maxN }).bleu },
    ],
  }),
  make({
    id: "var-evaluation-1",
    tag: "Practice 6",
    kind: "bleu",
    title: "BLEU-2 with a shorter candidate",
    source: "notes/problem-bank.md VAR-evaluation-1 (generated variant)",
    marks: 10,
    ask: "Explain why BLEU uses clipped counts and a brevity penalty. Compute $P_1$, $P_2$, BP and BLEU-2 for the candidate against the reference:",
    given: copy(VAR1),
    parts: [ps("$P_1$ and $P_2$ (2 numbers)"), { label: "Brevity penalty BP", stage: "bp", answer: (g) => runBleu(g).bp }, { label: "BLEU-2", stage: "bleu", answer: (g) => runBleu(g).bleu }],
  }),
  make({
    id: "var-evaluation-2",
    tag: "Practice 7",
    kind: "bleu",
    title: "Modified unigram precision",
    source: "notes/problem-bank.md VAR-evaluation-2 (generated variant)",
    marks: 5,
    ask: "Compute the modified (clipped) unigram precision for the candidate against the reference:",
    given: copy(VAR2),
    parts: [ps("P_1")],
  }),
  make({
    id: "var-evaluation-5",
    tag: "Practice 8",
    kind: "conf",
    title: "Micro and macro averages",
    source: "generated variant; not covered in slides (standard forms)",
    marks: 10,
    ask: "Explain the difference between micro and macro averaging. For the three-class confusion matrix below (rows true, columns predicted), compute the micro F1, the macro precision, the macro recall and the macro F1:",
    given: { M: CONF.map((r) => r.slice()) },
    parts: [{ label: "Micro F1, macro P, macro R, macro F1 (4 numbers)", stage: "conf", answer: (g) => { const s = confusionStats(g.M); return [s.micro.f, s.macro.precision, s.macro.recall, s.macro.f]; } }],
  }),
  make({
    id: "var-evaluation-6",
    tag: "Practice 9",
    kind: "rouge",
    title: "ROUGE-1, ROUGE-2 and ROUGE-L",
    source: "generated variant; ROUGE is not covered in slides (standard forms)",
    marks: 10,
    ask: "Explain why ROUGE is recall-oriented and how ROUGE-L differs from ROUGE-N. Compute ROUGE-1 recall, ROUGE-2 recall, the LCS length and the ROUGE-L F1 for the candidate against the reference:",
    given: { ...ROUGE_PAIR },
    parts: [
      {
        label: "ROUGE-1 recall, ROUGE-2 recall, LCS length, ROUGE-L F1 (4 numbers)",
        stage: "rouge",
        answer: (g) => {
          const [c, r] = [evalTokens(g.cand), evalTokens(g.ref)];
          const l = rougeL(c, r);
          return [rougeN(c, r, 1).recall, rougeN(c, r, 2).recall, l.lcs, l.f];
        },
      },
    ],
  }),
];
