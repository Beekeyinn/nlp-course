// 7.2.1 bind. Raw numbers top level; strings in f (4 dp), n (trimmed), s (text). Numbers from js/core.
import { languageShares, sum } from "../../../js/core/applications.js";
import { fmtTree } from "./fmt-tree.js";

// Trailing zeros trimmed.
const plain = (x) => String(+x.toFixed(4));
const list = (a) => a.map(plain).join(", ");

// Slider stops: 0 to 1 in tenths.
const TENTHS = 10;

// Agree within float noise, else the hand steps and the core differ.
const same = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-12);

export function bind(subject) {
  const D = subject.data;
  const { sizes, alphas, names } = D.sampling;
  const [a0, a1] = alphas;
  if (names.length !== sizes.length) throw new Error("u7-2-1: one name per size");
  if (sizes.some((n) => !(n > 0))) throw new Error("u7-2-1: every size must be above 0");

  // Hand steps of the worked example.
  const total = sum(sizes);
  const p = sizes.map((n) => n / total);
  const pow = p.map((x) => x ** a1);
  const powSum = sum(pow);
  const q = languageShares(sizes, a1);
  if (!same(pow.map((x) => x / powSum), q)) throw new Error("u7-2-1: hand shares differ from the core shares");
  if (a0 !== 1 || !same(p, languageShares(sizes, a0))) throw new Error("u7-2-1: the first alpha must be 1, the raw shares");
  const small = sizes.length - 1;

  // Slider stops.
  const steps = Array.from({ length: TENTHS + 1 }, (_, k) => ({ a: k / TENTHS, q: languageShares(sizes, k / TENTHS) }));

  // Published exponents of the two models, same sizes.
  const mb = { a: D.smoothing.mBERT, q: languageShares(sizes, D.smoothing.mBERT) };
  const xl = { a: D.smoothing.XLMR, q: languageShares(sizes, D.smoothing.XLMR) };

  // Compute key and slips; input is data.exercise, not the worked example.
  const ALT = D.exercise;
  if (!Array.isArray(ALT?.sizes) || ALT.sizes.length < 2 || ALT.sizes.some((n) => !(n > 0)) || !(ALT.alpha >= 0)) throw new Error("u7-2-1: data.exercise needs 2 or more sizes above 0 and an alpha from 0");
  const aq = languageShares(ALT.sizes, ALT.alpha);
  const aTotal = sum(ALT.sizes);
  const aP = ALT.sizes.map((n) => n / aTotal);
  const aPow = aP.map((x) => x ** ALT.alpha);
  const last = ALT.sizes.length - 1;
  const keyed = {
    raw: aP[last], // alpha ignored
    uniform: languageShares(ALT.sizes, 0)[last], // alpha 0
    unnormalised: aPow[last], // no division by the sum
    right: aq[last],
  };
  const alt = { sizes: ALT.sizes, alpha: ALT.alpha, p: aP, pow: aPow, powSum: sum(aPow), ...keyed };

  const raw = {
    sizes,
    total,
    names,
    a0,
    a1,
    p,
    pow,
    powSum,
    q,
    qSum: sum(q),
    steps,
    languages: D.languages,
    vocab: D.vocab,
    smooth: D.smoothing,
    mb,
    xl,
    alt,
  };

  const s = {
    names,
    sizes: sizes.join(", "),
    p: list(p),
    pow: list(pow),
    q: list(q),
    lift: (q[small] / p[small]).toFixed(1),
    vocab: Object.fromEntries(Object.entries(D.vocab).map(([k, v]) => [k, v.toLocaleString("en-US")])),
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), s },
    compute: {
      input: { sizes: `[${ALT.sizes.join(", ")}]`, alpha: ALT.alpha },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { sizes: "language sizes", alpha: "sampling exponent" },
    },
  };
}
