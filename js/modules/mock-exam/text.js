// Prose sections: idea, core theory, pitfalls, check your understanding, answer trainer.
import { EXAM, SYLLABUS, scorePaper, weightMap } from "../../core/mockexam.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";

export function buildIdea(body, env) {
  const { intuition, prose } = env.ctx.sections;
  intuition(
    body,
    `A ${dfn("mock exam")} is a dress rehearsal. The site sets six questions the way the real paper is set: more from big units, fewer from small ones. You write against a 90-minute clock, then mark yourself against model answers. The marks you lose point to what to revise next.`,
  );
  prose(body, `Start in the lab. Pick a random paper or the real 21.11.2025 paper, press Start, and answer any ${EXAM.attempt} of ${EXAM.questions}.`);
}

export function buildTheory(body, env) {
  const { prose, source, collapsible } = env.ctx.sections;
  const { formula } = env.ctx.katex;
  prose(body, `A paper has ${EXAM.questions} questions of ${EXAM.marksEach} marks, each from a different module. A module's chance is its ${dfn("syllabus weight")} times its minimum problem count, shared out among the modules still in the bag (a ${dfn("weighted draw")}).`);
  formula(
    body,
    T`P(m)=\dfrac{w_m\,n_m}{\sum_{j\in\text{bag}}w_j\,n_j}`,
    "a module's chance is its draw weight divided by the total weight of the modules left in the bag. A drawn module leaves the bag, so no module repeats while six or more exist.",
  );
  prose(body, `You attempt any ${EXAM.attempt}. Your best ${EXAM.attempt} scores add up to the mark out of ${EXAM.marks}.`);
  formula(body, T`S=\sum_{q\in\text{best }${EXAM.attempt}}\text{earned}_q\;\le\;${EXAM.marks}`, "sort the questions you attempted by marks earned, keep the top five, add them. A sixth answer can only replace a weaker one.");
  prose(body, `Marks lost on counted questions rank your ${dfn("weak topic", "weak topics")}.`);
  formula(body, T`\text{priority}_m=\text{lost}_m\times w_m`, "a module scores high when you lost many marks there and it is a big part of the syllabus. Revise the highest first.");
  source(
    body,
    "class_materials/sample questions.jpg (50 marks, 90 minutes, attempt any 5 of 6, Q1 to Q6 as printed); notes/syllabus-map.md section 6 (weights and problem counts). Not covered in slides: the draw, scoring and ranking rules are this site's own design.",
  );
  const dv = collapsible(body, "Show derivation: the second draw");
  formula(
    dv,
    T`P(m_2=b\mid m_1=a)=\dfrac{w_b\,n_b}{\sum_{j\ne a}w_j\,n_j}`,
    "after module a is drawn it leaves the bag, so the remaining weights are shared out again over a smaller total.",
  );
  const vn = collapsible(body, "Variant notes: how this differs from the real exam");
  vn.append(
    h("p", { class: "mx-variant", html: "<strong>Variant note.</strong> The printed paper gives no marks per question. This site assumes 10 each (50 marks over 5 questions) and scales smaller problems to 10." }),
    h("p", { class: "mx-variant", html: "<strong>Variant note.</strong> In the real exam the clock cannot be paused. Pause exists here so a refresh or an interruption does not ruin a practice run." }),
  );
}

