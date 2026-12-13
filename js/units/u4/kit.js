// Unit 4 page helpers: bind text numbers to js/core, then build the shared parts from the text files.
import { esc, h } from "../../ui/dom.js";
import { examItem } from "../u1/parts.js";
import { steppedFigure } from "../u1/figures/rows.js";
import { examPart, mountSubject, stepPart, theoryPart } from "../u1/kit.js";
import { bindDeep, mapStrings } from "./bind.js";

export { examPart, mountSubject, stepPart, theoryPart };

/** Subject with every output number bound (theory, exam, trainer, step captions). */
export function bindSubject(subject, map, rewrite = null) {
  const b = (v) => (v === undefined ? v : rewrite ? mapStrings(bindDeep(v, map), rewrite) : bindDeep(v, map));
  return { ...subject, theory: b(subject.theory), exam: b(subject.exam), trainer: b(subject.trainer), data: { ...subject.data, steps: b(subject.data.steps) } };
}

const nice = (name) => (/^[A-Z]+$/.test(name) ? name : name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase());

/**
 * Stepper steps from the text file: values name -> computed value (expand[name](value, c) may return several labelled values),
 * picture(i) -> { rows, legend?, note? } for the figure above the stepper.
 */
export function stepsOf(S, c, picture, { expand = {}, labels = {} } = {}) {
  return S.data.steps.map((st, i) => {
    const values = {};
    for (const n of st.values ?? []) Object.assign(values, expand[n] ? expand[n](c[n], c, i) : { [labels[n] ?? nice(n)]: c[n] });
    return { label: st.label, caption: st.caption, latex: st.latex, values, highlight: Object.keys(values), ...picture(i) };
  });
}

/** Step part: figure over the stepper, one label-only beat per step. */
export const stepsPart = (steps) => stepPart("step", steppedFigure(() => steps), steps);

/** Exam part: old problem cards for live practice (closed <details>, so theory and exam parts stay in proportion), then the text file's exam items with closed answer keys. checks["item.part"] = { label, expected, steps } adds a live checker. */
export function examSection(S, { cards = [], checks = {} } = {}) {
  return {
    id: "exam",
    render(el, ctx) {
      S.exam.forEach((item, i) => examItem(ctx, el, { prompt: item.prompt, parts: item.parts.map((p, k) => ({ ...p, check: checks[`${i}.${k}`] })) }));
      if (!cards.length) return;
      const box = ctx.sections.collapsible(el, "Practise with your own numbers");
      cards.forEach((build) => build(box, ctx));
    },
  };
}

/** Old problem card by id: build(box, ctx). */
export const oldCard = (card, problems, id) => (box, ctx) => {
  const p = problems.find((x) => x.id === id);
  if (!p) throw new Error(`u4: no old problem "${id}"`);
  card(box, { ctx }, p);
};

/** Trainer part from the text file: question, model answer by part, marking scheme, 18-minute timer. Text is escaped. */
export function trainerFrom(S) {
  const t = S.trainer;
  return {
    id: "trainer",
    render(el, ctx) {
      el.append(h("p", { class: "q-text" }, t.question));
      const tr = ctx.sections.answerTrainer(el, {
        modelAnswer: t.parts.map((p) => ({ part: p.name, marks: p.marks, text: esc(p.answer), tex: p.tex, inWords: p.inWords, earn: esc(p.earn) })),
        mistakes: t.mistakes.map(esc),
        minutes: 18,
      });
      ctx.track(tr.destroy);
    },
  };
}
