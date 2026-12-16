// 3.3.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core/lstm.js applied to subject.data; calc.js is not imported (it pulls in all nine u3 text files).
import { clipByNorm, clipByValue, l2Norm } from "../../../js/core/clipping.js";
import { cellPath, cumProd, stepsToFall, tanhPrime } from "../../../js/core/lstm.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: not the worked example (0.6, 10), so the answer cannot be recalled.
const ALT = { factor: 0.7, steps: 8 };

// factor ** n by repeated multiplication, the same path the BPTT product takes.
const pow = (f, n) => cumProd(Array(n).fill(f)).at(-1);

export function bind(subject) {
  const D = subject.data;
  const { r, steps: ns, threshold, explode, explodeSteps } = D.factors;
  const { whh, hs } = D.rnnExam;
  const { fs, ws, slopes: pathSlopes } = D.path;
  const g = D.gates;
  const cl = clipByNorm(D.clip.g, D.clip.tau);
  const kept = clipByNorm(D.clip.g, D.clip.bigTau);

  const slopes = hs.map(tanhPrime);
  const factors = slopes.map((s) => whh * s);
  const running = cumProd(factors);
  const product = running.at(-1);
  const rnnFactors = ws.map((w, j) => w * pathSlopes[j]);
  // Whole steps: raw 9.0152 for 0.6 and 0.01, so the first step strictly below the line is 10.
  const firstBelow = Math.ceil(stepsToFall(r, threshold));

  const alt = {
    right: pow(ALT.factor, ALT.steps),
    over: pow(ALT.factor, ALT.steps + 1),
    divided: ALT.factor / ALT.steps,
    times: ALT.factor * ALT.steps,
    plus: ALT.steps + 1,
  };

  const raw = {
    r,
    // Step counts of the old chart: 5, 10 and 20. decay.2 prints 0.0000 at 4 dp, so no text prints it.
    ns,
    decay: ns.map((n) => pow(r, n)),
    dividedBy: r / ns[1], // distractor: the factor divided by the step count
    gateAtN: pow(g.f1, ns[1]), // distractor: a larger factor over the same steps
    threshold,
    firstBelow,
    beforeBelow: firstBelow - 1,
    atBefore: pow(r, firstBelow - 1),
    atFirst: pow(r, firstBelow),
    explodeF: explode,
    explodeN: explodeSteps,
    exploded: pow(explode, explodeSteps),
    whh,
    hs,
    gap: hs.length,
    slopes,
    factors,
    running,
    product,
    gonePercent: Math.round(100 * (1 - product)),
    fs,
    lstmPath: cellPath(fs, 0, fs.length),
    ws,
    pathSlopes,
    rnnFactors,
    rnnRunning: cumProd(rnnFactors),
    rnnPath: cumProd(rnnFactors).at(-1),
    beltRunning: cumProd(fs),
    f1: g.f1,
    f2: g.f2,
    gateRnn: g.rnn,
    gateSteps: g.steps,
    gateLongSteps: g.longSteps,
    gateShort: pow(g.f1, g.steps),
    gateLong: pow(g.f2, g.longSteps),
    rnnShort: pow(g.rnn, g.steps),
    alt,
    // Gradient clipping: worked [3, 4] at tau 1, and the same gradient under a threshold above its length.
    clip: {
      g: D.clip.g,
      tau: D.clip.tau,
      bigTau: D.clip.bigTau,
      norm: cl.norm,
      scale: cl.scale,
      clipped: cl.clipped,
      clippedNorm: l2Norm(cl.clipped),
      byValue: clipByValue(D.clip.g, D.clip.tau),
    },
    clipNorm: cl.norm,
    clipScale: cl.scale,
    clipped: cl.clipped,
    clipKept: kept.clipped,
  };

  // Right value plus three mistakes (one step too many, divide by the steps, multiply by the steps), ordered like the text's options and why (ascending here); each key keeps its own why. Right value is index 1.
  const keyed = {
    over: alt.over,
    right: alt.right,
    divided: alt.divided,
    times: alt.times,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  // fc: clip numbers with whole numbers kept plain ("5", not "5.0000").
  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), fc: fmtTree(raw.clip) }, compute: { input: { ...ALT }, options, optionKeys, labels: { factor: "factor", steps: "steps" } } };
}
