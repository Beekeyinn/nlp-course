// Shared page helpers for Unit 1: text-file items -> beats, live-number text, Exam and Trainer parts.
import { h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";

export const int = (x) => fmt(x, 0);

/** 0.6000 -> "0.6": a probability as written by hand. */
export const plain = (x, d = 4) => String(Number(fmt(x, d)));

/** "a, b and c" */
export const join = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : (xs[0] ?? "none"));

const para = (el, t) => el.append(h("p", {}, t));

import { stackQquad } from "../../shared/mathtext-core.js";
// Re-export: old imports and tests/ui/stackqquad.test.js keep working; code lives in the shared core.
export { stackQquad };

const pick = (v, fallback) => (typeof v === "function" ? v() : (v ?? fallback));

/** Theory items [{ label, points?, formula?, inWords?, pitfalls? }] -> beats. points = bullet strings (buildPart draws them).
 * steps[i] = figure state (default i). points[i], inWords[i] = string | () => string (points: string[] | () => string[]) override the item's own, for live numbers.
 * pitfalls[i][j] = string | () => string overrides the text of item i's pitfall j (lead kept). Overrides are read when the beat is built into the page, like the others at render.
 */
export function theoryBeats(items, { steps, points = {}, inWords = {}, pitfalls = {} } = {}) {
  for (const k of Object.keys(points)) if (!items[k]) console.warn(`theoryBeats: points[${k}] has no item`);
  for (const [i, o] of Object.entries(pitfalls)) for (const j of Object.keys(o ?? {})) if (!items[i]?.pitfalls?.[j]) console.warn(`theoryBeats: pitfalls[${i}][${j}] has no pitfall`);
  return items.map((it, i) => {
    return {
      label: it.label,
      step: steps ? steps[i] : i,
      get points() {
        return pick(points[i], it.points);
      },
      get pitfalls() {
        return it.pitfalls?.map((p, j) => ({ ...p, text: pick(pitfalls[i]?.[j], p.text) }));
      },
      render(el, ctx) {
        if (it.formula) ctx.katex.formula(el, stackQquad(it.formula), pick(inWords[i], it.inWords ?? "the formula above, read left to right."));
      },
    };
  });
}

/** Steps of a stepper or data flow -> beats; one per step. Label, then an optional one-line procedural body (step.body: string | (step) => string: what happens now, no theory). No body: no text block. The figure's own caption is not repeated. */
export const stepBeats = (steps, labelOf = (s, i) => s.label ?? `Step ${i + 1}`) =>
  steps.map((s, i) => {
    const body = typeof s.body === "function" ? s.body(s, i) : s.body;
    return { label: labelOf(s, i), step: i, pitfalls: s.pitfalls, render: body ? (el) => para(el, body) : undefined };
  });

/** Exam part: run each builder (el, ctx) in order inside the part's text column. */
export const examPart = (...builders) => ({ id: "exam", render: (el, ctx) => builders.forEach((b) => b(el, ctx)) });

/** A reveal-the-answer key: closed <details>, body filled by fill(body). */
export function keyed(ctx, el, { title = "Show the answer", hint = "Try it first, then open this.", fill }) {
  const k = ctx.sections.answerKey(el, { title, hint });
  fill(k.body);
  return k;
}

/** Plain paragraph into el (no HTML parsing). */
export const text = (el, t) => para(el, t);

/** Theory part: the subject's beats drive one figure. */
export const theoryPart = (subject, figure, opts) => ({ id: "theory", figure, beats: theoryBeats(subject.theory, opts) });

/** Part that steps a figure: one beat per step. */
export const stepPart = (id, figure, steps, labelOf) => ({ id, figure, beats: stepBeats(steps, labelOf) });

/** Mount a subject page on the shell. The prep class scopes the shared chip, table and trellis styles. */
export function mountSubject(root, ctx, subject, idea, parts) {
  root.classList.add("prep");
  return ctx.subject(root, { idea, parts });
}
