// Results phase: auto-marked numbers, self-marking rubrics against model answers, live score, weak topics, next steps.
import { EXAM, markQuestion, scorePaper, weakTopics } from "../../core/mockexam.js";
import { fmt } from "../../ui/format.js";
import { h, setText, uid } from "../../ui/dom.js";
import { button, checkField, scrollRegion, setDisabled } from "../../ui/forms.js";
import { key, paperLabel } from "./store.js";

const STATUS = { counted: "counted", "not-counted": `answered but not counted (best ${EXAM.attempt} count)`, skipped: "skipped" };
const NUM_NOTE = /\b(explain|describe|discuss|why|define|compare)\b/i;
const show = (x) => (typeof x === "number" ? String(+x.toFixed(4)) : String(x));
const memo = (fn) => {
  let v;
  return () => (v ??= fn());
};

/** Renders into panel; returns cleanup. */
export function renderResults(panel, S) {
  const { store, data, ctx, weights } = S;
  const s = store.get();
  const qs = s.paper.questions;
  // expected() can be costly (it re-runs core math); each question computes it once.
  const specs = qs.map((q) => {
    const sp = data.find(q.moduleId, q.problemId);
    return { ...sp, expected: memo(sp.expected) };
  });
  const responseOf = (q) => ({ skipped: Boolean(s.skipped[key(q)]), parts: s.answers[key(q)]?.parts ?? [], ticks: s.ticks[key(q)] ?? [] });
  const compute = () => {
    const marked = qs.map((q, i) => markQuestion(specs[i], responseOf(q), { max: q.marks }));
    const scored = scorePaper(s.paper, marked.map((m, i) => ({ skipped: Boolean(s.skipped[key(qs[i])]), earned: m.earned })));
    return { marked, scored, weak: weakTopics(scored, weights) };
  };

  // ---- summary ----
  const scoreN = h("output", { class: "mx-score-n", "data-output": "" });
  const scoreNote = h("p", { class: "mx-note", role: "status" });
  const weakList = h("ol", { class: "mx-weak" });
  const weakEmpty = h("p", { class: "mx-note", id: uid("mxw") });
  // aria-disabled, not disabled: the button keeps focus and its reason (weakEmpty) is read through aria-describedby.
  let weakIds = [];
  const retry = button("Retry weak topics", () => S.actions.retryWeak(weakIds), { primary: true });
  retry.setAttribute("aria-describedby", weakEmpty.id);
  const headers = [];

  // ---- per-question marking blocks ----
  const blocks = qs.map((q, i) => {
    const spec = specs[i];
    const k = key(q);
    const ticks = (s.ticks[k] ??= []);
    const marksOut = h("span", { class: "mx-q-marks", "data-output": "" });
    const stat = h("span", { class: "mx-q-stat" });
    headers.push({ marksOut, stat });
    const yours = s.answers[k]?.text?.trim();
    const body = h("div", { class: "mx-qres-body" });
    body.append(h("p", { class: "mx-qtext" }, [spec.prompt, spec.ask].filter(Boolean).join(" ")));
    if (spec.given.length) body.append(h("dl", { class: "mx-given" }, ...spec.given.map((g) => h("div", {}, h("dt", {}, g.name), h("dd", {}, g.multiline ? h("pre", {}, g.text) : g.text)))));
    const skipped = Boolean(s.skipped[k]);
    if (skipped) body.append(h("p", { class: "mx-note" }, "You skipped this question, so it earns nothing. Read the model answer to study it."));
    else if (spec.mode !== "numeric") body.append(h("div", { class: "mx-yours" }, h("h5", {}, "Your answer"), yours ? h("p", { class: "mx-yours-t" }, yours) : h("p", { class: "mx-hint" }, "You wrote nothing in the answer box.")));

    if (spec.parts.length) {
      const exp = spec.expected();
      const marked = skipped ? null : markQuestion(specs[i], responseOf(q), { max: q.marks }).numeric;
      body.append(
        scrollRegion(
          `Question ${q.n} numbers`,
          h(
            "table",
            { class: "mx-table" },
            h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Part"), h("th", { scope: "col" }, "Your numbers"), h("th", { scope: "col" }, "Answer key"), h("th", { scope: "col" }, "Result"))),
            h(
              "tbody",
              {},
              ...spec.parts.map((p, j) =>
                h(
                  "tr",
                  {},
                  h("th", { scope: "row" }, p.label),
                  h("td", {}, skipped ? "skipped" : s.answers[k]?.parts?.[j]?.trim() || "blank"),
                  h("td", {}, exp[j].map(show).join(", ")),
                  h("td", {}, skipped ? "not marked" : marked.parts[j].ok ? "Correct" : `${marked.parts[j].hits} of ${marked.parts[j].total} correct`),
                ),
              ),
            ),
          ),
        ),
      );
    }

    if (spec.rubric) {
      const sum = spec.rubric.reduce((a, r) => a + r.marks, 0);
      const num = spec.parts.length ? markQuestion(specs[i], responseOf(q), { max: q.marks }).numeric : null;
      const fs = h("fieldset", { class: "mx-rubric", disabled: skipped }, h("legend", {}, skipped ? "Model answer" : "Model answer and marking scheme: tick what your answer earned"));
      if (spec.rubricIsFallback) fs.append(h("p", { class: "mx-hint" }, "This question has no written model answer yet. Compare your answer with the module page, then tick honestly."));
      spec.rubric.forEach((r, j) => {
        const row = h("div", { class: "mx-row" }, h("h5", {}, r.part, h("span", { class: "marks" }, `${r.marks} mark${r.marks === 1 ? "" : "s"}`)));
        if (r.text) row.append(h("div", { class: "mx-model", html: r.text }));
        if (r.tex) {
          const holder = h("div");
          ctx.katex.formula(holder, r.tex, r.inWords || "the formula as written.");
          row.append(...holder.childNodes);
        }
        if (r.earn) row.append(h("p", { class: "mx-earn", html: `<strong>Earned by:</strong> ${r.earn}` }));
        if (!skipped) {
          if (j === spec.autoRow && num) {
            row.append(h("p", { class: "mx-auto" }, `Marked for you from your numbers: ${num.hits} of ${num.total} correct.`));
          } else {
            // F15: visible text stays short; a hidden prefix makes each box's name unique (question and part).
            const name = [h("span", { class: "sr-only" }, `Question ${q.n}, ${r.part}: `), `I earned this (${r.marks} mark${r.marks === 1 ? "" : "s"})`];
            const tick = checkField(name, Boolean(ticks[j]), (on) => {
              ticks[j] = on;
              S.persistSoon();
              refresh();
            });
            row.append(tick.el);
          }
        }
        fs.append(row);
      });
      if (sum !== q.marks) fs.append(h("p", { class: "mx-hint" }, `The scheme adds up to ${sum} marks; it is scaled to ${q.marks}.`));
      body.append(fs);
    } else if (!spec.parts.length) {
      body.append(h("p", { class: "mx-hint" }, "No answer key is available for this question."));
    }
    if (spec.mode === "numeric" && !skipped && NUM_NOTE.test(`${spec.prompt} ${spec.ask}`)) body.append(h("p", { class: "mx-hint" }, "Marks follow your numbers; the explanation part is not marked on this paper."));
    if (spec.mistakes.length) body.append(h("div", { class: "mx-mistakes" }, h("h5", {}, "Mistakes that lose marks"), h("ul", {}, ...spec.mistakes.map((m) => h("li", { html: m })))));
    if (spec.source) body.append(h("p", { class: "source" }, `Source: ${spec.source}`));
    const d = h("details", { class: "mx-qres", open: true }, h("summary", {}, h("span", { class: "mx-q-n" }, `Q${q.n}`), h("span", {}, data.titles[q.moduleId]), marksOut, stat), body);
    return d;
  });

  // ---- recompute everything the ticks can move ----
  function refresh() {
    const { marked, scored, weak } = compute();
    setText(scoreN, `${fmt(scored.total, 1)} / ${scored.max}`);
    const notes = [];
    if (scored.notCounted.length) notes.push(`Q${scored.notCounted.join(", Q")} answered but not counted: only your best ${EXAM.attempt} count.`);
    if (scored.skipped.length) notes.push(`Q${scored.skipped.join(", Q")} skipped.`);
    setText(scoreNote, notes.join(" "));
    scored.perQuestion.forEach((p, i) => {
      setText(headers[i].marksOut, `${fmt(marked[i].earned, 1)} / ${p.max}`);
      setText(headers[i].stat, STATUS[p.status]);
    });
    weakList.replaceChildren(
      ...weak.map((t) =>
        h(
          "li",
          {},
          h("a", { href: `#/${t.moduleId}/exam` }, `${data.titles[t.moduleId] ?? t.moduleId}: exam problems`),
          h("span", { class: "mx-weak-n", "data-output": "" }, ` lost ${fmt(t.lost, 1)} marks (${t.questions.map((n) => `Q${n}`).join(", ")}) × weight ${fmt(t.weight * 100, 1)}% = priority ${fmt(t.priority, 2)}`),
        ),
      ),
    );
    setText(weakEmpty, weak.length ? "" : "No marks lost on the questions that count, so no weak topics. Retry is off; try a new paper.");
    setDisabled(retry, weak.length === 0);
    weakIds = weak.map((t) => t.moduleId);
    S.refreshCharts();
  }

  panel.append(
    h("h3", { tabindex: "-1", "data-phase-title": "" }, "Results and marking"),
    h("p", { class: "mx-hint" }, paperLabel(s)),
    S.saveEl,
    h("p", { class: "mx-score" }, "Score ", scoreN),
    scoreNote,
    h("p", { class: "mx-lede" }, `Numbers are marked for you. For written answers, read the model answer, then tick only the points your answer really made. Your best ${EXAM.attempt} questions count, out of ${EXAM.marks}.`),
    h("div", { class: "mx-actions" }, button("Retake this paper", () => S.actions.retake()), button("New paper", () => S.actions.newPaper()), button("Discard result", () => S.actions.discard())),
    h("h4", {}, "Weak topics, ranked by marks lost times syllabus weight"),
    weakList,
    weakEmpty,
    h("p", {}, retry),
    h("h4", {}, "Question by question"),
    ...blocks,
  );
  refresh();
  return () => {};
}
