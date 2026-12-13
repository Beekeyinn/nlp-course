// Page helpers for Unit 3: the Unit 1 kit, number text, text-file binding, exam and trainer parts with live answers.
import { esc } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { steppedFigure } from "../u1/figures/rows.js";
import { examPart, stepPart } from "../u1/kit.js";
import { examItem, trainerPart } from "../u1/parts.js";
import { sceneDraw } from "./figures/scene.js";
import { bindDeep } from "./bind.js";

export { examPart, int, join, plain, stepPart, text, theoryPart } from "../u1/kit.js";
export { examItem, trainerPart } from "../u1/parts.js";

export const f4 = (x) => fmt(x, 4);
export const f2 = (x) => fmt(x, 2);
/** 10000 -> "10,000" */
export const thou = (n) => n.toLocaleString("en-US");

/** Subject page on the shell. prep + lstm scope the shared chip, bar, table and cell styles. */
export function mountU3(root, ctx, subject, idea, parts) {
  root.classList.add("prep", "lstm", "u3");
  return ctx.subject(root, { idea, parts });
}

/** Subject with every printed number bound to its js/core value (theory, exam, trainer). map: ./maps.js. */
export const bindSubject = (subject, map) => ({ ...subject, theory: bindDeep(subject.theory, map), exam: bindDeep(subject.exam, map), trainer: bindDeep(subject.trainer, map) });

/** Exam builder for one text-file item. answers[i]: live-number string for part i; checks[i]: { label, expected, steps } adds the numeric checker.
 *  Numbering and collapsing (problems 2+ closed) come from the shared examItem; the item number is the position inside el. */
export const examFrom = (item, answers = {}, checks = {}) => (el, ctx) =>
  examItem(ctx, el, { prompt: item.prompt, parts: item.parts.map((p, i) => ({ ...p, answer: answers[i] ?? p.answer, check: checks[i] ?? null })) });

/** Exam part over every text-file item. checks[item][part] = { label, expected, steps } adds a live checker to that part. */
export const examAll = (S, checks = {}) => examPart(...S.exam.map((it, i) => examFrom(it, {}, checks[i])));

/** Trainer part from the text file's { question, parts: [{ name, marks, answer }], mistakes }. Text goes into html sinks, so it is escaped here. */
export const trainerOf = (S) =>
  trainerPart({
    prompt: S.trainer.question,
    modelAnswer: S.trainer.parts.map((p) => ({ part: p.name, marks: p.marks, text: esc(p.answer), earn: esc(p.answer.split(/(?<=\.)\s/)[0]) })),
    mistakes: S.trainer.mistakes.map(esc),
  });

/** Stepper part over a figure whose steps carry a scene: one beat per step (label only; the caption stays in the figure). */
export const sceneStepPart = (steps) => stepPart("step", steppedFigure(() => steps, sceneDraw), steps);

/** Stepper part over a figure whose steps carry rows. */
export const rowsStepPart = (steps) => stepPart("step", steppedFigure(() => steps), steps);

/** A numeric checker spec with the working shown step by step. */
export const check = (label, expected, steps = []) => ({ label, expected, steps });
