// 5.3.3 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, thousands strings under values.c, display strings under values.s. Every number comes from js/core.
import { moeRoute, scalingBudget, trainingFlops } from "../../../js/core/foundation.js";
import { fmtVec } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Compute input: not the worked example (8 experts). Equal scores give the share from the counts alone.
const ALT = { experts: 16, topK: 2 };
// Check question 2 input: not the worked 7 billion.
const CHIN_N = 1e9;

const thousands = (n) => n.toLocaleString("en-US");

// Standard form, three significant digits, trailing zeros dropped: 5.88e21 -> { mant: "5.88", exp: 21 }.
// fmt() prints 5.88e21 as "5.88e+21" and toLocaleString as 22 digits, so a budget never goes through either: mantissa string + exponent number.
const sci = (x) => {
  const [m, e] = x.toExponential(2).split("e");
  return { mant: String(Number(m)), exp: Number(e) };
};
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n) => String(n).replace(/\d/g, (d) => SUP[d]);

export function bind(subject) {
  const { scaling, moe, examples: ex, facts } = subject.data;
  const tpp = facts.tokensPerParam.value;
  const ops = facts.opsPerParamToken.value;
  const { N, D, C } = scalingBudget(scaling.N, tpp);

  // Hand route to C: multiply the leading numbers, add the exponents, then move the point. Must land on the core's C.
  const sn = sci(N);
  const sd = sci(D);
  const sc = sci(C);
  const prod = Number((ops * Number(sn.mant) * Number(sd.mant)).toFixed(6));
  const expSum = sn.exp + sd.exp;
  const shift = Math.floor(Math.log10(prod));
  if (sc.exp !== expSum + shift || Math.abs(prod / 10 ** shift - Number(sc.mant)) > 1e-9) throw new Error("u5-3-3: hand route to C disagrees with scalingBudget");

  // Doubling the parameters at a fixed tokens-per-parameter ratio: C grows by this factor (an integer, rounded to drop float noise).
  const dbl = { ratio: Math.round(scalingBudget(2 * N, tpp).C / C) };

  // Worked routing: expert numbers run from 1 on the page, indices from 0 here.
  const { experts, topK } = moe;
  const scores = ex.router;
  if (scores.length !== experts) throw new Error("u5-3-3: router scores must have one entry per expert");
  const route = moeRoute(scores, topK);
  const chosenProbs = route.chosen.map((i) => route.probs[i]);
  const keptSum = chosenProbs.reduce((t, p) => t + p, 0);

  // Compute question: share of expert weights for ALT, and the three common slips.
  const flat = (n) => new Array(n).fill(0);
  const alt = {
    idle: ALT.experts - ALT.topK,
    share: moeRoute(flat(ALT.experts), ALT.topK).share,
    one: moeRoute(flat(ALT.experts), 1).share, // top 1 instead of top 2
    leftOver: ALT.topK / (ALT.experts - ALT.topK), // divided by the experts that do not run
    inverted: ALT.experts / ALT.topK, // ratio upside down
  };

  // Check question 2: Chinchilla budget for 1 billion parameters; ascending, right one last.
  const chin = scalingBudget(CHIN_N, tpp);
  const chinOpts = [
    trainingFlops(CHIN_N, tpp), // D taken as 20 tokens in all
    trainingFlops(CHIN_N, CHIN_N), // D = N
    CHIN_N * chin.D, // factor 6 left out
    chin.C,
  ].map(sci);

  // C stays out of `raw`: fmtTree would print f.C as "5.88e+21". Read it as mantissa (values.s.Cmant) and exponent (values.Cexp).
  const raw = {
    N,
    D,
    tokensPerParam: tpp,
    opsPerToken: ops,
    base: 10,
    // Scientific pieces for the hand route.
    Nexp: sn.exp,
    Dexp: sd.exp,
    Cexp: sc.exp,
    expSum,
    // Published ratio behind the rule of thumb: the paper's own model.
    chinRatio: facts.chinchillaTokens.value / facts.chinchillaParams.value,
    // Worked mixture of experts routing.
    experts,
    topK,
    expertsIdle: experts - topK,
    scores,
    probs: route.probs,
    chosen: route.chosen,
    chosenNo: route.chosen.map((i) => i + 1),
    chosenProbs,
    routerExpSum: scores.reduce((t, x) => t + Math.exp(x), 0), // softmax divisor
    keptSum,
    weights: route.weights,
    share: route.share,
    sharePct: route.share * 100,
    // Check question 2.
    chinN: CHIN_N,
    chinD: chin.D,
    chinExp: chinOpts.map((o) => o.exp),
    dbl,
    alt,
  };

  // values.s = display strings: mantissas (Nmant, Dmant, prodMant, Cmant, chinMant), Csup "5.88 × 10²¹" for boxes, Cwords for the In and Out strip.
  // scores at one decimal, probs at four. Strings among the values (facts unit and cite) are labels, not numbers.
  const s = {
    Nmant: sn.mant,
    Dmant: sd.mant,
    Cmant: sc.mant,
    prodMant: String(prod),
    Csup: `${sc.mant} × 10${sup(sc.exp)}`,
    Cwords: `${sc.mant} × 10 to the power ${sc.exp}`,
    sharePct: String(Number(raw.sharePct.toFixed(4))), // percent without float noise
    scores: fmtVec(scores, 1),
    exps: fmtVec(scores.map(Math.exp)),
    probs: fmtVec(route.probs),
    chinMant: chinOpts.map((o) => o.mant),
  };

  // Thousands separators for counts of 10,000 and up. Never C.
  const c = {
    N: thousands(N),
    D: thousands(D),
    chinN: thousands(CHIN_N),
    chinD: thousands(chin.D),
    chinParams: thousands(facts.chinchillaParams.value),
    chinTokens: thousands(facts.chinchillaTokens.value),
  };

  // Ascending: top 1, right, left over, inverted.
  const options = [alt.one, alt.share, alt.leftOver, alt.inverted];

  return {
    values: { ...raw, C, facts, f: fmtTree(raw), c, s },
    compute: { input: { experts: ALT.experts, topK: ALT.topK }, options, labels: { experts: "experts", topK: "experts used per token" } },
  };
}
