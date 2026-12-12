// Exam-style problems about the exam machinery itself. Shape matches the other modules; answers come from js/core/mockexam.js.
import { scorePaper, weakTopics, weightMap } from "../../core/mockexam.js";

const rowsOf = (g) => g.w.map((weight, i) => ({ module: `m${i + 1}`, weight, problems_min: g.n[i] }));
const prob = (g) => {
  const eff = weightMap(rowsOf(g));
  const ids = Object.keys(eff);
  const total = ids.reduce((s, m) => s + eff[m], 0);
  return { eff: ids.map((m) => eff[m]), total, p: ids.map((m) => eff[m] / total) };
};
const paperOf = (earned) => ({ questions: earned.map((_, i) => ({ n: i + 1, moduleId: `m${i + 1}`, marks: 10 })) });
const scoreOf = (g) => scorePaper(paperOf(g.earned), g.earned.map((e, i) => ({ skipped: g.skipped.includes(i + 1), earned: e })));
const weakOf = (g) => {
  const perQuestion = g.lost.map((lost, i) => ({ n: i + 1, moduleId: `m${i + 1}`, status: "counted", lost }));
  return weakTopics({ perQuestion }, Object.fromEntries(g.weights.map((w, i) => [`m${i + 1}`, w])));
};

const numeric = (p) => ({ type: "numeric", marks: 5, ...p, answer: (g = p.given) => p.parts.flatMap((pt) => [].concat(pt.answer(g))) });

export const problems = [
  numeric({
    id: "mock-selection-1",
    tag: "Mock 1",
    kind: "selection",
    title: "Chance of drawing each module",
    source: "notes/syllabus-map.md section 6 (weights); selection rule is this site's own",
    prompt: "Explain why the mock exam multiplies a module's syllabus weight by its minimum problem count before drawing.",
    ask: "Three modules have syllabus weights w and minimum problem counts n. Compute each module's chance of being drawn first, given:",
    given: { w: [0.1636, 0.1364, 0.2636], n: [5, 4, 8] },
    parts: [
      { label: "Draw weights w × n (3 numbers)", answer: (g) => prob(g).eff },
      { label: "Chance of each module being drawn first (3 numbers)", answer: (g) => prob(g).p },
    ],
  }),
  numeric({
    id: "mock-score-1",
    tag: "Mock 2",
    kind: "score",
    title: "Best five of six",
    source: "class_materials/sample questions.jpg (attempt any 5); scoring rule is this site's own",
    prompt: "Explain why answering a sixth question cannot lift your total above 50.",
    ask: "Six questions of 10 marks were all attempted and earned the marks below. Only the best five count. Compute the total and the number of the question that is not counted, given:",
    given: { earned: [8, 6.5, 9, 7, 5.5, 9.5], skipped: [] },
    parts: [
      { label: "Total out of 50", answer: (g) => scoreOf(g).total },
      { label: "Number of the question not counted", answer: (g) => scoreOf(g).notCounted },
    ],
  }),
  numeric({
    id: "mock-weak-1",
    tag: "Mock 3",
    kind: "weak",
    title: "Which topic to revise first",
    source: "notes/syllabus-map.md section 6 (weights); ranking rule is this site's own",
    prompt: "Explain why marks lost are multiplied by the syllabus weight before topics are ranked.",
    ask: "Three counted questions lost marks in three modules with the syllabus weights below. Compute each priority (lost × weight) and the number of the module to revise first, given:",
    given: { lost: [4, 2.5, 1], weights: [0.1364, 0.2636, 0.0682] },
    parts: [
      { label: "Priority of each module (3 numbers)", answer: (g) => weakOf(g).sort((a, b) => a.moduleId.localeCompare(b.moduleId)).map((t) => t.priority) },
      { label: "Module to revise first (1, 2 or 3)", answer: (g) => Number(weakOf(g)[0].moduleId.slice(1)) },
    ],
  }),
];
