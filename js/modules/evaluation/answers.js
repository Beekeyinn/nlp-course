// Model answers (10 marks: Definition 2, Formula 2, Why 3, Worked numeric 2, Conclusion 1). Numbers from js/core. Node-safe.
import { arithmeticMean, brevityPenalty, clipTable, evalTokens, fBeta, modifiedPrecision, naivePrecision, prf } from "../../core/evaluation.js";
import { fmt } from "../../ui/format.js";
import { CLIP, DOCX_BLEU2, ENTITY, runBleu } from "./data.js";
import { T, dfn } from "../../ui/dom.js";

/** Exam-style question: "Explain BLEU, including brevity penalty and clipping, and compute it for ..." */
export function bleuAnswer() {
  const r = runBleu(DOCX_BLEU2);
  const [o1, o2] = r.orders;
  const cand = evalTokens(CLIP.cand);
  const refs = [evalTokens(CLIP.refs[0])];
  const naive = naivePrecision(cand, refs, 1);
  const clipped = modifiedPrecision(cand, refs, 1);
  const cap = clipTable(cand, refs, 1).rows[0].maxRef;
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `${dfn("bleu", "BLEU")} (bilingual evaluation understudy) scores a ${dfn("candidate")} translation against one or more human ${dfn("reference", "references")} by how many of its ${dfn("n-gram", "n-grams")} also appear in a reference. It is precision-based: it divides by the candidate's n-grams, and it is mostly used for ${dfn("machine translation")}.`,
        earn: "1 mark for overlap of n-grams with the references. 1 mark for precision (candidate side) as the basis.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "",
        tex: T`P_n=\dfrac{\sum_g\mathrm{Count}_{clip}(g)}{\sum_g\mathrm{Count}_{cand}(g)},\quad \mathrm{BP}=\begin{cases}1&c\ge r\\e^{1-r/c}&c<r\end{cases},\quad \mathrm{BLEU}=\mathrm{BP}\cdot\exp\Big(\sum_{n=1}^{N}w_n\log P_n\Big),\ w_n=\tfrac1N`,
        inWords: "clipped n-gram precision for each n, a penalty for being too short, and a geometric mean over n with equal weights.",
        earn: "1 mark for clipped $P_n$ with $\\mathrm{Count}_{\\text{clip}}$ = min(candidate, reference). 1 mark for BP and the geometric mean with $w_n$ = 1/N.",
      },
      {
        part: "Why clipping, BP, geometric mean",
        marks: 3,
        text: `${dfn("clipping", "Clipping")}: without it, the candidate "${CLIP.cand}" against "${CLIP.refs[0]}" scores a perfect unigram precision of ${fmt(naive, 4)}; clipping each word at its reference count (${cap}) gives ${fmt(clipped, 4)}. ${dfn("brevity penalty", "Brevity penalty")}: precision alone rewards a very short candidate, so BP = e<sup>1 − r/c</sup> shrinks the score when c &lt; r (for r = 4: c = 3 gives ${fmt(brevityPenalty(3, 4), 4)}, c = 2 gives ${fmt(brevityPenalty(2, 4), 4)}). ${dfn("geometric mean")}: all n-gram orders must be good, since one zero precision makes BLEU 0.`,
        earn: "1 mark for clipping with a repeated-word example. 1 mark for why BP exists and its direction. 1 mark for the geometric mean (a zero $P_n$ gives 0).",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `Reference "${DOCX_BLEU2.refs[0]}" (r = ${r.r}), candidate "${DOCX_BLEU2.cand}" (c = ${r.c}). P<sub>1</sub> = ${o1.clipped}/${o1.total} = ${fmt(o1.p, 4)}, P<sub>2</sub> = ${o2.clipped}/${o2.total} = ${fmt(o2.p, 4)}. Geometric mean = (${fmt(o1.p, 4)} × ${fmt(o2.p, 4)})<sup>1/2</sup> = ${fmt(r.geoMean, 4)}. BP = e<sup>1 − ${r.r}/${r.c}</sup> = ${fmt(r.bp, 4)}. BLEU-2 = ${fmt(r.bp, 4)} × ${fmt(r.geoMean, 4)} = ${fmt(r.bleu, 4)}.`,
        earn: "1 mark for the clipped precisions. 1 mark for BP, the geometric mean and BLEU-2 within ±0.001.",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: "BLEU rewards n-gram overlap with the reference, guarded against repeats by clipping and against short outputs by the brevity penalty. It is a cheap proxy: it ignores meaning, so a good paraphrase can score low.",
        earn: "1 mark for naming both safeguards and one limitation.",
      },
    ],
    mistakes: [
      "Not clipping: counting every repeated word as a match.",
      "Dividing by the reference's n-gram count. That is recall (ROUGE), not BLEU's precision.",
      "Writing BP the wrong way round, e<sup>1 − c/r</sup>, or penalising a candidate that is longer than the reference.",
      "Using the arithmetic mean of the precisions. BLEU uses the geometric mean, so one zero precision gives BLEU 0.",
      "Counting L − n n-grams instead of L − n + 1.",
      "Rounding $P_n$ to two decimals before multiplying, which misses the ±0.001 tolerance.",
    ],
  };
}

