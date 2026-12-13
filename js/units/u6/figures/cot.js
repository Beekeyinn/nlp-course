// 6.1.3 figure states and Step data: chain-of-thought steps appear one by one before the answer; a slip flows down; five chains vote.
// Numbers: js/core/genai.js (labUsable, tutorPrice, majorityVote). Problem data from the text file.
import { labUsable, majorityVote, tutorPrice } from "../../../core/genai.js";
import { T as TEX, h } from "../../../ui/dom.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { subject } from "../text/u6-1-3.js";
import { bar, chip, f2, pct } from "../kit.js";

const D = subject.data;
const L = D.labProblem;
const TU = D.tutor;
const lab = labUsable(L);
const tut = tutorPrice(TU);
const vote = majorityVote(D.samples);
const money = (x) => String(Number(x.toFixed(2)));

const LAB_Q = `${L.batches} batches of ${L.perBatch} samples are run and ${L.failed} fail quality control. How many usable samples remain?`;
const TUTOR_Q = `A tutor charges ${TU.rate} per hour for ${TU.hoursPerWeek} hours a week over ${TU.weeks} weeks, with ${TU.discount * 100}% off the total. What is the price?`;

const labCards = () => [
  { t: `total = ${L.perBatch} × ${L.batches} = ${lab.total}`, sub: "multiply first" },
  { t: `usable = ${lab.total} − ${L.failed} = ${lab.usable}`, sub: `reads the ${lab.total} from step 1` },
  { t: `Final answer: ${lab.usable} samples`, sub: "clearly marked", answer: true },
];
const tutorCards = () => [
  { t: `hours = ${TU.hoursPerWeek} × ${TU.weeks} = ${tut.hours}; gross = ${TU.rate} × ${tut.hours} = ${money(tut.gross)}`, sub: "hours, then gross price" },
  { t: `discount = ${f2(TU.discount)} × ${money(tut.gross)} = ${money(tut.saving)}`, sub: `reads ${money(tut.gross)}` },
  { t: `pay = ${money(tut.gross)} − ${money(tut.saving)} = ${money(tut.pay)}`, sub: `reads ${money(tut.gross)} and ${money(tut.saving)}` },
  { t: `Final answer: ${money(tut.pay)}`, sub: "clearly marked", answer: true },
];
// the slip: step 2 is off by 10, and the final answer repeats it
const slipCards = () => [
  labCards()[0],
  { t: `usable = ${lab.total} − ${L.failed} = ${lab.usable - 10}`, sub: `should be ${lab.usable}`, bad: true },
  { t: `Final answer: ${lab.usable - 10} samples`, sub: "carries the slip", answer: true, bad: true },
];

// A chain of cards. The state records how many cards each chain shows (state.chains[id]); cards new since the previous state arrive one after another.
function chain(id, cards, shown = cards.length) {
  return {
    el: (ctx, info) => {
      const was = info.prev?.chains?.[id] ?? 0;
      const list = h(
        "ol",
        { class: "u6-chain" },
        ...cards.slice(0, shown).map((c, i) => h("li", { class: `u6-card${c.answer ? " is-answer" : ""}${c.bad ? " is-bad" : ""}` }, h("span", { class: "u6-card-n" }, c.answer ? "Answer" : `Step ${i + 1}`), h("span", { class: "u6-card-t" }, c.t), c.sub ? h("span", { class: "u6-card-s" }, c.sub) : null)),
      );
      if (info.animate)
        info.later(() =>
          [...list.children].forEach((li, i) => {
            if (i >= was) ctx.motion.animate(li, [{ opacity: 0, transform: "translateY(0.6rem)" }], { dur: 320, ease: "--ease-out", delay: (i - was) * 380 });
          }),
        );
      return list;
    },
  };
}

const LEGEND = [{ t: "reasoning step", hue: "step" }, { t: "final answer", hue: "out" }, { t: "slip", cls: "is-miss" }];