export function buildPitfalls(body) {
  const earned = [8, 6.5, 9, 7, 5.5, 9.5];
  const paper = { questions: earned.map((_, i) => ({ n: i + 1, moduleId: `m${i + 1}`, marks: 10 })) };
  const sc = scorePaper(paper, earned.map((e) => ({ skipped: false, earned: e })));
  const all = earned.reduce((a, b) => a + b, 0);
  const eff = weightMap(SYLLABUS);
  const top = Object.entries(eff).sort((a, b) => b[1] - a[1])[0];
  const share = top[1] / Object.values(eff).reduce((a, b) => a + b, 0);
  const left = (EXAM.minutes - 30) / 4;
  const items = [
    `<strong>Six answers are not sixty.</strong> Marks ${fmtVec(earned, 1)} add up to ${fmt(all, 1)}, but only the best five count: ${fmt(sc.total, 1)} out of ${EXAM.marks}.`,
    `<strong>One long answer starves the rest.</strong> Spend 30 minutes on one question and the other four get ${fmt(left, 1)} minutes each instead of ${EXAM.minutesEach}.`,
    "<strong>Marking what you meant.</strong> Tick a point only if your written answer states it. A generous tick hides the weak topic you most need to find.",
    `<strong>A random paper is lumpy.</strong> The heaviest module has a ${fmt(share * 100, 0)}% chance on the first draw, and a light one can still appear. Do not predict from one paper.`,
    "<strong>Same seed, same paper only while the problem bank is unchanged.</strong> Adding a problem to a module changes the picks, so note the date with the seed.",
    "<strong>Pause is practice only.</strong> The real exam keeps running; use the pause for interruptions, not for thinking time.",
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}

export function buildCyu(body, env) {
  const { choice } = env.ctx.sections;
  choice(body, {
    q: "<strong>1. Concept.</strong> Why does a drawn module leave the bag?",
    options: [
      { text: "So each of the six questions tests a different topic, as on the real paper.", ok: true },
      { text: "So that heavy modules can never appear twice in a row on any paper." },
      { text: "Because the random generator cannot repeat a number." },
    ],
    why: "Without removal a heavy module could fill half the paper. Removal spreads the six questions over six modules whenever six or more have problems.",
  });

  const rows = [{ module: "a", weight: 0.1636, problems_min: 5 }, { module: "b", weight: 0.1364, problems_min: 4 }];
  const eff = weightMap(rows);
  const p = () => eff.a / (eff.a + eff.b);
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> Two modules are left in the bag with weights 0.1636 and 0.1364 and minimum problem counts 5 and 4. Compute the chance that the first is drawn.` }));
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "Chance of the first module (1 number)",
    expected: p,
    steps: [{ text: `Draw weights: 0.1636 × 5 = ${fmt(eff.a, 4)} and 0.1364 × 4 = ${fmt(eff.b, 4)}.` }, { text: `Chance = ${fmt(eff.a, 4)} / (${fmt(eff.a, 4)} + ${fmt(eff.b, 4)}) = ${fmt(p(), 4)}.` }],
  });

  choice(body, {
    q: "<strong>3. What breaks if…</strong> you tick every marking box without comparing your answer?",
    options: [
      { text: "Nothing. A high score is a high score." },
      { text: "Your score looks perfect, no weak topic appears, and the retry paper has nothing to aim at, so you learn where you stand wrongly.", ok: true },
      { text: "The site refuses to show results." },
    ],
    why: "Self-marking only works when it is strict. The weak-topic list is built from the marks you did not tick.",
  });
}

export function buildTrainer(body, env) {
  const modelAnswer = [
    { part: "Definition (about 3 minutes)", marks: 2, text: "Name the concept in the question and define it in two sentences, using the exam's own words. Marks go to the idea, not to length.", earn: "1 mark: the named concept. 1 mark: a correct plain definition." },
    { part: "Formula (about 3 minutes)", marks: 2, text: "Write the formula once, name every symbol, and say what it does in a sentence.", earn: "1 mark: the formula. 1 mark: symbols defined." },
    { part: "Why (about 6 minutes)", marks: 3, text: "Give the mechanism: why it works and what breaks without it. This is the longest part because it carries the most marks.", earn: "1 mark each for three distinct reasons or consequences." },
    { part: "Worked numeric (about 5 minutes)", marks: 2, text: "Use the question's numbers, show each step, round at the end, and write the units or radians.", earn: "1 mark: correct method shown. 1 mark: correct final numbers." },
    { part: "Conclusion (about 1 minute)", marks: 1, text: "One sentence that ties the answer back to the question. Then move on: the clock is the real limit.", earn: "1 mark: a link back to the question." },
  ];
  const mistakes = [
    "Starting with the question you like least and running past 18 minutes.",
    "Writing the answer without reading the command words (explain, compute, describe).",
    "Leaving the worked numeric for last and running out of time with the marks still unclaimed.",
    "Attempting all six and spreading the time too thin: choose five and skip one on purpose.",
  ];
  const t = env.ctx.sections.answerTrainer(body, { modelAnswer, mistakes, minutes: EXAM.minutesEach });
  env.track(() => t.destroy());
}
