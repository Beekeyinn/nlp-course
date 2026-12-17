// 6.1.2 bind: raw numbers top level, 4-dp strings in values.f, display words in values.s. Every number from js/core.
// Token sizes are the authored data.tokens; totals come from promptTokens/maxExamples, toy probs from promptLogits.
import { maxExamples, promptTokens } from "../../../js/core/genai.js";
import { DEMO_REVIEWS, PROMPT_CLASSES, buildPrompt, promptLogits } from "../../../js/core/lm.js";
import { fmtTree } from "./fmt-tree.js";

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export function bind(subject) {
  const D = subject.data;
  const { instructions: instr, example, query, window, reserve, k } = D.tokens;
  const sizes = { instructions: instr, example, query };
  const q = D.toy.query;

  // One label cycle drives the slider: the first k labels of the longest toy variant.
  const cycle = D.toy.variants.at(-1).demos;
  const maxK = Math.min(cycle.length, DEMO_REVIEWS.length);
  if (k > maxK) throw new Error(`u6-1-2: k ${k} is beyond the ${maxK} toy examples`);
  D.toy.variants.forEach((v) => {
    if (!same(v.demos, cycle.slice(0, v.demos.length))) throw new Error(`u6-1-2: toy variant "${v.label}" is not a prefix of the label cycle`);
  });

  // Prompt for k examples: segments (text from buildPrompt, tokens from data), total from promptTokens, toy probs.
  const byK = Array.from({ length: maxK + 1 }, (_, n) => {
    const demos = cycle.slice(0, n);
    const lines = buildPrompt(q, { demos }).split("\n");
    const segments = [
      { role: "instruction", text: lines[0], tokens: instr },
      ...demos.map((_, i) => ({ role: "example", text: `${lines[1 + 2 * i]}\n${lines[2 + 2 * i]}`, tokens: example })),
      { role: "query", text: lines.slice(-2).join("\n"), tokens: query },
    ];
    const total = promptTokens(sizes, n);
    if (segments.reduce((a, s) => a + s.tokens, 0) !== total) throw new Error(`u6-1-2: stack for ${n} examples does not add up to ${total}`);
    const { probs } = promptLogits(q, { demos });
    return { n, total, segments, probs, top: probs.indexOf(Math.max(...probs)) };
  });

  const zero = promptTokens(sizes, 0);
  const few = promptTokens(sizes, k);
  const room = window - instr - query - reserve;
  const fit = maxExamples({ window, ...sizes, reserve });

  // Compute question: a fixed alternative input, with the slip behind each wrong option.
  const A = D.examples.compute;
  const aSizes = { instructions: A.instructions, example: A.example, query: A.query };
  const aRight = promptTokens(aSizes, A.count);
  const alt = {
    right: aRight,
    noQuery: aRight - A.query,
    noInstr: aRight - A.instructions,
    oneExample: promptTokens(aSizes, 1),
  };

  // Extra exam problem: the help-desk budget.
  const Z = D.examples.design;
  const zSizes = { instructions: Z.instructions, example: Z.example, query: Z.query };
  const dzZero = promptTokens(zSizes, 0);
  const dzFew = promptTokens(zSizes, Z.count);
  const dzRoom = Z.window - Z.instructions - Z.query - Z.reserve;
  const dz = {
    instr: Z.instructions,
    example: Z.example,
    query: Z.query,
    window: Z.window,
    reserve: Z.reserve,
    count: Z.count,
    zero: dzZero,
    few: dzFew,
    ratio: dzFew / dzZero,
    room: dzRoom,
    fit: maxExamples({ window: Z.window, ...zSizes, reserve: Z.reserve }),
    tokenPair: [dzZero, dzFew],
  };

  const raw = {
    instr,
    example,
    query,
    window,
    reserve,
    k,
    zero,
    few,
    ratio: few / zero,
    extra: few - zero,
    afterExamples: instr + k * example,
    budget: window - reserve,
    room,
    fit,
    fitMore: fit + 1,
    usedFull: promptTokens(sizes, fit) + reserve,
    overFull: promptTokens(sizes, fit + 1) + reserve,
    left: room - fit * example,
    tokenPair: [zero, few],
    p0: byK[0].probs,
    p2: byK[2].probs,
    p4: byK[k].probs,
    // Size of the move from zero-shot to k examples, per class (direction in s).
    shift: { neg: Math.abs(byK[k].probs[2] - byK[0].probs[2]), ramb: Math.abs(byK[k].probs[3] - byK[0].probs[3]) },
    byK: byK.map((b) => ({ n: b.n, total: b.total, ratio: b.total / zero, extra: b.total - zero, probs: b.probs, top: b.top })),
    bal: D.balance,
    alt,
    dz,
    dzTokenPair: dz.tokenPair,
    dzRatio: dz.ratio,
    dzFit: dz.fit,
  };

  const s = {
    classes: [...PROMPT_CLASSES],
    query: q,
    negDir: byK[k].probs[2] >= byK[0].probs[2] ? "up" : "down",
    rambDir: byK[k].probs[3] >= byK[0].probs[3] ? "up" : "down",
    fitExact: (room / example).toFixed(2),
    dzFitExact: (dzRoom / Z.example).toFixed(2),
    dzLabels: [...Z.labels],
  };

  // Right + three slips, ascending. Text option/why order = this key order.
  const keyed = { oneExample: alt.oneExample, noInstr: alt.noInstr, noQuery: alt.noQuery, right: alt.right };

  return {
    values: {
      ...raw,
      s,
      f: fmtTree(raw),
      // Slider figure: segments per k, kept out of the number tree (text + tokens).
      stacks: byK.map((b) => b.segments),
    },
    compute: {
      input: { ...A },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { instructions: "instruction tokens", example: "tokens per example", query: "query tokens", count: "number of examples" },
    },
  };
}
