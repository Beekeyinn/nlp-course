// 6.1.4 bind: raw numbers top level, 4-dp strings in values.f, words in values.s. Every number from js/core.
// Token sizes are authored data.budget; totals from promptTokens/maxExamples; toy probs from promptLogits.
import { maxExamples, promptTokens } from "../../../js/core/genai.js";
import { DEMO_REVIEWS, PROMPT_CLASSES, buildPrompt, promptLogits } from "../../../js/core/lm.js";
import { fmtTree } from "./fmt-tree.js";

export function bind(subject) {
  const D = subject.data;
  const { window, instructions: instr, query, reserve, example } = D.budget;
  const sizes = { instructions: instr, example, query };
  const q = D.toy.query;
  const demos = D.toy.demos;
  const k = demos.length;
  if (k > DEMO_REVIEWS.length) throw new Error(`u6-1-4: ${k} toy examples, only ${DEMO_REVIEWS.length} exist`);

  // Prompt for n examples: stack segments (text from buildPrompt, tokens from data), total, toy probs.
  const byK = Array.from({ length: k + 1 }, (_, n) => {
    const d = demos.slice(0, n);
    const lines = buildPrompt(q, { demos: d }).split("\n");
    const segments = [
      { role: "instruction", text: lines[0], tokens: instr },
      ...d.map((_, i) => ({ role: "example", text: `${lines[1 + 2 * i]}\n${lines[2 + 2 * i]}`, tokens: example })),
      { role: "query", text: lines.slice(-2).join("\n"), tokens: query },
    ];
    const total = promptTokens(sizes, n);
    if (segments.reduce((a, s) => a + s.tokens, 0) !== total) throw new Error(`u6-1-4: stack for ${n} examples does not add up to ${total}`);
    const { probs } = promptLogits(q, { demos: d });
    return { n, total, segments, probs, top: probs.indexOf(Math.max(...probs)) };
  });

  // Window slider: one row per window size, with the largest fit and the spare room.
  const W = D.windows;
  const wins = [];
  for (let w = W.min; w <= W.max; w += W.step) {
    const fitW = maxExamples({ window: w, ...sizes, reserve });
    wins.push({ window: w, room: Math.max(0, w - instr - query - reserve), fit: fitW });
  }
  // Grid: for n examples and a window, tokens used with the reserve and the spare (negative = over).
  const grid = byK.map((b) => wins.map((r) => ({ used: b.total + reserve, spare: r.window - (b.total + reserve) })));

  const zero = promptTokens(sizes, 0);
  const few = promptTokens(sizes, k);
  const room = window - instr - query - reserve;
  const fit = maxExamples({ window, ...sizes, reserve });
  const used = fit * example;
  const calls = D.calls;

  // Compute question: a fixed alternative input, with the slip behind each wrong option.
  const A = D.examples.compute;
  const aSizes = { instructions: A.instructions, example: A.example, query: A.query };
  const aRoom = A.window - A.instructions - A.query - A.reserve;
  const aRight = maxExamples({ window: A.window, ...aSizes, reserve: A.reserve });
  const noReserve = maxExamples({ window: A.window, ...aSizes, reserve: 0 });
  const roundUp = aRight + 1;
  const alt = {
    right: aRight,
    noReserve,
    roundUp,
    roundUpUsed: promptTokens(aSizes, roundUp) + A.reserve,
    wholeWindow: Math.floor(A.window / A.example),
  };

  const raw = {
    window,
    instr,
    query,
    reserve,
    example,
    k,
    zero,
    few,
    extra: few - zero,
    exTotal: k * example,
    room,
    fit,
    used,
    left: room - used,
    calls,
    callsExtra: calls * (few - zero),
    p0: byK[0].probs,
    p4: byK[k].probs,
    // Size of the move from no examples to k examples, per class (direction in s).
    shift: { neg: Math.abs(byK[k].probs[2] - byK[0].probs[2]), ramb: Math.abs(byK[k].probs[3] - byK[0].probs[3]) },
    byK: byK.map((b) => ({ n: b.n, total: b.total, probs: b.probs, top: b.top })),
    wins,
    grid,
    alt,
  };

  const s = {
    classes: [...PROMPT_CLASSES],
    query: q,
    negDir: byK[k].probs[2] >= byK[0].probs[2] ? "up" : "down",
    rambDir: byK[k].probs[3] >= byK[0].probs[3] ? "up" : "down",
    fitExact: (room / example).toFixed(2),
    altExact: (aRoom / A.example).toFixed(2),
    demoLabels: demos.map((c) => PROMPT_CLASSES[c]).join(", "),
  };

  // Text option/why order = this key order; the right option sits third.
  const keyed = { noReserve: alt.noReserve, wholeWindow: alt.wholeWindow, right: alt.right, roundUp: alt.roundUp };

  return {
    values: {
      ...raw,
      s,
      f: fmtTree({ ...raw, wins: undefined, grid: undefined }),
      // Slider figure: segments per example count, kept out of the number tree (text + tokens).
      stacks: byK.map((b) => b.segments),
    },
    compute: {
      input: { ...A },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { window: "window tokens", instructions: "instruction tokens", example: "tokens per example", query: "query tokens", reserve: "answer tokens kept free" },
    },
  };
}
