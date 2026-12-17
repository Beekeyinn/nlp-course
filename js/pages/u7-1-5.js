// 7.1.5 Dialogue systems: task-oriented pipeline, slot accuracy against joint goal accuracy, LLM assistants.
import { dialogFacts, dialogFigure } from "../units/u7/figures/apps.js";
import { int, join, mountSubject, plain } from "../units/u1/kit.js";
import { legacyTheory } from "../units/u6/kit.js";
import { oldTheory } from "../units/u7/parts.js";
import { subject } from "../units/u7/text/u7-1-5.js";

export const css = true;

export function mount(root, ctx) {
  const f = dialogFacts();
  const points = {
    2: () => ["Slot accuracy is the fraction of slot values predicted correctly.", "Joint goal accuracy is the fraction of turns where every slot is correct.", `With ${int(f.slots)} slots and ${int(f.turns)} turns, if ${join(f.correctPerTurn.map(int))} slots are correct, slot accuracy = ${int(f.right)}/${int(f.turns * f.slots)} = ${plain(f.slot)}.`, `Joint goal accuracy = ${int(f.full)}/${int(f.turns)} = ${plain(f.joint)}.`],
  };
  const pitfalls = { 2: { 0: () => `One wrong slot ruins the whole turn, so it is always at most the slot accuracy: ${plain(f.joint)} against ${plain(f.slot)} here.` } };
  mountSubject(root, ctx, subject, "A dialogue system talks with a user. Task-oriented systems fill slots for a goal and are scored by slot and joint goal accuracy; language-model assistants chat openly and need tools and guardrails.", [
    legacyTheory(oldTheory(subject), dialogFigure, { points, pitfalls }),
  ]);
}
