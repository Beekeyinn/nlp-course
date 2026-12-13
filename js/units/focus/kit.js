// DOM builders shared by the Exam focus pages: live values, skill checklist, teaching links, question card.
// Every authored string reaches the page as a text node (prompts hold <s> and </s>), never as html.
import { h, uid } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { pageById } from "../../curriculum.js";
import { computeQuestion, partSpec } from "./compute.js";
import { DRAFT_MAX, draftStore, skillStore } from "./store.js";

export const KIND = { essay: "Theory essay", mixed: "Explain and compute", numeric: "Computation" };
export const letter = (i) => String.fromCharCode(97 + i);
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Names the camelCase split gets wrong (acronyms, symbols).
const NAMES = { s2RougeLRecall: "S2 ROUGE-L recall", s3RougeLRecall: "S3 ROUGE-L recall", s2Rouge1Recall: "S2 ROUGE-1 recall", s2Rouge1Precision: "S2 ROUGE-1 precision", s2Rouge1F1: "S2 ROUGE-1 F1", s2Rouge2Recall: "S2 ROUGE-2 recall", s3Rouge1Recall: "S3 ROUGE-1 recall", pe: "positional encoding", cosHe: "cos with he", cosShe: "cos with she", tanhC: "tanh(C)", gradE: "gradient on e", newE: "new e", f1: "F1", mrr: "MRR", bp: "brevity penalty", bleu2: "BLEU-2", dcgAt4: "DCG@4", idcgAt4: "ideal DCG@4", ndcgAt4: "nDCG@4", precisionAt3: "precision@3", recallAt3: "recall@3", wavelengthsD8: "wavelengths, d = 8", probsT1: "probabilities at T = 1", probsT2: "probabilities at T = 0.5", tpr: "TPR" };

/** weightsUnscaled -> "weights unscaled"; all-caps words (AB, Q) stay. */
export const humanise = (key) =>
  NAMES[key] ??
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(" ")
    .map((w) => (/^[A-Z0-9]+$/.test(w) ? w : w.toLowerCase()))
    .join(" ");

/** Number for display: whole numbers grouped, tiny values keep 4 significant digits, the rest 4 decimals. */
export function fmtNum(x) {
  if (!Number.isFinite(x)) return fmt(x);
  if (Number.isInteger(x)) return x.toLocaleString("en-US");
  return Math.abs(x) < 0.01 ? String(Number(x.toPrecision(4))) : fmt(x, 4);
}
export const fmtValue = (v) => (Array.isArray(v) ? `[${v.map(fmtValue).join(", ")}]` : typeof v === "number" ? fmtNum(v) : String(v));

/** Computed values as a name / value list. */
export function liveValues(values, keys) {
  return h(
    "div",
    { class: "fq-live" },
    h("p", { class: "fq-live-h" }, "Computed live from js/core"),
    h("dl", {}, ...keys.map((k) => h("div", {}, h("dt", {}, humanise(k)), h("dd", {}, fmtValue(values[k]))))),
  );
}

/** Model answer of part i: the text, then its live values. */
export function modelAnswer(q, i, values) {
  const keys = partSpec(q, i).show;
  return h("div", { class: "fq-model" }, h("p", {}, q.parts[i].modelAnswer), keys.length ? liveValues(values, keys) : null);
}

/** Marking scheme as a table, marks in the first column. */
export function schemeTable(q) {
  return h(
    "table",
    { class: "fq-scheme" },
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Part"), h("th", { scope: "col" }, "Marks"), h("th", { scope: "col" }, "Earned by"))),
    h(
      "tbody",
      {},
      ...q.markingScheme.map((m) => h("tr", {}, h("th", { scope: "row" }, `(${letter(m.part)})`), h("td", {}, String(m.marks)), h("td", {}, m.earns))),
    ),
    h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, "Total"), h("td", {}, String(q.markingScheme.reduce((t, m) => t + m.marks, 0))), h("td"))),
  );
}

export const mistakesList = (q) => h("ul", { class: "fq-mistakes" }, ...q.commonMistakes.map((m) => h("li", {}, m)));

/** Marking scheme and common mistakes as two closed keys, appended to parent. */
export function schemeAndMistakes(ctx, parent, q) {
  ctx.sections.answerKey(parent, { title: `Marking scheme (${q.marks} marks)`, hint: "How the marks are earned, part by part." }).body.append(schemeTable(q));
  ctx.sections.answerKey(parent, { title: "Mistakes that lose marks", hint: "Check your answer against these." }).body.append(mistakesList(q));
}

