// Unit 5 page helpers: grouped numbers, exam item with tolerance, mount with the u5 scope. Rest comes from the Unit 1 kit.
import { h } from "../../ui/dom.js";
import { examPart, join, mountSubject, theoryPart } from "../u1/kit.js";

export { examPart, join, theoryPart };
export { examItem } from "../u1/parts.js"; // shared card: one heading, one marks pill, problems 2+ collapsed

/** 2359296 -> "2,359,296" (fixed locale, so Node and browser agree). */
export const n = (x) => (Number.isFinite(x) ? Math.round(x).toLocaleString("en-US") : "not defined");

/** 0.390625 -> "0.3906%" */
export const pct = (x, d = 4) => `${(100 * x).toFixed(d)}%`;

/** 5.88e21 -> "5.88 × 10^21" */
export const sci = (x, d = 2) => {
  const [m, e] = x.toExponential(d).split("e");
  return `${m} × 10^${Number(e)}`;
};

/** 0.62 -> "62%" */
export const pc = (p) => `${Math.round(100 * p)}%`;

/** Millions with one decimal: 123532032 -> "123.5 million". */
export const million = (x) => `${(x / 1e6).toFixed(1)} million`;

/** Subject copy whose theory item i has its formula replaced (a formula that holds numbers is built from js/core). */
export const withFormula = (subject, byIndex) => ({ ...subject, theory: subject.theory.map((it, i) => (byIndex[i] ? { ...it, formula: byIndex[i] } : it)) });

/** Trainer part: the question, then answer tabs, marking scheme and the 18-minute timer. answer = { modelAnswer, mistakes }. */
export const trainerPart = (prompt, answer) => ({
  id: "trainer",
  render(el, ctx) {
    el.append(h("p", { class: "q-text" }, prompt));
    ctx.track(ctx.sections.answerTrainer(el, { ...answer, minutes: 18 }).destroy);
  },
});

/** Mount a Unit 5 subject: u5 scopes the figure rules, prep shares the Unit 1 chip, bar and table rules. */
export function mountU5(root, ctx, subject, idea, parts, { frag = false } = {}) {
  root.classList.add("u5");
  if (frag) root.classList.add("frag");
  return mountSubject(root, ctx, subject, idea, parts);
}
