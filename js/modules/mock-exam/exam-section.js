// Exam-style section: the three exam-machinery problems with checkers, plus the sample paper's live golden values.
import { attention, multiHeadScalar, positionalEncoding } from "../../core/attention.js";
import { SAMPLE_PAPER } from "../../core/mockexam.js";
import { fmt } from "../../ui/format.js";
import { h } from "../../ui/dom.js";
import { renderValues } from "../../ui/stepper.js";
import { problems } from "./problems.js";

// Inputs printed on the real paper (class_materials/sample questions.jpg); used only if the attention module did not load.
const REAL = {
  q1: { q: [2, 1], K: [[1, 0], [0, 1]], V: [[3, 2], [1, 4]] },
  q2: { pos: 2, d: 4 },
  q3: { x: 3, heads: [{ wq: 2, wk: 1, wv: 1 }, { wq: 1, wk: 2, wv: 3 }] },
};

const STEPS = {
  "mock-selection-1": [{ text: "<strong>Draw weights.</strong> Multiply each syllabus weight by its problem count: w × n." }, { text: "<strong>Chances.</strong> Divide each draw weight by the total of all three." }],
  "mock-score-1": [{ text: "<strong>Sort.</strong> Rank the six scores from highest to lowest." }, { text: "<strong>Keep five.</strong> Add the top five. The lowest score is the one not counted." }],
  "mock-weak-1": [{ text: "<strong>Priority.</strong> Multiply the marks lost in each module by its syllabus weight." }, { text: "<strong>Rank.</strong> The largest priority is revised first; give its number (1, 2 or 3)." }],
};

function card(parent, ctx, p) {
  const given = h("dl", { class: "st-values" });
  const restated = Object.fromEntries(Object.entries(p.given).map(([k, v]) => [k, Array.isArray(v) ? v : String(v)]));
  renderValues(given, restated);
  const box = h("div", { class: "mx-pcard" }, h("p", { class: "mx-q-meta" }, h("span", { class: "marks" }, `${p.marks} marks`), h("span", { class: "source" }, p.source)), h("p", { class: "mx-qtext" }, p.prompt), h("p", { class: "mx-qtext" }, p.ask), given);
  parent.append(box);
  p.parts.forEach((part, i) => ctx.sections.checker(box, { label: part.label, expected: () => part.answer(p.given), tol: 1e-3, steps: i === 0 ? STEPS[p.id] : [] }));
}

/** Golden keys for the real paper; every value is computed from js/core with the printed inputs. */
function goldenBlock(parent, ctx, data) {
  const g1 = data.rawOf?.("attention", "exam-q1")?.given ?? REAL.q1;
  const g2 = data.rawOf?.("attention", "exam-q2")?.given ?? REAL.q2;
  const g3 = data.rawOf?.("attention", "exam-q3")?.given ?? REAL.q3;
  const exact = attention(g1.q, g1.K, g1.V);
  const hand = attention(g1.q, g1.K, g1.V, { roundDigits: 4 });
  const entries = [
    ["Q1 attention weights", exact.weights, "q1-weights"],
    ["Q1 output, exact", exact.output, "q1-output-exact"],
    ["Q1 output, hand method (weights rounded to 4 decimals first)", hand.output, "q1-output-hand"],
    ["Q2 positional encoding", positionalEncoding(g2.pos, g2.d), "q2-pe"],
    ["Q3 concatenated heads", multiHeadScalar(g3.x, g3.heads).concat, "q3-concat"],
  ];
  const dl = h("dl", { class: "st-values mx-golden" });
  renderValues(dl, Object.fromEntries(entries.map(([k, v]) => [k, v])));
  entries.forEach(([, , key], i) => dl.children[i].querySelector("dd").setAttribute("data-golden", key));
  const wrap = ctx.sections.collapsible(parent, "Answer key for the sample paper's numeric parts (computed live)");
  wrap.parentElement.open = true;
  wrap.append(
    h("p", { class: "mx-hint", html: `The exact and hand-rounded Q1 outputs differ in the last digit (${fmt(exact.output[0], 4)} against ${fmt(hand.output[0], 4)}); both are right within ±0.001. Q3: with one token the softmax over a single score is exactly 1.` }),
    dl,
  );
}

export function buildExamSection(body, env, data) {
  const { ctx } = env;
  body.append(h("p", { class: "mx-lede" }, "Three short problems on the exam machinery itself, then the real paper's numbers."));
  problems.forEach((p) => card(body, ctx, p));
  goldenBlock(body, ctx, data);
  const sample = SAMPLE_PAPER.map((s) => data.find(s.moduleId, s.problemId)).filter(Boolean);
  if (sample.length) {
    const list = ctx.sections.collapsible(body, "The six printed questions of 21.11.2025");
    list.append(h("ol", { class: "plain" }, ...sample.map((p) => h("li", {}, [p.prompt, p.ask].filter(Boolean).join(" ")))));
  }
}