/** Exam-style question: "Define precision, recall and F1 ... compute for ..." */
export function prfAnswer() {
  const tp = ENTITY.correct;
  const [fp, fn] = [ENTITY.found - ENTITY.correct, ENTITY.missed];
  const r = prf(tp, fp, fn);
  const lopsided = fBeta(1, 0.01);
  const plainMean = arithmeticMean([1, 0.01]);
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `${dfn("precision")} is the share of the items the system returned that are correct. ${dfn("recall")} is the share of the true items that the system found. The ${dfn("f1-score", "F1-score")} joins the two into one number.`,
        earn: "1 mark for precision. 1 mark for recall and F1 as their combination.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "",
        tex: T`P=\dfrac{TP}{TP+FP},\quad R=\dfrac{TP}{TP+FN},\quad F_1=\dfrac{2PR}{P+R},\quad F_\beta=\dfrac{(1+\beta^2)PR}{\beta^2P+R}`,
        inWords: "precision looks at what was returned, recall at what was there to find, and F1 is their harmonic mean.",
        earn: "1 mark for P and R from TP, FP, FN. 1 mark for F1 (or F-beta) written correctly.",
      },
      {
        part: "Why these three",
        marks: 3,
        text: `${dfn("accuracy")} hides imbalance: a system that never finds a rare class can still look accurate. Precision exposes false alarms (FP) and recall exposes misses (FN). F1 uses the ${dfn("harmonic mean")} because it is pulled toward the smaller value: P = 1 with R = 0.01 gives F1 = ${fmt(lopsided, 4)}, not the plain mean ${fmt(plainMean, 3)}. β shifts the weight to recall (β &gt; 1) or precision (β &lt; 1). With several classes, ${dfn("micro-average", "micro")} pools the counts and ${dfn("macro-average", "macro")} averages the class scores, so rare classes count equally.`,
        earn: "1 mark for the limits of accuracy and what FP and FN mean. 1 mark for the harmonic mean with its reason. 1 mark for micro versus macro or F-beta.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `The tagger returns ${ENTITY.found} entities and ${ENTITY.correct} are correct, so TP = ${tp} and FP = ${fp}. It misses ${ENTITY.missed} true entities, so FN = ${fn}. P = ${tp}/${tp + fp} = ${fmt(r.precision, 4)}, R = ${tp}/${tp + fn} = ${fmt(r.recall, 4)}, F1 = 2 × ${fmt(r.precision, 4)} × ${fmt(r.recall, 4)} / (${fmt(r.precision, 4)} + ${fmt(r.recall, 4)}) = ${fmt(r.f, 4)}.`,
        earn: "1 mark for TP, FP, FN and P. 1 mark for R and F1 within ±0.001.",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: "Precision and recall measure the two kinds of error, and F1 gives one honest number that is high only when both are high.",
        earn: "1 mark for a conclusion that links the two errors to F1.",
      },
    ],
    mistakes: [
      "Taking FP as the entities that were missed. Missed entities are FN.",
      `Using the ${ENTITY.found} found entities as TP. TP is the ${ENTITY.correct} that are correct.`,
      "Averaging P and R with the arithmetic mean instead of the harmonic mean.",
      "Dividing TP by all items. That is accuracy, not precision or recall.",
      "Mixing up micro and macro: micro pools counts first, macro averages the class scores.",
      "Writing 0/0 without saying what happens when a class is never predicted (this site uses 0).",
    ],
  };
}
