// Unit 8 page helpers: exam and trainer parts built from the text file with live overrides. Rest comes from the Unit 1 kit.
import { esc, h } from "../../ui/dom.js";
import { examItem } from "../u1/parts.js";
export { examPart, mountSubject, stepPart, theoryPart } from "../u1/kit.js";

const pick = (v, fallback) => (typeof v === "function" ? v() : (v ?? fallback));

/**
 * Exam builder from the subject's exam list. over[i][j] = { answer?, check? } replaces part j of item i ({} keeps the text file's).
 * The shared examItem numbers the problems, prints marks once and closes problems 2+.
 */
export const examFrom = (subject, over = []) => (el, ctx) =>
  subject.exam.filter((it) => !it.reactOnly).forEach((it, i) => examItem(ctx, el, { prompt: it.prompt, parts: it.parts.map((p, j) => ({ ...p, ...over[i]?.[j] })) }));

/** Trainer part from a text-file trainer { question, parts: [{ name, marks, answer, earn, formula?, inWords? }], mistakes }. live[j] = string | () => string replaces part j's answer. All text is escaped: the trainer draws it as HTML. */
export const trainerFrom = (trainer, live = {}) => ({
  id: "trainer",
  render(el, ctx) {
    el.append(h("p", { class: "q-text" }, trainer.question));
    const modelAnswer = trainer.parts.map((p, j) => ({ part: p.name, marks: p.marks, text: esc(pick(live[j], p.answer)), tex: p.formula, inWords: p.inWords, earn: esc(p.earn) }));
    ctx.track(ctx.sections.answerTrainer(el, { modelAnswer, mistakes: trainer.mistakes.map(esc), minutes: 18 }).destroy);
  },
});

/** A trainer authored as { prompt, parts: [{ part, marks, text, tex?, inWords?, earn }], mistakes } (heat.js) -> the text-file shape. */
export const asTrainer = (t) => ({ question: t.prompt, parts: t.parts.map((p) => ({ name: p.part, marks: p.marks, answer: p.text, earn: p.earn, formula: p.tex, inWords: p.inWords })), mistakes: t.mistakes });
