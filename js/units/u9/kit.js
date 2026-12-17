// Unit 9 page helpers: Unit 1 kit re-exported, exam items with live parts, trainer from the text file.
import { esc, h } from "../../ui/dom.js";
import { examPart } from "../u1/kit.js";
import { examItem } from "../u7/parts.js";
import { oldExam } from "./parts.js";

export { join, mountSubject, stepPart, theoryPart } from "../u1/kit.js";

/** Exam part from the text file. live[i][j] = () => ({ answer?, check? }) replaces part j of item i with a number built from js/core. */
export const examFrom = (subject, live = {}) =>
  examPart(...oldExam(subject).map((item, i) => (el, ctx) => examItem(ctx, el, { ...item, parts: item.parts.map((p, j) => ({ ...p, ...live[i]?.[j]?.() })) })));

/** Trainer part from subject.trainer. live[k] = () => string replaces the answer text of part k. Strings go to an html sink: escaped. */
export const trainerFrom = (subject, live = {}) => ({
  id: "trainer",
  render(el, ctx) {
    const t = subject.trainer;
    el.append(h("p", { class: "q-text" }, t.question));
    const modelAnswer = t.parts.map((p, k) => ({ part: p.name, marks: p.marks, text: esc(live[k]?.() ?? p.answer), tex: p.formula, inWords: p.inWords, earn: esc(p.earn) }));
    ctx.track(ctx.sections.answerTrainer(el, { modelAnswer, mistakes: t.mistakes.map(esc), minutes: 18 }).destroy);
  },
});

/** "[2, 1]" */
export const vec = (v) => `[${v.join(", ")}]`;
