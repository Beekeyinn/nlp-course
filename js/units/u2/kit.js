// Shared helpers for Unit 2 pages: Unit 1 kit re-exported, theory filter, data-flow builders, text-file exam/trainer parts.
import { esc, h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { dataflowFigure } from "../../ui/pane.js";
import { cappedInput, CAP_HINT } from "../../modules/tfidf-ngrams/lists.js";
import { card as tfCard } from "../../modules/tfidf-ngrams/exam.js";
import { problems as tfProblems } from "../../modules/tfidf-ngrams/problems.js";
import { card as emCard } from "../../modules/embeddings/exam.js";
import { problems as emProblems } from "../../modules/embeddings/problems.js";
import { examItem, trainerPart } from "../u1/parts.js";
import { stepPart, theoryBeats } from "../u1/kit.js";

export * from "../u1/kit.js";
export { examItem, trainerPart };

export const f4 = (x) => fmt(x, 4);
export const f2 = (x) => fmt(x, 2);

/** Theory items of a subject without its "Data flow:" beat (that beat becomes the Data flow part). */
export const theoryItems = (subject) => subject.theory.filter((t) => !t.label.startsWith("Data flow"));

/** Theory part over the filtered items (no Data flow item). Every override key (points, pitfalls, inWords, steps) is the index in that filtered list, not in subject.theory. */
export const theoryOf = (subject, figure, opts) => ({ id: "theory", figure, beats: theoryBeats(theoryItems(subject), opts) });

/** points overrides from per-bullet edits: edits[i][b] = () => string replaces bullet b of filtered theory item i; other bullets keep the text file's words. */
export const bullets = (subject, edits) =>
  Object.fromEntries(Object.entries(edits).map(([i, by]) => [i, () => theoryItems(subject)[i].points.map((t, b) => (by[b] ? by[b]() : t))]));

/** Data flow part: typed inputs over a data-flow figure, one beat per step. def(texts) -> { boxes, edges, steps }; labels[i] names step i; bodies[i] is its one-line procedural body. */
export const flowPart = (inputs, def, labels, bodies = []) =>
  stepPart("dataflow", flowWithInputs(inputs, def), def(inputs.map((i) => i.value)).steps.map((s, i) => ({ ...s, body: bodies[i] })), (_, i) => labels[i]);

/** The "Data flow:" item of a subject's theory, or undefined. */
export const flowItem = (subject) => subject.theory.find((t) => t.label.startsWith("Data flow"));

/** Exam builder: old problem cards by id (tfidf-ngrams or embeddings pool). Editable givens, live key, reveal-step checkers. */
export const oldCards = (...ids) => (el, ctx) =>
  ids.forEach((id) => {
    const t = tfProblems.find((x) => x.id === id);
    const e = emProblems.find((x) => x.id === id);
    if (!t && !e) throw new Error(`u2: no exam problem "${id}"`);
    (t ? tfCard : emCard)(el, { ctx }, t ?? e);
  });

/** Exam builder: one text-file exam item with live numeric checks. checks[i] = { label?, expected, steps? } for part i; answers[i] overrides the part's key text. */
export const textItem = (item, checks = {}, answers = {}) => (el, ctx) =>
  examItem(ctx, el, { prompt: item.prompt, parts: item.parts.map((p, i) => ({ ...p, answer: answers[i] ?? p.answer, check: checks[i] ?? null })) });

/** Trainer part from a text-file trainer. live[name] replaces that part's answer text (numbers computed at render). The trainer draws answers, marking notes and mistakes as HTML, so every string is escaped here (text carries <s> and </s>). */
export const textTrainer = (t, live = {}) =>
  trainerPart({
    prompt: t.question,
    modelAnswer: t.parts.map((p) => ({ part: p.name, marks: p.marks, text: esc(live[p.name] ?? p.answer), earn: esc(p.earn) })),
    mistakes: t.mistakes.map(esc),
  });

// ---- data-flow helpers (same box grid as the old modules: 260 units between columns) ----
export const B = (id, label, col, row, math, colorVar = null) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar, math });
export const E = (from, to, shape, extra = {}) => ({ from, to, shape, ...extra });
export const M = (tex, inWords, values) => ({ tex, inWords, values });
export const pk = (edge, label, colorVar = null, shape) => ({ edge, label, colorVar, shape });
export const shape = (...d) => `[${d.join(", ")}]`;

/**
 * Data-flow figure with text inputs above it. def(texts) -> { boxes, edges, steps } (steps an array); editing an input rebuilds the def.
 * inputs: [{ label, value }]. The def is a function of the texts, so every number in it is computed from js/core.
 */
export const flowWithInputs = (inputs, def) => (host, api) => {
  const texts = inputs.map((i) => i.value);
  const root = h("div");
  let fig = null;
  const fields = inputs.map((inp, i) =>
    h("label", { class: "fld fld-grow" }, h("span", { class: "fld-l" }, inp.label), cappedInput(inp.value, inp.label, (v) => {
      texts[i] = v;
      fig?.controller.update({ texts: texts.slice() });
    })),
  );
  host.append(h("div", { class: "ctl-row" }, ...fields, h("p", { class: "fld-note" }, CAP_HINT)), root);
  const d = def(texts);
  // geometry is fixed; box maths, edge shapes and steps re-derive from the state, so an edit reaches every panel
  const live = (s) => def(s.texts);
  const boxes = d.boxes.map((b, i) => ({ ...b, math: (s) => live(s).boxes[i].math(s) }));
  const edges = d.edges.map((e, i) => ({ ...e, shape: (s) => live(s).edges[i].shape(s) }));
  fig = dataflowFigure({ boxes, edges, steps: (s) => live(s).steps, state: { texts: texts.slice() } })(root, api);
  return { ...fig, destroy: () => (fig.destroy(), root.remove()) };
};
