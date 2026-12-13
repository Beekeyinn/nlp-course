// Unit 6 page helpers: number formats, chip and bar shorthands, the Exam part and the Trainer built from the text files.
// Unit 1's kit.js (theoryPart, stepPart, int, plain) is imported by the pages; this file only adds what Unit 6 needs.
import { card } from "../../modules/foundation-rag/exam.js";
import { problems } from "../../modules/foundation-rag/problems.js";
import { esc } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { examItem } from "../u1/parts.js";

export const f2 = (x) => fmt(x, 2);
export const f4 = (x) => fmt(x, 4);
/** 3846 -> "3,846". */
export const grp = (x) => (Number.isFinite(x) ? Math.round(x).toLocaleString("en-US") : "—");
/** 0.6 -> "60%". */
export const pct = (x, d = 0) => (Number.isFinite(x) ? `${(100 * x).toFixed(d)}%` : "—");
/** Bytes -> "28.6 GiB" or "610 MiB". */
export const bytes = (n) => (n >= 2 ** 30 ? `${(n / 2 ** 30).toFixed(1)} GiB` : `${Math.round(n / 2 ** 20)} MiB`);

/** Chip for rows.js: t = text, sub = small label, hue = data-hue (u6.css), cls = status class, id = identity across states. */
export const chip = (t, sub, hue, cls, id) => ({ t, sub, hue, cls, id });

/** Bar for rows.js. With a custom `text` the number does not tick (the tween would drop the extra words). */
export const bar = (label, value, max, { id, text, fmt: f = f4 } = {}) => ({ id: id ?? label, label, value, max, text: text ?? f(value), fmt: text ? undefined : f });

/** Colour keys: colour never stands alone, each swatch has its word. */
export const PROMPT_LEGEND = [
  { t: "instruction", hue: "instr" },
  { t: "example", hue: "demo" },
  { t: "query", hue: "query" },
  { t: "output", hue: "out" },
  { t: "evidence", hue: "ctx" },
];
export const STATUS_LEGEND = [
  { t: "kept or supported", cls: "is-win" },
  { t: "wrong or unsupported", cls: "is-miss" },
  { t: "not used", cls: "is-off" },
];

/** Mount a subject page: the shared scope classes, then the shell scaffold. */
export function mountU6(root, ctx, subject, idea, parts) {
  root.classList.add("prep", "u6");
  return ctx.subject(root, { idea, parts });
}

const oldProblem = (id) => {
  const p = problems.find((x) => x.id === id);
  if (!p) throw new Error(`u6: no old exam problem "${id}"`);
  return p;
};

/**
 * Exam part from the text file. checks[item][part] = () => { label?, expected, steps? } gives that part the live checker; every part keeps a closed key.
 * cards = ids of old foundation-rag problems, offered under "Practise with your own numbers" (editable givens, live key).
 */
export const examSection = (subject, { checks = {}, cards = [] } = {}) => ({
  id: "exam",
  render(el, ctx) {
    // title + marks come from the text file; the shared card prints them once and folds problems 2+
    subject.exam.forEach((it, i) => examItem(ctx, el, { title: it.title, marks: it.marks, prompt: it.prompt, parts: it.parts.map((p, j) => ({ ...p, check: checks[i]?.[j]?.() })) }));
    if (cards.length) {
      const body = ctx.sections.collapsible(el, "Practise with your own numbers");
      cards.forEach((id) => card(body, { ctx }, oldProblem(id)));
    }
  },
});

// "... Marks: 1 for X, 1 for Y." at the end of a model answer is the marking scheme: it goes to the "Earned by" column
const SCHEME = /\s*Marks?:\s*([^]*)$/;

/** Trainer part arguments from the text file: question, model answer parts (text and marking scheme split), mistakes. All plain text, escaped. */
export const trainerOf = (subject) => ({
  prompt: subject.trainer.question,
  modelAnswer: subject.trainer.parts.map((p) => {
    const m = SCHEME.exec(p.answer);
    return { part: p.name, marks: p.marks, text: esc(m ? p.answer.slice(0, m.index) : p.answer), earn: esc(m ? m[1] : "") };
  }),
  mistakes: subject.trainer.mistakes.map(esc),
});