/** Teaching links: a page in the manifest is a link, any other subject is plain text until the outline has it. */
export function subjectLinks(subjects) {
  return h(
    "ul",
    { class: "fo-learn" },
    ...subjects.map((s) =>
      pageById[s.id] ? h("li", {}, h("a", { href: `#/${s.id}` }, s.title)) : h("li", { class: "is-soon" }, s.title, h("span", { class: "nav-unit" }, " (page not in the outline yet)")),
    ),
  );
}

/**
 * Skills checklist of one topic. Ticks persist in this browser; onTick(count) fires after each change.
 * Returns { el, count() }. Native checkboxes: state is spoken by the control itself, the counter is not a live region.
 */
export function skillList(topic, { onTick } = {}) {
  const total = topic.skills.length;
  const counter = h("span", { class: "fo-count" });
  const paint = () => (counter.textContent = `${skillStore.count(topic.id)} of ${total} ready`);
  const items = topic.skills.map((text, i) => {
    const id = uid("sk");
    const box = h("input", { type: "checkbox", class: "check", id, checked: skillStore.isOn(topic.id, i) });
    box.addEventListener("change", () => {
      skillStore.set(topic.id, i, box.checked);
      paint();
      onTick?.(skillStore.count(topic.id));
    });
    return h("li", {}, box, h("label", { for: id }, text));
  });
  paint();
  return { el: h("ul", { class: "fo-skills" }, ...items), counter, count: () => skillStore.count(topic.id) };
}

// ---- written drafts: saved as you type, flushed on leaving ----

/** save(qid, i, text, report) debounced 400 ms; report(ok) after each write. Flushes on page leave (unmount and pagehide). */
export function draftSaver(ctx) {
  const pending = new Map();
  let timer = 0;
  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    for (const [qid, i, text, report] of pending.values()) report(draftStore.set(qid, i, text));
    pending.clear();
  };
  addEventListener("pagehide", flush);
  ctx.track(() => (removeEventListener("pagehide", flush), flush()));
  return (qid, i, text, report) => {
    pending.set(`${qid}|${i}`, [qid, i, text, report]);
    clearTimeout(timer);
    timer = setTimeout(flush, 400);
  };
}

/**
 * Practice card of one question: prompt, then each part with its Try it area (live checkers for numeric parts, a saved textarea for written
 * parts) and a closed model answer, then the marking scheme and the common mistakes. ctx.sections.checker/answerKey and ctx.forms.areaField.
 */
export function questionCard(ctx, q, { n, total }, save = draftSaver(ctx)) {
  const hid = uid("fq");
  const values = computeQuestion(q);
  const parts = h("ol", { class: "fq-parts" });
  q.parts.forEach((p, i) => {
    const spec = partSpec(q, i);
    const li = h(
      "li",
      { class: "fq-part" },
      h("p", { class: "fq-ask" }, h("strong", { class: "fq-no" }, `(${letter(i)})`), " ", p.ask, " ", h("span", { class: "marks" }, plural(p.marks, "mark"))),
    );
    const tryBox = h("div", { class: "fq-try" }, h("p", { class: "fq-try-h" }, "Try it"));
    if (spec.checks.length) {
      // expected is a function: the numbers are recomputed from js/core at every check
      for (const c of spec.checks) ctx.sections.checker(tryBox, { label: c.label, expected: () => c.expect(computeQuestion(q), q.data), tol: c.tol });
      tryBox.append(h("p", { class: "fq-hint" }, "Show your working on paper. Open the model answer when you have a number."));
    } else {
      const status = h("p", { class: "fld-hint", role: "status" });
      const field = ctx.forms.areaField(`Your answer to part (${letter(i)})`, draftStore.get(q.id, i), (text) => save(q.id, i, text, (ok) => (status.textContent = ok ? "" : "Not saved: this browser blocked storage. Your text stays until you leave the page.")), {
        rows: 6,
        maxLength: DRAFT_MAX,
        hint: "Write as you would on paper. Saved in this browser as you type; only you see it.",
      });
      tryBox.append(field.el, status);
    }
    li.append(tryBox);
    ctx.sections.answerKey(li, { title: `Show the model answer to part (${letter(i)})`, hint: "Write your own answer first." }).body.append(modelAnswer(q, i, values));
    parts.append(li);
  });
  const el = h(
    "section",
    { class: "fq", "data-section": `q${n}`, "data-nav-label": `Question ${n}`, "aria-labelledby": hid },
    h("h2", { id: hid }, `Question ${n} of ${total}`, h("span", { class: "marks" }, `${q.marks} marks`), h("span", { class: "marks" }, `${q.timeMinutes} minutes`), h("span", { class: "marks" }, KIND[q.kind] ?? q.kind)),
    h("p", { class: "q-text fq-prompt" }, q.prompt),
    parts,
  );
  schemeAndMistakes(ctx, el, q);
  return el;
}
