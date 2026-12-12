// Perplexity lab: sentence probability as a chain, PP as exp(cross-entropy), PP versus k, and the k-sided die.
import { effectiveBranching, entropy, loadedDie, perplexityCurve, sentencePerplexity, sentenceTokens, unknownTokens } from "../../core/ngram.js";
import { dfn, h, store } from "../../ui/dom.js";
import { checkField, controls, rangeField } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { CAP_HINT, cappedInput } from "./lists.js";
import { modelOfNg } from "./ngram-lab.js";

const KS = Array.from({ length: 100 }, (_, i) => (i + 1) * 0.02); // 0.02 .. 2
const finite = (x) => (Number.isFinite(x) ? x : NaN);
// ±∞ is the right answer when a pair was never seen (P = 0): spell it out instead of a bare symbol.
const inf = (x) => (x === Infinity ? "∞ (unseen n-gram, P = 0)" : x === -Infinity ? "−∞ (unseen n-gram, P = 0)" : x);

export function buildPerplexity(body, env, ng) {
  const { ctx } = env;
  const fig = env.visual(body, "perplexity", {
    title: "How surprised is the model?",
    caption: `Type a sentence the corpus never saw. ${dfn("perplexity")} is the sentence probability turned into surprise per word: PP = P(w₁…w_N)^(−1/N). The line shows how the smoothing k changes it; the dashed line is a model that guesses uniformly.`,
  });
  const test = cappedInput(ng.get().test, "Test sentence", (v) => ng.set({ test: v }), { placeholder: "e.g. You love NLP" });
  // data-allow-na: unseen n-grams legitimately give P = 0, ln P = −∞ and PP = ∞ (worded in each value).
  const dl = h("dl", { class: "st-values", "data-allow-na": "" });
  const plotEl = h("div", { class: "plot-slot" });
  fig.append(controls(h("label", { class: "fld fld-grow" }, h("span", { class: "fld-l" }, "Test sentence"), test, h("span", { class: "fld-note" }, CAP_HINT))), h("div", { class: "lab-grid" }, dl, plotEl));

  let plot = null;
  function render(s) {
    const m = modelOfNg(s);
    if (m.V === 0) return renderValues(dl, { "V (word types)": "0" });
    const tokens = sentenceTokens(s.test, { boundary: s.boundary });
    const r = sentencePerplexity(m, tokens, s.k);
    const unknown = unknownTokens(m, tokens);
    const at = (k) => sentencePerplexity(m, tokens, k).perplexity;

    const factorVals = Object.fromEntries(r.factors.map((f, i) => [`${i + 1}. P(${f.next} | ${f.prev})`, f.p]));
    renderValues(
      dl,
      {
        "test tokens": tokens.join(" "),
        "words the corpus never saw": unknown.join(", ") || "none",
        ...factorVals,
        "P(sentence), the product": r.prob,
        "ln P(sentence)": inf(r.logProb),
        "N (words predicted)": String(r.N),
        "cross-entropy, bits per word": inf(r.crossEntropyBits),
        "cross-entropy, nats per word": inf(r.crossEntropyNats),
        "perplexity = 2^bits = e^nats": inf(r.perplexity),
        "perplexity at k = 0 (MLE)": inf(at(0)),
        "perplexity at k = 1 (Laplace)": inf(at(1)),
        "uniform guessing: perplexity = V": String(m.V),
      },
      ["perplexity = 2^bits = e^nats"],
    );

    const pp = perplexityCurve(m, tokens, KS).map(finite);
    const pts = KS.map((k, i) => [k, pp[i]]).filter((p) => Number.isFinite(p[1]));
    const top = Math.max(m.V, ...pts.map((p) => p[1]));
    const series = [
      { name: "bigram model", points: pts, colorVar: "--c-prob" },
      { name: "uniform", points: [[0, m.V], [2, m.V]], colorVar: "--ink-muted", dash: true },
    ];
    const marks = s.k >= 0.02 && s.k <= 2 && Number.isFinite(r.perplexity) ? [{ x: s.k, y: r.perplexity, label: `k = ${fmt(s.k, 2)}`, colorVar: "--ink" }] : [];
    const opts = { xDomain: [0, 2], yDomain: [0, Math.ceil(top * 1.1)], xLabel: "smoothing k", yLabel: "perplexity", title: "Perplexity of the test sentence against k", marks };
    if (plot) plot.update(series, opts);
    else plot = ctx.plots.linePlot(plotEl, series, opts);
  }
  ng.on(render);
  render(ng.get());
}

/** Branching-factor die. Loaded die: face 1 has chance p, the rest share the remainder. */
export function buildDie(body, env, ng) {
  const { ctx } = env;
  const st = store({ sides: 6, fair: true, p: 0.5 });
  const fig = env.visual(body, "branching-die", {
    title: "Perplexity as a branching factor",
    caption: `A fair die with k faces has perplexity k: at every roll the model is torn between k equally likely outcomes. A ${dfn("loaded die", "loaded")} die is less surprising, so its perplexity is smaller than its number of faces.`,
  });
  const sides = rangeField("Faces k", { min: 2, max: 12, step: 1, value: 6 }, (v) => st.set({ sides: v }));
  const fair = checkField("Fair die", true, (v) => st.set({ fair: v }));
  const loaded = rangeField("Chance of face 1", { min: 0.05, max: 0.95, step: 0.05, value: 0.5, show: (v) => v.toFixed(2) }, (v) => st.set({ p: v }));
  const barEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values", "data-allow-na": "" }); // "mine" is ∞ when the test sentence has an unseen pair
  fig.append(controls(sides.el, fair.el, loaded.el), h("div", { class: "lab-grid" }, dl, barEl));

  let bars = null;
  function render() {
    const d = st.get();
    const probs = loadedDie(d.sides, d.fair ? 1 / d.sides : d.p);
    loaded.input.disabled = d.fair;
    const m = modelOfNg(ng.get());
    const tokens = sentenceTokens(ng.get().test, { boundary: ng.get().boundary });
    const mine = m.V ? sentencePerplexity(m, tokens, ng.get().k).perplexity : NaN;
    const labels = probs.map((_, i) => String(i + 1));
    if (bars) bars.update(probs, { labels });
    else bars = ctx.plots.barChart(barEl, probs, { labels, colorVar: "--c-prob", domain: [0, 1], decimals: 3, title: "Probability of each face" });
    renderValues(
      dl,
      {
        "faces k": String(d.sides),
        "entropy H, bits per roll": entropy(probs, 2),
        "perplexity of the die = 2^H": effectiveBranching(probs),
        "your model on the test sentence is as unsure as a fair die with this many faces": inf(mine),
      },
      ["perplexity of the die = 2^H"],
    );
  }
  st.on(render);
  ng.on(render);
  render();
}
