// Lab 5: POS tagging with an editable HMM. Edit tables and words; trellis, best path and brute-force check follow.
import { DEFAULT_HMM, allPaths, forwardProb, isDistribution, obsIndex, ratio, viterbi } from "../../core/preprocessing.js";
import { fmt } from "../../ui/format.js";
import { dfn, h, store } from "../../ui/dom.js";
import { scrollRegion, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { matrixTable } from "./parts.js";
import { drawTrellis } from "./trellis.js";

const int = (x) => fmt(x, 0);

/** Shared HMM state for the lab, the stepper, the flows and the problems. view() derives everything from js/core. */
export function createHmmModel() {
  const st = store({ hmm: structuredClone(DEFAULT_HMM), words: ["they", "can", "fish", ""], log: false });
  function view(s = st.get()) {
    const words = s.words.filter(Boolean);
    const obs = obsIndex(s.hmm, words);
    return { ...s, words, obs, vit: viterbi(s.hmm, obs, { log: s.log }), paths: allPaths(s.hmm, obs), total: forwardProb(s.hmm, obs) };
  }
  return { st, view };
}

const sumText = (row) => `${fmt(row.reduce((a, b) => a + b, 0), 4)} ${isDistribution(row) ? "ok" : "not 1"}`;

export function buildPos(body, env, model) {
  const { st } = model;
  const { hmm } = st.get();
  const fig = env.visual(body, "pos-hmm", {
    title: "POS tagging with a hidden Markov model",
    caption: `The ${dfn("hidden state", "hidden states")} are tags, the words are what we see. ${dfn("transition probability", "Transitions")} a<sub>ij</sub> say which tag follows which, ${dfn("emission probability", "emissions")} b<sub>j</sub>(w) say which words a tag produces. ${dfn("Viterbi algorithm", "Viterbi")} finds the best tag sequence. Edit any number or word. Rows need not sum to 1 for the algorithm to run, but they should.`,
  });

  const opts = hmm.vocab.map((w) => [w, w]);
  const wordSel = [0, 1, 2, 3].map((i) => selectField(`Word ${i + 1}${i === 3 ? " (optional)" : ""}`, i === 3 ? [["", "none"], ...opts] : opts, st.get().words[i], (w) => st.set({ words: st.get().words.map((x, k) => (k === i ? w : x)) })));
  const spaceF = selectField("Arithmetic", [["prob", "probabilities (multiply)"], ["log", "log probabilities (add)"]], "prob", (v) => st.set({ log: v === "log" }));
  const pi = matrixTable("Start probabilities π", [hmm.pi], { rowLabels: ["π"], colLabels: hmm.states, onChange: (M) => st.set({ hmm: { ...st.get().hmm, pi: M[0] } }), sums: true });
  const A = matrixTable("Transitions a: row = previous tag, column = next tag", hmm.A, { rowLabels: hmm.states, colLabels: hmm.states, cornerLabel: "from \\ to", onChange: (M) => st.set({ hmm: { ...st.get().hmm, A: M } }), sums: true });
  const B = matrixTable("Emissions b: row = tag, column = word", hmm.B, { rowLabels: hmm.states, colLabels: hmm.vocab, cornerLabel: "tag \\ word", onChange: (M) => st.set({ hmm: { ...st.get().hmm, B: M } }), sums: true });
  const host = scrollRegion("Viterbi trellis; scrolls sideways when narrow");
  // data-allow-na: a path of probability 0 gives -∞ in log mode and "—" for its share of the total; both are worded below.
  const dl = h("dl", { class: "st-values", "data-allow-na": "" });
  fig.append(
    h("div", { class: "ctl-row" }, ...wordSel.map((f) => f.el), spaceF.el),
    h("div", { class: "hmm-tables" }, pi.el, A.el, B.el),
    host,
    dl,
  );

  function render() {
    const v = model.view();
    pi.setSums([sumText(v.hmm.pi)]);
    A.setSums(v.hmm.A.map((r) => sumText(r)));
    B.setSums(v.hmm.B.map((r) => sumText(r)));
    drawTrellis(host, { hmm: v.hmm, words: v.words, vit: v.vit, log: v.log }, { hops: v.words.length - 1 });
    const best = v.paths[0];
    const second = v.paths[1];
    // The Arithmetic select changes this line: same best path, scored by multiplying or by adding logs.
    const score = v.log
      ? Number.isFinite(v.vit.bestLog) ? `${fmt(v.vit.bestLog, 2)} (log)` : "−∞ (log; the best path has probability 0)"
      : `${fmt(v.vit.bestProb, 4)} (probability)`;
    renderValues(dl, {
      "sentence": v.words.join(" "),
      "best tag sequence (Viterbi)": v.vit.tags.join(" "),
      "best path score": score,
      "probability of the best path": fmt(v.vit.bestProb, 6),
      "ln of that probability": fmt(v.vit.bestLog, 4),
      "paths checked by brute force": int(v.paths.length),
      "brute force finds the same probability": best && Math.abs(best.prob - v.vit.bestProb) < 1e-12 ? "yes" : "no",
      "runner-up path": second ? `${second.tags.join(" ")}, ${fmt(second.prob, 6)}` : "none",
      "probability of the words over all paths": fmt(v.total, 6),
      "best path's share of that total": fmt(ratio(v.vit.bestProb, v.total), 4),
    }, ["best tag sequence (Viterbi)", "probability of the best path"]);
  }
  const off = st.on(render);
  env.track(off);
  render();
}
