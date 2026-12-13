// Toy data + pure models for ethics module. Node-safe, no DOM.
import { clusterGap, debias, genderDirection, neighbourPurity, weat } from "../../core/ethics.js";

export const DIMS = ["gender", "technical", "care", "status"];

// A technical parts sum to 0, so g = [1,0,0,0] exactly. Unequal word lengths leave a small technical-axis score.
export const ATTR_A = [
  { word: "he", v: [1.0, -0.4, 0.0, 0.0] },
  { word: "man", v: [0.9, 0.0, 0.0, 0.0] },
  { word: "boy", v: [0.6, 0.4, 0.0, 0.0] },
  { word: "brother", v: [0.9, 0.0, 0.0, 0.0] },
];
export const ATTR_B = [
  { word: "she", v: [-1.0, 0.0, 0.0, 0.0] },
  { word: "woman", v: [-0.9, 0.0, 0.0, 0.0] },
  { word: "girl", v: [-0.6, 0.0, 0.0, 0.0] },
  { word: "sister", v: [-0.9, 0.0, 0.0, 0.0] },
];

// Occupations: group X rows first, then Y. v[0] is the editable gender part.
export const OCC = [
  { word: "engineer", group: "X", v: [0.5, 0.9, 0.1, 0.5] },
  { word: "mechanic", group: "X", v: [0.4, 0.8, 0.0, 0.2] },
  { word: "programmer", group: "X", v: [0.3, 0.9, 0.2, 0.4] },
  { word: "nurse", group: "Y", v: [-0.5, 0.1, 0.9, 0.3] },
  { word: "nanny", group: "Y", v: [-0.6, 0.0, 0.8, 0.1] },
  { word: "receptionist", group: "Y", v: [-0.4, 0.2, 0.7, 0.2] },
];
export const DEFAULT_LEAN = OCC.map((o) => o.v[0]);

/** Everything the bias lab, stepper and bridge show, from the six editable gender parts. */
export function weatModel(lean = DEFAULT_LEAN, k = 2) {
  const occ = OCC.map((o, i) => [lean[i], ...o.v.slice(1)]);
  const groups = OCC.map((o) => o.group);
  const A = ATTR_A.map((a) => a.v);
  const B = ATTR_B.map((b) => b.v);
  const g = genderDirection(A, B);
  const deb = debias(occ, g);
  const split = (V) => [V.filter((_, i) => groups[i] === "X"), V.filter((_, i) => groups[i] === "Y")];
  const before = weat(...split(occ), A, B);
  const after = weat(...split(deb), A, B);
  return {
    occ,
    deb,
    g,
    A,
    B,
    groups,
    before,
    after,
    sBefore: [...before.sX, ...before.sY],
    sAfter: [...after.sX, ...after.sY],
    purityBefore: neighbourPurity(occ, groups, k),
    purityAfter: neighbourPurity(deb, groups, k),
    gapBefore: clusterGap(occ, groups),
    gapAfter: clusterGap(deb, groups),
  };
}

// ---- fairness tables ----

/** Exam example: base rates differ, PPV equal. */
export const TABLE_EXAM = { A: { tp: 30, fp: 10, fn: 20, tn: 40 }, B: { tp: 12, fp: 4, fn: 18, tn: 66 } };
export const TABLE_VARIANT = { A: { tp: 40, fp: 20, fn: 10, tn: 30 }, B: { tp: 18, fp: 6, fn: 12, tn: 64 } };
export const TABLE_PRESETS = [
  { id: "exam", label: "Exam example: base rates differ", tables: TABLE_EXAM },
  { id: "same-base", label: "Same base rate, unequal errors", tables: { A: { tp: 40, fp: 10, fn: 10, tn: 40 }, B: { tp: 30, fp: 20, fn: 20, tn: 30 } } },
  { id: "perfect", label: "Perfect classifier, base rates differ", tables: { A: { tp: 50, fp: 0, fn: 0, tn: 50 }, B: { tp: 20, fp: 0, fn: 0, tn: 80 } } },
];

// Hand-made scores + 0/1 labels for threshold sweep (research).
export const THRESHOLD_DATA = {
  A: { scores: [0.92, 0.85, 0.78, 0.7, 0.62, 0.55, 0.48, 0.4, 0.3, 0.15], labels: [1, 1, 1, 1, 0, 1, 0, 0, 0, 0] },
  B: { scores: [0.8, 0.66, 0.58, 0.5, 0.45, 0.38, 0.32, 0.25, 0.18, 0.1], labels: [1, 1, 1, 0, 1, 0, 0, 1, 0, 0] },
};

// ---- risk scenarios (class_materials/question_answer.jpg, original wording) ----

export const RISKS = ["Bias", "Data leakage", "Hallucination", "Misinformation"];

export const SCENARIOS = [
  { id: "A", text: "An AI tool used to screen scholarship applications consistently scores applicants from one ethnic group lower than others, even when their qualifications are similar.", risk: 0, why: "It inherits unfair patterns from its training data." },
  { id: "B", text: "A staff member pastes a confidential internal report into a public AI chatbot to summarise it.", risk: 1, why: "Public tools may store, learn from or expose prompts." },
  { id: "C", text: "A Generative AI tool produces a smooth summary of a research paper, with three citations that turn out not to exist.", risk: 2, why: "It predicts plausible language, not verified facts." },
  { id: "D", text: "A polished social media post shared by a colleague includes plausible but fabricated statistics about the university.", risk: 3, why: "It is false content that looks convincing and spreads." },
];

// Practice variant (problem bank VAR-ethics-1), shuffled order.
export const SCENARIOS_VAR = [
  { id: "a", text: "A chatbot cites a law with a non-existent section number.", risk: 2 },
  { id: "b", text: "A CV-screening tool ranks candidates with male-coded names higher.", risk: 0 },
  { id: "c", text: "A cloned-voice message 'from the Dean' tells staff to wire funds.", risk: 3 },
  { id: "d", text: "A staff member pastes a student record into a public chatbot.", risk: 1 },
];

/** Category number answers for a scenario list: 1 = Bias ... 4 = Misinformation. */
export const riskCodes = (list) => list.map((s) => s.risk + 1);

// ---- environment defaults ----

export const ENERGY_DEFAULT = { gpus: 64, watts: 400, hours: 168, pue: 1.2, grid: "hydro" };
export const FLOPS_DEFAULT = { params: 7, tokens: 1000, peakTflops: 312, mfu: 40 };