export function cotStates() {
  const labAll = labCards();
  return [
    {
      legend: LEGEND.slice(0, 2),
      chains: { intro: labAll.length },
      rows: [
        { label: "One question", chips: [chip(LAB_Q, "question", "query")] },
        { label: "Direct: the answer alone", chips: [chip(String(lab.usable), "answer", "out", "is-on")] },
        { label: "Chain of thought: steps, then the answer", ...chain("intro", labAll) },
      ],
    },
    {
      legend: LEGEND.slice(0, 2),
      chains: { main: labAll.length },
      rows: [{ label: "Question", chips: [chip(LAB_Q, "question", "query")] }, { label: "The reasoning the prompt asks for", ...chain("main", labAll) }],
    },
    {
      legend: [{ t: "worked example", hue: "demo" }, { t: "new question", hue: "query" }, { t: "cue", hue: "instr" }],
      rows: [
        {
          label: "Few-shot CoT: a worked example in the prompt",
          chips: [chip(LAB_Q, "worked question", "demo", null, "f1"), chip(`${labAll[0].t}; ${labAll[1].t}; ${labAll[2].t}`, "its reasoning and answer", "demo", null, "f2"), chip(TUTOR_Q, "new question", "query", null, "f3")],
        },
        { label: "Zero-shot CoT: one cue", chips: [chip(TUTOR_Q, "new question", "query", null, "z1"), chip("Let us think step by step.", "cue", "instr", null, "z2")] },
      ],
    },
    {
      legend: LEGEND.slice(0, 2),
      chains: { tutor: tutorCards().length },
      rows: [
        { label: "One long jump", chips: [chip(TUTOR_Q, "question", "query", null, "j1"), chip(money(tut.pay), "answer, nothing in between", "out", null, "j2")] },
        { label: "Three short hops, each reading the last", ...chain("tutor", tutorCards()) },
      ],
    },
    {
      rows: [
        { label: "Extract the invoice date", chips: [chip("one lookup", "task", "query"), chip("a short direct answer", "use direct prompting", "out", "is-win")] },
        { label: "Plan a four-week study schedule", chips: [chip("several linked decisions", "task", "query"), chip("a stepped answer", "use chain of thought", "step", "is-win")] },
      ],
      legend: LEGEND.slice(0, 2),
    },
    {
      legend: LEGEND,
      chains: { slip: slipCards().length },
      rows: [{ label: "A wrong step, then the final answer", ...chain("slip", slipCards()) }],
      note: `The slip carries into the answer: ${lab.usable - 10} instead of ${lab.usable}.`,
    },
    {
      legend: [{ t: "winning answer", cls: "is-win" }, { t: "outvoted", cls: "is-off" }],
      rows: [
        { label: "Five sampled chains end with", chips: D.samples.map((a, i) => chip(String(a), `chain ${i + 1}`, null, a === vote.winner ? "is-win" : "is-off", `s${i}`)) },
        { label: "Votes", bars: vote.tally.map((t) => bar(String(t.answer), t.votes, D.samples.length, { id: `v${t.answer}`, fmt: (n) => `${Math.round(n)} of ${D.samples.length}` })) },
      ],
      note: `${vote.winner} wins with ${vote.votes} of ${D.samples.length} votes, ${pct(vote.share)}.`,
    },
  ];
}

export const cotFigure = rowsFigure(() => cotStates());

/** Numbers the page text, pitfalls and exam checks quote. */
export const cotFacts = () => ({ lab, tut, vote, n: D.samples.length, slip: lab.usable - 10, labQ: LAB_Q, tutorQ: TUTOR_Q });

/** Step part: the lab problem one step at a time, then the vote. */
export function cotSteps() {
  const cards = labCards();
  const strands = D.samples.map((a, i) => chip(String(a), `chain ${i + 1}`, null, a === vote.winner ? "is-win" : "is-off", `s${i}`));
  return [
    {
      label: "Read the problem",
      caption: `${L.batches} batches of ${L.perBatch} samples, ${L.failed} fail.`,
      latex: TEX`\text{usable}=${L.perBatch}\times${L.batches}-${L.failed}`,
      values: { batches: String(L.batches), "samples per batch": String(L.perBatch), failed: String(L.failed) },
      highlight: "failed",
      chains: { main: 0 },
      rows: [{ label: "Question", chips: [chip(LAB_Q, "question", "query")] }],
    },
    {
      label: "Step 1: the total",
      caption: `${L.perBatch} × ${L.batches} = ${lab.total} samples were processed.`,
      latex: TEX`${L.perBatch}\times${L.batches}=${lab.total}`,
      values: { total: String(lab.total) },
      highlight: "total",
      chains: { main: 1 },
      rows: [{ label: "Reasoning so far", ...chain("main", cards, 1) }],
    },
    {
      label: "Step 2: subtract the failures",
      caption: `${lab.total} − ${L.failed} = ${lab.usable}. The second line reads the first line's number.`,
      latex: TEX`${lab.total}-${L.failed}=${lab.usable}`,
      values: { total: String(lab.total), usable: String(lab.usable) },
      highlight: "usable",
      chains: { main: 2 },
      rows: [{ label: "Reasoning so far", ...chain("main", cards, 2) }],
    },
    {
      label: "Mark the final answer",
      caption: `State the result on its own line: ${lab.usable} samples.`,
      latex: TEX`\text{Final answer: }${lab.usable}`,
      values: { "final answer": String(lab.usable) },
      highlight: "final answer",
      chains: { main: 3 },
      rows: [{ label: "Reasoning and answer", ...chain("main", cards, 3) }],
    },
    {
      label: "Sample five chains",
      caption: `Run the prompt ${D.samples.length} times with some randomness. The chains end with ${D.samples.join(", ")}.`,
      latex: TEX`a_1,\dots,a_{${D.samples.length}}=${D.samples.join(",\\,")}`,
      values: { chains: String(D.samples.length) },
      rows: [{ label: "Where each chain ended", chips: strands.map((c) => ({ ...c, cls: "is-on" })) }],
    },
    {
      label: "Count the votes",
      caption: `${vote.winner} has ${vote.votes} of ${D.samples.length} votes, ${pct(vote.share)}. Self-consistency returns it.`,
      latex: TEX`\hat a=\arg\max_a\#\{a_i=a\}=${vote.winner},\quad \dfrac{${vote.votes}}{${D.samples.length}}=${f2(vote.share)}`,
      values: { winner: String(vote.winner), votes: String(vote.votes), share: f2(vote.share) },
      highlight: "share",
      legend: [{ t: "winning answer", cls: "is-win" }, { t: "outvoted", cls: "is-off" }],
      rows: [
        { label: "Where each chain ended", chips: strands },
        { label: "Votes", bars: vote.tally.map((t) => bar(String(t.answer), t.votes, D.samples.length, { id: `v${t.answer}`, fmt: (n) => `${Math.round(n)} of ${D.samples.length}` })) },
      ],
    },
  ];
}
