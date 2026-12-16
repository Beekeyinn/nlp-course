// 4.1.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Numbers come from c411 or are powers of its inputs.
import { c411 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: not the worked example (0.9, 10, 50), so the answer cannot be recalled.
const ALT = { factor: 0.8, steps: 5 };

// Exam problem: factor 0.8 over 10 and 20 steps, a six-token sentence. The text prints these through {{exam.*}}.
const EXAM = { factor: 0.8, near: 10, far: 20, n: 6 };

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c411(ex);
  const { fast, grow, near, far } = ex.decay;
  const tokens = Math.sqrt(c.pairs4); // c411 counts n * n scores for n tokens

  const alt = {
    right: ALT.factor ** ALT.steps,
    over: ALT.factor ** (ALT.steps + 1),
    under: ALT.factor ** (ALT.steps - 1),
    once: ALT.factor,
    plus: ALT.steps + 1,
    minus: ALT.steps - 1,
  };

  const raw = {
    fast,
    grow,
    near,
    far,
    decayNear: c.decayNear,
    decayFar: c.decayFar,
    growFar: c.growFar,
    decay2: fast ** 2,
    // Signal left at the five stops of the See-it chain; ends come from c411 so text and figure agree.
    steps: [0, 1, 2, near, far],
    fade: [1, fast, fast ** 2, c.decayNear, c.decayFar],
    rise: [1, grow, grow ** 2, grow ** near, c.growFar],
    // Distractors for the 0.9^50 question: apply once, divide by the step count.
    perStep: fast / far,
    pairs4: c.pairs4,
    tokens,
    twice: 2 * tokens,
    triangle: (tokens * (tokens + 1)) / 2,
    alt,
    exam: {
      ...EXAM,
      left: [EXAM.factor ** EXAM.near, EXAM.factor ** EXAM.far],
      pairs: EXAM.n * EXAM.n,
      rnnPath: EXAM.n - 1,
      attnPath: 1,
    },
  };
  raw.examDecay = raw.exam.left;
  raw.examPaths = [raw.exam.pairs, raw.exam.rnnPath, raw.exam.attnPath];

  // Right value plus three off-by-one / apply-once mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    over: alt.over,
    right: alt.right,
    under: alt.under,
    once: alt.once,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }) }, compute: { input: { ...ALT }, options, optionKeys, labels: { factor: "factor", steps: "steps" } } };
}
