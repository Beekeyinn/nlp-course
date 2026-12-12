// Step-through of the lab's current BLEU example, six steps. Numbers from js/core; follows lab edits.
import { h } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { texRow } from "../../ui/katex.js";
import { exOf, runBleu } from "./data.js";
import { T } from "../../ui/dom.js";

function stepsFor(s) {
  const r = runBleu(exOf(s), s.smooth);
  const o1 = r.orders[0];
  return [
    {
      label: "1. Count the words",
      caption: `The candidate has c = ${r.c} words. The closest reference has r = ${r.r} words.`,
      latex: T`c=${r.c},\qquad r=${r.r}`,
      values: { c: String(r.c), r: String(r.r) },
    },
    {
      label: "2. Clip the unigrams",
      caption: "For each candidate word, credit at most the number of times it occurs in a reference. Add the credits, divide by the candidate's word count.",
      latex: T`P_1=\dfrac{${o1.clipped}}{${o1.total}}=${fmt(o1.p)}`,
      values: { "word: min(candidate, reference)": o1.rows.map((x) => `${x.gram}: min(${x.cand}, ${x.maxRef}) = ${x.clip}`).join("; ") || "none", "P_1": o1.p },
      highlight: "P_1",
    },
    {
      label: "3. Every precision",
      caption: `Repeat for 2-grams up to ${s.N}-grams. Each P_n is clipped matches over candidate n-grams.`,
      latex: T`\big[P_1,\dots,P_{${s.N}}\big]=${texRow(r.orders.map((o) => o.pUsed), 4)}`,
      values: Object.fromEntries(r.orders.map((o) => [`P_${o.n}`, o.pUsed])),
      highlight: `P_${s.N}`,
    },
    {
      label: "4. Geometric mean",
      caption: "Average the logs, then undo the log. Every weight is 1/N. A zero precision gives log 0, so the mean is 0.",
      latex: T`\exp\Big(\tfrac1{${s.N}}\textstyle\sum\log P_n\Big)=\exp(${fmt(r.logMean)})=${fmt(r.geoMean)}`,
      values: { "mean of logs": r.logMean, "geometric mean": r.geoMean },
      highlight: "geometric mean",
    },
    {
      label: "5. Brevity penalty",
      caption: r.c >= r.r ? "The candidate is at least as long as the reference, so no penalty." : "The candidate is shorter than the reference, so the score is shrunk by e^(1 − r/c).",
      latex: r.c >= r.r ? T`c=${r.c}\ge r=${r.r}\ \Rightarrow\ \mathrm{BP}=1` : T`\mathrm{BP}=e^{1-${r.r}/${r.c}}=${fmt(r.bp)}`,
      values: { BP: r.bp },
      highlight: "BP",
    },
    {
      label: "6. BLEU",
      caption: "Multiply the brevity penalty by the geometric mean.",
      latex: T`\mathrm{BLEU}=\mathrm{BP}\times\text{geometric mean}=${fmt(r.bp)}\times${fmt(r.geoMean)}=${fmt(r.bleu)}`,
      values: { BP: r.bp, "geometric mean": r.geoMean, BLEU: r.bleu },
      highlight: "BLEU",
    },
  ];
}

/** st = BLEU lab store. Steps rebuild when the lab changes. */
export function buildBleuStepper(body, env, st) {
  const fig = env.visual(body, "stepper-bleu", { title: "One BLEU score, step by step", caption: "Uses the texts from the BLEU lab above. Change them there." });
  const root = h("div");
  fig.append(root);
  const stepper = env.ctx.stepper.createStepper(root, stepsFor(st.get()));
  env.track(st.on((s) => stepper.setSteps(stepsFor(s))));
  env.track(() => stepper.destroy());
}
