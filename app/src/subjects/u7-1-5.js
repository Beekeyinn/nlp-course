// 7.1.5 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level,
// display strings under values.f (4 dp), values.n (trimmed) and values.m (text). Every number comes from js/core.
import { jointGoalAccuracy, slotAccuracy, sum } from "../../../js/core/applications.js";
import { fmtTree } from "./fmt-tree.js";

// Plain number: trailing zeros trimmed, so 0.75 prints as 0.75 and 0.9167 stays at 4 dp.
const plain = (x) => String(+x.toFixed(4));

const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} and ${a.at(-1)}` : a.join(""));
const vec = (a) => `[${a.join(", ")}]`;

// Scores of one grid of per-turn right-slot counts.
function score(correct, slots) {
  const right = sum(correct);
  const cells = correct.length * slots;
  const full = correct.filter((c) => c === slots).length;
  return {
    turns: correct.length,
    right,
    cells,
    wrong: cells - right,
    full,
    slot: slotAccuracy(correct, slots),
    joint: jointGoalAccuracy(correct, slots),
    mean: right / correct.length,
    error: (cells - right) / cells,
  };
}

export function bind(subject) {
  const D = subject.data;
  const { slots, correctPerTurn: correct } = D.turns;
  const dialog = D.dialog;
  if (dialog.slots.length !== slots) throw new Error(`u7-1-5: dialog has ${dialog.slots.length} slots, turns say ${slots}`);
  if (correct.some((c) => !Number.isInteger(c) || c < 0 || c > slots)) throw new Error("u7-1-5: every turn must have 0 to slots right");

  // The worked steps and the See-it Evaluation box name the four turns of the worked example.
  if (correct.length !== 4) throw new Error(`u7-1-5: the worked steps name four turns, data.turns has ${correct.length}`);
  const ALT = { slots: D.alt.slots, correct: D.alt.correctPerTurn };
  if (ALT.correct.some((c) => !Number.isInteger(c) || c < 0 || c > ALT.slots)) throw new Error("u7-1-5: every alternative turn must have 0 to slots right");

  const S = score(correct, slots);
  const A = score(ALT.correct, ALT.slots);
  const fullTurns = correct.flatMap((c, i) => (c === slots ? [i + 1] : []));
  // Illustrative arrangement: the right slots come first in each turn.
  const grid = correct.map((c) => dialog.slots.map((_, j) => j < c));

  // Compute question: slot accuracy of the alternative input and the mistake behind each wrong option.
  const keyed = { jointGoal: A.joint, right: A.slot, meanPerTurn: A.mean, errorRate: A.error };
  const alt = { slots: ALT.slots, correct: ALT.correct, turns: A.turns, right: A.right, wrong: A.wrong, cells: A.cells, slot: A.slot, joint: A.joint, mean: A.mean, error: A.error };

  const raw = {
    slots,
    correct,
    ...S,
    fullTurns,
    grid,
    slotNames: dialog.slots.map((s) => s.name),
    dialog,
    elizaYear: D.facts.elizaYear,
    alt,
  };

  const m = {
    fullTurns: list(fullTurns),
    rights: list(correct),
    slotPairs: dialog.slots.map((s) => `${s.name} = ${s.value}`).join(", "),
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), m },
    compute: {
      input: { slots: ALT.slots, correct: vec(ALT.correct) },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { slots: "slots per turn", correct: "slots right in each turn" },
    },
  };
}
