// Python bridge (NumPy first, PyTorch variant) and research depth (threshold sweep, limits of debiasing, privacy, toy caveats).
import { fairnessGaps, groupRates, tableAtThreshold } from "../../core/ethics.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, rangeField } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { THRESHOLD_DATA } from "./data.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));

export function buildPython(body, env) {
  const { collapsible } = env.ctx.sections;
  body.append(h("p", {}, "Each snippet prints one JSON line. The line below it is what this page computes from the same inputs; they match."));
  bridges.forEach((b) => {
    body.append(h("h3", {}, b.title), h("pre", { tabindex: "0" }, h("code", {}, b.numpy)));
    const t = collapsible(body, "PyTorch version");
    t.append(h("pre", { tabindex: "0" }, h("code", {}, b.torch)));
    body.append(h("p", { class: "bridge-out" }, "This page: ", h("code", { "data-output": "" }, short(b.expect()))));
  });
}

export function buildResearch(body, env) {
  const { collapsible } = env.ctx.sections;
  const st = store({ a: 0.5, b: 0.5 });
  const fig = env.visual(body, "threshold-sweep", {
    title: "Moving the decision threshold moves every gap",
    caption: `Ten scored people per group (hand-made). The model says yes when the score is at least the ${dfn("threshold")}. Slide a threshold and watch selection rate, true positive rate and false positive rate change. Toy scale: real groups have thousands of people and overlapping score curves.`,
  });
  const pct = (x) => fmt(x, 2);
  const a = rangeField("Threshold, group A", { min: 0, max: 1, step: 0.05, value: 0.5, show: pct }, (v) => st.set({ a: v }));
  const b = rangeField("Threshold, group B", { min: 0, max: 1, step: 0.05, value: 0.5, show: pct }, (v) => st.set({ b: v }));
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(a.el, b.el), dl);
  function render({ a: ta, b: tb }) {
    const A = tableAtThreshold(THRESHOLD_DATA.A.scores, THRESHOLD_DATA.A.labels, ta);
    const B = tableAtThreshold(THRESHOLD_DATA.B.scores, THRESHOLD_DATA.B.labels, tb);
    const [ra, rb] = [groupRates(A), groupRates(B)];
    const g = fairnessGaps(A, B);
    renderValues(
      dl,
      {
        "threshold A, B": [ta, tb],
        "selection rate A, B": [ra.selection, rb.selection],
        "TPR A, B": [ra.tpr, rb.tpr],
        "FPR A, B": [ra.fpr, rb.fpr],
        "demographic parity difference": g.demographicParity,
        "equal opportunity gap (TPR)": g.equalOpportunity,
        "FPR gap": g.fprGap,
        "equalised odds (larger gap)": g.equalisedOdds,
      },
      ["equal opportunity gap (TPR)"],
    );
  }
  env.track(st.on(render));
  render(st.get());

  const a1 = collapsible(body, "Why projecting out one direction is not enough");
  a1.append(
    h("p", { html: "The gender direction is estimated from a few word pairs, usually with PCA. Gonen and Goldberg (2019) showed that after projection, words still cluster by their old bias: a classifier can recover the original gender stereotype from the debiased vectors, and the nearest neighbours barely change. The toy here is cleaner than real embeddings, where the bias spreads over many directions. Not covered in slides." }),
  );
  const a2 = collapsible(body, "Privacy beyond \"do not paste secrets\"");
  a2.append(
    h("p", { html: "Models can memorise rare training strings and repeat them, so personal data in training sets is itself a leak risk. Defences include removing personal data before training, differential privacy (adding calibrated noise so one person's data barely changes the model), and access controls. The slides stress the user-side rule: public tools are not private. Not covered in slides." }),
  );
  const a3 = collapsible(body, "Beyond training energy");
  a3.append(
    h("p", { html: "Training is one run. A popular model is queried billions of times, so inference energy can exceed training energy. Chips and data centres also carry embodied carbon from manufacture. Reporting both, with the grid and the hours of the day, gives a fairer picture. Not covered in slides." }),
  );
  const a4 = collapsible(body, "Toy-scale caveats");
  a4.append(
    h("ul", { class: "plain" }, ...[
      "The word vectors have 4 numbers each and a hand-balanced attribute set, so the gender direction is exactly the first axis. Real embeddings have hundreds of numbers, and the gender direction is never this clean.",
      "The association score and effect size depend on the chosen word lists. Different lists give different numbers.",
      "The fairness tables use 100 people per group. Real audits need confidence intervals: small groups give noisy rates.",
      "Group fairness hides unfairness inside smaller subgroups (for example women of one minority). Check intersections.",
      "The carbon presets are illustrative round numbers, and the energy estimate assumes constant GPU power and one finished run.",
      "The 6ND rule covers dense transformer training only. It ignores attention cost at long contexts, mixture-of-experts routing and failed runs.",
    ].map((t) => h("li", {}, t))),
  );
}
