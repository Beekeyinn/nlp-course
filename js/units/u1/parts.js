// Exam and Trainer parts for Unit 1 pages: old problem cards and trainers reused, new exam items built from the text data.
import { h } from "../../ui/dom.js";
import { card } from "../../modules/preprocessing/exam.js";
import { problems } from "../../modules/preprocessing/problems.js";

const byId = (id) => {
  const p = problems.find((x) => x.id === id);
  if (!p) throw new Error(`u1: no exam problem "${id}"`);
  return p;
};

/** Exam part from old problem ids: editable givens, live answer key, reveal-next-step checkers. */
export const examCards = (ids) => ({ id: "exam", render: (el, ctx) => ids.forEach((id) => card(el, { ctx }, byId(id))) });

/** Trainer part from { prompt?, modelAnswer, mistakes }: the question, then answer tabs, marking scheme and the 18-minute timer. */
export const trainerPart = ({ prompt, modelAnswer, mistakes }) => ({
  id: "trainer",
  render(el, ctx) {
    if (prompt) el.append(h("p", { class: "q-text" }, prompt));
    const t = ctx.sections.answerTrainer(el, { modelAnswer, mistakes, minutes: 18 });
    ctx.track(t.destroy);
  },
});

const plural = (n) => `${n} mark${n === 1 ? "" : "s"}`;
const TAIL_MARKS = /\s*\((\d+)\s*marks?\)\.?\s*$/i;

/** Card heading from the prompt: first sentence or clause, under ~60 chars, cut at a word (prefer a comma), no ellipsis, no trailing punctuation. */
function titleOf(text) {
  const first = text.split(/(?<=[.?!:])\s/)[0].replace(/[.:?!]+$/, "");
  if (first.length <= 60) return first;
  let cut = first.slice(0, 61).replace(/\s+\S*$/, "");
  const comma = cut.lastIndexOf(",");
  if (comma > 24) cut = cut.slice(0, comma);
  return cut.replace(/[\s,;:\u2013\u2014-]+$/, "");
}

/**
 * One exam item: heading "Problem N . title" + ONE marks pill, then the prompt and the parts. Shared by Units 1 and 3 to 9.
 * parts: [{ ask, marks, answer, check?: { label?, expected, tol?, steps? } }]. A numeric part gets the live checker, every part a closed key.
 * Options: title (else derived from prompt); marks (else trailing "(N marks)" in prompt, else sum of parts); number=true prefixes "Problem N" where
 * N = position among the exam items already in el, so pages that call examItem repeatedly are numbered without bookkeeping;
 * collapseFrom=2 puts problems N >= collapseFrom in a closed details.collapsible (heading + pill in the summary) so the exam does not dwarf the theory.
 * Plain text only: ask/answer/prompt go in as text nodes.
 */
export function examItem(ctx, el, { title, prompt, parts, marks, number = true, collapseFrom = 2 }) {
  const m = prompt.match(TAIL_MARKS);
  const text = m ? prompt.slice(0, m.index).trim() : prompt;
  const total = marks ?? (m ? Number(m[1]) : parts.reduce((n, p) => n + (p.marks || 0), 0));
  const n = el.querySelectorAll(":scope > .exam-item").length + 1;
  const name = title ?? titleOf(text);
  const label = number ? `Problem ${n} \u00b7 ${name}` : name;
  const pill = h("span", { class: "marks" }, plural(total));
  const box = h("div", { class: "u1-exam" }, h("p", { class: "q-text" }, text));
  parts.forEach((p, i) => {
    const part = h("div", { class: "u1-q" }, h("p", { class: "q-text" }, h("strong", {}, `Part ${i + 1}, ${plural(p.marks)}. `), p.ask));
    box.append(part);
    if (p.check) ctx.sections.checker(part, { label: p.check.label ?? "Your answer", expected: p.check.expected, tol: p.check.tol, steps: p.check.steps ?? [] });
    ctx.sections.answerKey(part, { title: `Show the answer to part ${i + 1}`, hint: "Write your own answer first." }).body.append(h("p", {}, p.answer));
  });
  if (number && n >= collapseFrom) {
    // collapsed: the summary carries the one heading and the one pill; pagenav reads details.collapsible > summary
    el.append(h("details", { class: "collapsible problem exam-item" }, h("summary", { class: "exam-sum" }, h("h3", { class: "exam-h" }, label), pill), box));
    return;
  }
  // open: figure > h3 is what pagenav reads; the pill sits under it
  const body = ctx.sections.visual(el, "problem", { title: label });
  body.parentElement.classList.add("problem", "exam-item");
  box.prepend(h("p", { class: "q-meta" }, pill));
  body.append(box);
}
