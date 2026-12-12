// Step-through of how the current paper was drawn: weights, six draws, mix, problems. Follows the lab's paper.
import { fmt } from "../../ui/format.js";
import { T, h } from "../../ui/dom.js";

const KIND = { compute: "explain and compute", essay: "theory" };

function stepsFor(paper, data) {
  const t = (id) => data.titles[id] ?? id;
  const qs = paper.questions;
  if (paper.mode === "sample" || !paper.draws.length) {
    return [
      {
        label: "1. A fixed paper",
        caption: paper.mode === "sample" ? "The sample paper is not drawn. It is the six questions printed on 21.11.2025, Q1 to Q3 explain and compute, Q4 to Q6 theory." : "This paper was restored from storage, so its draw is not replayed. Start a new paper to see the draw.",
        values: Object.fromEntries(qs.map((q) => [`Q${q.n}`, `${t(q.moduleId)} (${KIND[q.category]})`])),
      },
    ];
  }
  const eff = paper.eff;
  const ids = Object.keys(eff);
  const steps = [
    {
      label: "1. Draw weights",
      caption: "Each module's weight is its syllabus weight times its minimum problem count, so big units with many problems are likelier.",
      latex: T`w_m\,n_m`,
      values: Object.fromEntries(ids.map((m) => [t(m), eff[m]])),
    },
  ];
  paper.draws.forEach((d, i) => {
    if (d.forced) {
      steps.push({
        label: `${i + 2}. Forced pick ${i + 1}`,
        caption: `Forced: ${t(d.picked)} is always on the paper, like Q1 to Q3 attention and Q4 LSTM on the real exam. There is no random draw for it.`,
        values: { picked: t(d.picked) },
        highlight: "picked",
      });
      return;
    }
    const pick = d.candidates.find((c) => c.module === d.picked);
    steps.push({
      label: `${i + 2}. Draw ${i + 1}`,
      caption: `The seed gives u = ${fmt(d.u, 4)}. Times the total weight ${fmt(d.total, 4)} that is ${fmt(d.u * d.total, 4)}. The first module whose running total passes it is ${t(d.picked)}, which then leaves the bag.`,
      latex: T`u\sum_j w_jn_j=${fmt(d.u, 4)}\times ${fmt(d.total, 4)}=${fmt(d.u * d.total, 4)}`,
      values: { u: d.u, "total weight": d.total, "modules in the bag": String(d.candidates.length), picked: t(d.picked), "chance of this pick": pick.p },
      highlight: "picked",
    });
  });
  const compute = qs.filter((q) => q.category === "compute").length;
  steps.push({
    label: `${paper.draws.length + 2}. Balance the mix`,
    caption: "Half the questions explain and compute, half are theory, as on the real paper. Modules that only have one kind keep it; the rest are shuffled with the same seed.",
    values: { "explain and compute": String(compute), theory: String(qs.length - compute) },
    highlight: ["explain and compute", "theory"],
  });
  steps.push({
    label: `${paper.draws.length + 3}. Pick problems, order the paper`,
    caption: "One problem is picked per module, preferring 10-mark problems, then the explain-and-compute questions are placed first.",
    values: Object.fromEntries(qs.map((q) => [`Q${q.n}`, `${t(q.moduleId)} (${KIND[q.category]})`])),
  });
  return steps;
}

export function buildStepper(body, env, lab, data) {
  const fig = env.visual(body, "draw-trace", { title: "How this paper was drawn", caption: "Follows the paper in the lab above. Change the seed there and the numbers here change." });
  const root = h("div");
  fig.append(root);
  const stepper = env.ctx.stepper.createStepper(root, stepsFor(lab.getPaper(), data));
  const off = lab.onPaper((paper) => stepper.setSteps(stepsFor(paper, data)));
  env.track(() => (off(), stepper.destroy()));
}
