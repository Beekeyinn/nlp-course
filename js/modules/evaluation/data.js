// Shared givens: the lecturer's BLEU examples and problem-bank numbers. Node-safe, no DOM.
import { bleu, evalTokens } from "../../core/evaluation.js";

/** One BLEU example: candidate text, reference texts, order N. */
const ex = (cand, refs, N) => ({ cand, refs, N });

export const SLIDE5 = ex("I love Nepal very much", ["I love India very much"], 2); // BLEU_Complete_Tutorial slide 5
export const DOCX_LOT = ex("I love Nepal a lot", ["I love Nepal very much"], 4); // BLEU_Score_Detailed_Tutorial section 6
export const DOCX_BLEU2 = ex("I love beautiful Nepal", ["I really love beautiful Nepal"], 2); // docx BLEU-2 example, c < r
export const CLIP = ex("the the the the the the", ["the cat is on the mat"], 1); // slide 4: the clipping trap
export const VAR1 = ex("the cat sat on mat", ["the cat sat on the mat"], 2); // problem bank VAR-evaluation-1
export const VAR2 = ex("the the the cat", ["the cat sat on the mat"], 1); // problem bank VAR-evaluation-2
export const ENTITY = { found: 8, correct: 6, missed: 4 }; // problem bank VAR-evaluation-4
export const CONF = [[9, 1, 0], [3, 4, 1], [1, 3, 2]]; // rows true A, B, C; columns predicted
export const CLASSES = ["A", "B", "C"];
export const ROUGE_PAIR = { cand: "the mat sat on the cat", ref: "the cat sat on the mat" };

/** Lab presets: label plus the example. */
export const PRESETS = [
  { id: "slide5", label: "Slide 5: India versus Nepal (BLEU-2)", ...SLIDE5 },
  { id: "lot", label: "Docx: I love Nepal a lot (BLEU-4)", ...DOCX_LOT },
  { id: "short", label: "Docx: shorter candidate (BLEU-2)", ...DOCX_BLEU2 },
  { id: "clip", label: "Slide 4: the the the the the the", ...CLIP },
  { id: "var1", label: "Practice: the cat sat on mat", ...VAR1 },
];

/** Preset -> lab state fields; lab state -> example for runBleu. */
export const labOf = (p) => ({ cand: p.cand, ref1: p.refs[0], ref2: p.refs[1] ?? "", N: p.N });
export const exOf = (s) => ({ cand: s.cand, refs: [s.ref1, s.ref2], N: s.N });

/** Tokenised references (empty texts dropped). */
export const refTokens = (refs) => refs.map(evalTokens).filter((r) => r.length > 0);

/** Run js/core bleu on texts: ex = { cand, refs, N }; smooth "none" or "add1". */
export const runBleu = (e, smooth = "none") => bleu(evalTokens(e.cand), refTokens(e.refs), { maxN: e.N, smooth });
