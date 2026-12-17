// Shared bind helpers for Unit 8 subjects. Pure; imports only js/core.
import { bleu, evalTokens, rougeL, rougeN } from "../../../js/core/evaluation.js";
import { pairGame } from "../../../js/core/interpretability.js";
import { ngrams } from "../../../js/core/ngram.js";
import { occlusion, shapley } from "../../../js/core/shapley.js";

// Trimmed 4 dp: 0.0700 -> "0.07", 1 -> "1". The one copy for Unit 8 bindings and figures.
export const trim4 = (x) => String(+x.toFixed(4));

// Two decimals, float noise gone: 0.1 + 0.2 -> 0.3.
export const round2 = (x) => Math.round(x * 100) / 100;

// Equal within 1e-9.
export const near = (a, b) => Math.abs(a - b) < 1e-9;

// "[0.5, 1]" from trimmed numbers.
export const vec = (v) => `[${v.map(trim4).join(", ")}]`;

// Bad bind fails loud: a NaN would print a blank. who tags the message ("u8-1-1").
export function must(x, what, who = "u8") {
  if (!Number.isFinite(x)) throw new Error(`${who}: ${what} is not a finite number`);
  return x;
}

// Typed n-grams of a word list, as text.
export const grams = (ws, n) => ngrams(ws, n).map((g) => g.join(" "));

// Printed sign with a true minus (U+2212): "+0.3", "−0.0833"; a value that trims to zero has none.
export const signed = (x) => {
  const r = +x.toFixed(4);
  if (r === 0) return "0";
  return r > 0 ? `+${trim4(r)}` : `\u2212${trim4(-r)}`;
};

// Count words for labels that follow the data: WORD[7] is "seven".
export const WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

// True minus (U+2212) for a hyphen that starts a number: "-0.1" -> "−0.1"; "BLEU-2" and "0.7-0.1" stay.
export const minus = (s) => s.replace(/(?<![\w.])-(?=\d)/g, "\u2212");
// Same over every string in a values tree; numbers, functions and the shape stay.
export const minusTree = (v) => {
  if (typeof v === "string") return minus(v);
  if (Array.isArray(v)) return v.map(minusTree);
  if (v !== null && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, minusTree(x)]));
  return v;
};

// Slider snap: nearest step from min, clamped to [min, max], rounded so 0.1 steps stay 0.1.
export const snapTo = (min, max, step) => (x) => Math.min(max, Math.max(min, round2(min + Math.round((x - min) / step) * step)));

// Slider stops from min to max in steps, rounded so 0.1 steps stay 0.1.
export const stops = ({ min, max, step }) => {
  const out = [];
  for (let k = 0; round2(min + k * step) <= max + 1e-9; k += 1) out.push(round2(min + k * step));
  return out;
};

// Tokenised references, empty texts dropped.
export const refTokens = (refs) => refs.map(evalTokens).filter((r) => r.length > 0);

// BLEU on texts. { cand, refs, N }; smooth "none" | "add1". Returns core bleu result.
export const bleuRun = ({ cand, refs, N }, smooth = "none") => bleu(evalTokens(cand), refTokens(refs), { maxN: N, smooth });

// ROUGE-1, ROUGE-2, ROUGE-L of cand against one ref text. Each is the core result object.
export const rougeRun = ({ ref, cand }) => {
  const [r, c] = [evalTokens(ref), evalTokens(cand)];
  return { r1: rougeN(c, r, 1), r2: rougeN(c, r, 2), l: rougeL(c, r) };
};

// Two-word game. words = [a, b]; values: baseline v({}), solo [v(a), v(b)], both v({a,b}).
// Returns { v, shap, occ, phiSum, occSum, shift }: occSum can differ from shift (interaction). Throws unless two words.
export function twoWordGame(words, { baseline, solo, both }) {
  if (!Array.isArray(words) || words.length !== 2) throw new Error("twoWordGame: words must hold exactly two words");
  const v = pairGame({ words, baseline, solo, both });
  const shap = shapley(words, v);
  const occ = occlusion(words, v);
  return { v, shap, occ, phiSum: shap.sum, occSum: occ[0] + occ[1], shift: shap.shift };
}
