// Pure text helpers for the Exam focus pages: labels, plurals, live-value names and numbers.
import { fmt } from "../ui/format.js";

export const KIND = { essay: "Theory essay", mixed: "Explain and compute", numeric: "Computation" };
/** 0 -> "a", 1 -> "b" */
export const letter = (i) => String.fromCharCode(97 + i);
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Names the camelCase split gets wrong (acronyms, symbols).
const NAMES = {
  s2RougeLRecall: "S2 ROUGE-L recall", s3RougeLRecall: "S3 ROUGE-L recall", s2Rouge1Recall: "S2 ROUGE-1 recall", s2Rouge1Precision: "S2 ROUGE-1 precision",
  s2Rouge1F1: "S2 ROUGE-1 F1", s2Rouge2Recall: "S2 ROUGE-2 recall", s3Rouge1Recall: "S3 ROUGE-1 recall", pe: "positional encoding", cosHe: "cos with he",
  cosShe: "cos with she", tanhC: "tanh(C)", gradE: "gradient on e", newE: "new e", f1: "F1", mrr: "MRR", bp: "brevity penalty", bleu2: "BLEU-2",
  dcgAt4: "DCG@4", idcgAt4: "ideal DCG@4", ndcgAt4: "nDCG@4", precisionAt3: "precision@3", recallAt3: "recall@3", wavelengthsD8: "wavelengths, d = 8",
  probsT1: "probabilities at T = 1", probsT2: "probabilities at T = 0.5", tpr: "TPR",
};

/** weightsUnscaled -> "weights unscaled"; all-caps words (AB, Q) stay. */
export const humanise = (key) =>
  NAMES[key] ??
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(" ")
    .map((w) => (/^[A-Z0-9]+$/.test(w) ? w : w.toLowerCase()))
    .join(" ");

/** Whole numbers grouped, tiny values keep 4 significant digits, the rest 4 decimals. */
export function fmtNum(x) {
  if (!Number.isFinite(x)) return fmt(x);
  if (Number.isInteger(x)) return x.toLocaleString("en-US");
  return Math.abs(x) < 0.01 ? String(Number(x.toPrecision(4))) : fmt(x, 4);
}
export const fmtValue = (v) => (Array.isArray(v) ? `[${v.map(fmtValue).join(", ")}]` : typeof v === "number" ? fmtNum(v) : String(v));

/** The numbers a checker wants: nested lists flattened, in order. */
export const flatNumbers = (v) => [].concat(v).flat(Infinity);
