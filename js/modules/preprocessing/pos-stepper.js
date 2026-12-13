// Step-through: fill the Viterbi trellis column by column, then follow the back-pointers. Follows the lab's HMM and words.
import { lnProb } from "../../core/preprocessing.js";
import { fmt } from "../../ui/format.js";
import { T, h } from "../../ui/dom.js";
import { scrollRegion } from "../../ui/forms.js";
import { drawTrellis } from "./trellis.js";

const argmax = (v) => v.reduce((k, x, i) => (x > v[k] ? i : k), 0);

export function stepsFor(v) {
  const { hmm, words, obs, vit, log } = v;
  const n = words.length;
  const names = hmm.states;
  const f = (x) => fmt(x, log ? 3 : 4);
  const val = (x) => (log ? lnProb(x) : x);
  const op = log ? " + " : " × ";
  const emission = (j, t) => (obs[t] >= 0 ? hmm.B[j][obs[t]] : 0);
  const steps = [];

  steps.push({
    label: `1. Word 1: ${words[0]}`,
    caption: `Start: every tag j gets ${log ? "ln π_j + ln b_j" : "π_j × b_j"}(${words[0]}), the chance of starting with that tag and then producing the first word.`,
    latex: log ? T`\ln\delta_1(j)=\ln\pi_j+\ln b_j(w_1)` : T`\delta_1(j)=\pi_j\,b_j(w_1)`,
    values: Object.fromEntries(names.map((name, j) => [`δ1(${name})`, `${f(val(hmm.pi[j]))}${op}${f(val(emission(j, 0)))} = ${f(vit.delta[0][j])}`])),
    highlight: `δ1(${names[argmax(vit.delta[0])]})`,
    view: { filled: 1, now: 0 },
  });

  for (let t = 1; t < n; t++) {
    const best = argmax(vit.delta[t]);
    steps.push({
      label: `${t + 1}. Word ${t + 1}: ${words[t]}`,
      caption: `For each tag, keep only the best earlier tag (the maximum), ${log ? "add" : "multiply by"} the emission of "${words[t]}", and remember the winner as a back-pointer.`,
      latex: log
        ? T`\delta_t(j)=\max_i\big[\delta_{t-1}(i)+\ln a_{ij}\big]+\ln b_j(w_t)`
        : T`\delta_t(j)=\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]\,b_j(w_t),\quad \psi_t(j)=\arg\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]`,
      values: Object.fromEntries(
        names.map((name, j) => {
          const alive = log ? Number.isFinite(vit.delta[t][j]) : vit.delta[t][j] > 0;
          return [`δ${t + 1}(${name})`, `max(${vit.cand[t][j].map(f).join(", ")})${op}${f(val(emission(j, t)))} = ${f(vit.delta[t][j])}${alive ? `, from ${names[vit.psi[t][j]]}` : ", unreachable"}`];
        }),
      ),
      highlight: `δ${t + 1}(${names[best]})`,
      view: { filled: t + 1, now: t },
    });
  }

  steps.push({
    label: `${n + 1}. Best last tag`,
    caption: `The largest value in the last column is the probability of the best whole path: ${fmt(vit.bestProb, 6)}, ending in ${names[vit.last]}.`,
    latex: T`\hat t_T=\arg\max_j\delta_T(j)`,
    values: { "last column": vit.delta[n - 1].map((x) => f(x)).join(", "), "best last tag": names[vit.last], "probability of the best path": fmt(vit.bestProb, 6) },
    highlight: "best last tag",
    view: { filled: n, now: -1, hops: 0 },
  });

  for (let k = 1; k < n; k++) {
    const t = n - 1 - k;
    steps.push({
      label: `${n + 1 + k}. Back-pointer ${k}`,
      caption: `At word ${t + 2} the tag is ${names[vit.path[t + 1]]}. Its back-pointer says the tag at word ${t + 1} was ${names[vit.path[t]]}.`,
      latex: T`\hat t_{t-1}=\psi_t(\hat t_t)`,
      values: { "tags so far, last word first": vit.path.slice(t).reverse().map((j) => names[j]).join(", ") },
      highlight: "tags so far, last word first",
      view: { filled: n, now: -1, hops: k },
    });
  }
  return steps;
}

export function buildPosStepper(body, env, model) {
  const fig = env.visual(body, "viterbi-steps", {
    title: "Fill the trellis, then follow the back-pointers",
    caption: "Uses the model and words from the lab above. Dashed lines are the candidates being compared; a solid line is the winner; the heavy line is the final best path.",
  });
  const host = scrollRegion("Viterbi trellis; scrolls sideways when narrow");
  const root = h("div");
  fig.append(host, root);
  let v = model.view();
  const paint = (step) => drawTrellis(host, { hmm: v.hmm, words: v.words, vit: v.vit, log: v.log }, step.view);
  const stepper = env.ctx.stepper.createStepper(root, stepsFor(v), { onStep: paint });
  const off = model.st.on(() => {
    v = model.view();
    stepper.setSteps(stepsFor(v));
  });
  env.track(() => {
    off();
    stepper.destroy();
  });
}
