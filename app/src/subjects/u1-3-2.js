// 1.3.2 bind(): raw numbers + f (4 dp) + c (thousands) + s (strings only: tags, words, lists, chains; tests skip s) + compute.
// Input = toy HMM from core; text file has no data, so no argument.
import { DEFAULT_HMM as HMM, allPaths, forwardProb, obsIndex, underflow, viterbi } from "../../../js/core/hmm.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
const WORDS = ["they", "can", "fish"]; // worked example
const VAR_WORDS = [...WORDS, "run"]; // exam variant: one more word
const ALT_WORDS = ["they", "can", "run"]; // compute question: not the worked sentence
const UNSEEN_WORDS = ["they", "jump", "fish"]; // jump is not in the emission table
const LONG_T = 10; // longest length on the cost chart and in the T = 10 check
const UNDER = { base: 0.1, n: 400 }; // underflow pitfall in theory

const N = HMM.states.length;
const sum = (v) => v.reduce((t, x) => t + x, 0);
const run = (words) => {
  const obs = obsIndex(HMM, words);
  return { obs, vit: viterbi(HMM, obs) };
};
const steps = (t) => t * N * N;
// 0.00378, not 0.0038: exam variant values need more than 4 decimals to tell the two last-column cells apart.
const trim = (x) => String(Number(x.toFixed(8)));

export function bind() {
  const main = run(WORDS);
  const { delta, psi, cand, path, last, bestProb } = main.vit;
  const T = WORDS.length;
  const every = allPaths(HMM, main.obs);
  const variant = run(VAR_WORDS);
  const alt = run(ALT_WORDS);
  const unseen = run(UNSEEN_WORDS);
  const long = underflow(UNDER.base, UNDER.n);

  // cand[0] and psi[0] are null in the core (no earlier word): drop them, so index k means word k + 2.
  const candidates = cand.slice(1);
  const pick = candidates.map((col) => col.map((row) => Math.max(...row))); // kept candidate per cell, before the emission
  const back = psi.slice(1); // back-pointer tag index per cell, word k + 2

  const costT = Array.from({ length: LONG_T }, (_, i) => i + 1);
  const altNoEmission = Math.max(...alt.vit.cand[2].flat()); // best candidate into the last word, emission forgotten
  const altForward = forwardProb(HMM, alt.obs); // sum over every chain: the forward algorithm

  const raw = {
    nTags: N,
    T,
    pi: HMM.pi,
    A: HMM.A,
    B: HMM.B,
    delta,
    candidates,
    pick,
    back,
    path,
    last,
    bestProb,
    candSum: sum(candidates[1][1]), // third word, tag VB: the three candidates added (a wrong keep)
    cells: T * N,
    paths: every.length,
    steps: steps(T),
    perWord: N * N,
    bruteBest: every[0].prob,
    // Cost chart and the T = 10 check.
    tMax: LONG_T,
    longT: LONG_T,
    costT,
    costPaths: costT.map((t) => N ** t),
    costSteps: costT.map(steps),
    pathsLong: N ** LONG_T,
    stepsLong: steps(LONG_T),
    stepsLinear: LONG_T * N, // T N: N squared forgotten
    pathsFlipped: LONG_T ** N, // T^N: base and exponent swapped
    // Underflow and unseen-word pitfalls in theory.
    underBase: UNDER.base,
    underN: UNDER.n,
    longDirect: long.direct,
    longLog: long.log,
    unseenProb: unseen.vit.bestProb,
    // Exam variant: they can fish run.
    varT: VAR_WORDS.length,
    varDelta: variant.vit.delta,
    varBest: variant.vit.bestProb,
    varPaths: allPaths(HMM, variant.obs).length,
    varSteps: steps(VAR_WORDS.length),
    varCand: variant.vit.cand[3][1], // candidates into VB at the last word: from PRP, VB, NN
    // Exam checker keys: one flat answer per part, in the order the part asks (tag index + 1: 1 PRP, 2 VB, 3 NN).
    examLast: [...delta[T - 1], bestProb],
    examTags: path.map((j) => j + 1),
    varLast: [...variant.vit.delta[VAR_WORDS.length - 1], variant.vit.bestProb],
    varTags: variant.vit.path.map((j) => j + 1),
    // Compute-question explanations.
    alt: {
      lastPRP: alt.vit.delta[2][0],
      lastVB: alt.vit.delta[2][1],
      lastNN: alt.vit.delta[2][2],
      best: alt.vit.bestProb,
      forward: altForward,
      noEmission: altNoEmission,
      paths: allPaths(HMM, alt.obs).length,
    },
  };

  const plain = (row) => row.join(", ");
  const grouped = (n) => n.toLocaleString("en-US");
  const vitVar = variant.vit;
  const s = {
    tags: HMM.states,
    tagList: plain(HMM.states),
    vocab: plain(HMM.vocab),
    words: WORDS,
    sentence: WORDS.join(" "),
    varSentence: VAR_WORDS.join(" "),
    pi: plain(HMM.pi),
    A: HMM.A.map(plain),
    B: HMM.B.map(plain),
    // Back-pointer tag name per cell; the first word has none. A cell scoring 0 has no real pointer (ties pick the lowest index).
    // Winning candidate per cell, word k + 2: "0.4200 = 0.6000 × 0.7, from PRP" (earlier score times the transition).
    win: candidates.map((col, k) =>
      col.map((row, j) => {
        const i = back[k][j];
        return `${fmt(row[i])} = ${fmt(delta[k][i])} × ${HMM.A[i][j]}, from ${HMM.states[i]}`;
      }),
    ),
    from: psi.map((row, t) => row.map((i) => (t === 0 ? "start" : HMM.states[i]))),
    path: main.vit.tags,
    tagLine: main.vit.tags.join(" "),
    last: HMM.states[last],
    bruteTags: every[0].tags.join(" "),
    longLog1: fmt(long.log, 1),
    varTagLine: vitVar.tags.join(" "),
    varLastVB: trim(vitVar.delta[3][1]),
    varLastNN: trim(vitVar.delta[3][2]),
    varBestText: trim(vitVar.bestProb),
    altWords: ALT_WORDS.join(" "),
  };
  const c = {
    pathsLong: grouped(raw.pathsLong),
    pathsFlipped: grouped(raw.pathsFlipped),
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [raw.alt.lastNN, raw.alt.best, raw.alt.forward, raw.alt.noEmission].sort((a, b) => a - b);

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), c, s },
    compute: { input: { words: s.altWords }, options, labels: { words: "sentence" } },
  };
}
