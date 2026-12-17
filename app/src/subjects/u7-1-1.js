// 7.1.1 bind. Raw numbers top level; strings in f (4 dp), n (trimmed), s (words). Numbers from js/core.
import { linearScore, majorityBaseline, sigmoid } from "../../../js/core/applications.js";
import { fmtTree } from "./fmt-tree.js";

// Trailing zeros trimmed, true minus sign.
const plain = (x) => String(+x.toFixed(4)).replace("-", "−");
// Signed weight, true minus: "+1.2", "−1".
const signed = (x) => (x < 0 ? `−${plain(-x)}` : `+${plain(x)}`);

// Sigmoid curve range for Intuition.
const CURVE_FROM = -4;
const CURVE_TO = 4;
const CURVE_STEP = 0.5;

// Sum text of one word subset.
function sumText(weights, bias, z) {
  if (!weights.length) return `${plain(bias)} (only the bias)`;
  const terms = [...weights, bias];
  const head = terms.map((t, i) => (i === 0 ? plain(t) : t < 0 ? ` − ${plain(-t)}` : ` + ${plain(t)}`)).join("");
  return `${head} = ${plain(z)}`;
}

export function bind(subject) {
  const D = subject.data;
  const names = Object.keys(D.linear.weights);
  const wl = Object.values(D.linear.weights);
  const b = D.linear.bias;
  const threshold = D.decision.threshold;
  const ALT = D.alternative;
  const lin = linearScore(wl, b);
  const labelOf = (p) => (p >= threshold ? "positive" : "negative");

  // Review words; weighted ones count.
  const tokens = D.review.text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const known = tokens.filter((t) => names.includes(t));
  const unknown = tokens.filter((t) => !names.includes(t));
  if (known.length !== names.length) throw new Error("u7-1-1: the review must hold every weighted word once");

  // e^-z must rebuild core p.
  const expNeg = Math.exp(-lin.z);
  if (Math.abs(1 / (1 + expNeg) - lin.p) > 1e-12) throw new Error("u7-1-1: hand sigmoid differs from the core sigmoid");

  // All word subsets, bit i = word i present.
  const combos = Array.from({ length: 2 ** names.length }, (_, mask) => {
    const on = names.map((_n, i) => Boolean((mask >> i) & 1));
    const ws = wl.filter((_w, i) => on[i]);
    const r = linearScore(ws, b);
    return { mask, on, z: r.z, p: r.p, label: labelOf(r.p), tie: r.p === threshold };
  });
  const comboWords = combos.map((c) => (c.on.some(Boolean) ? names.filter((_n, i) => c.on[i]).join(", ") : "none"));
  const comboSums = combos.map((c) => sumText(wl.filter((_w, i) => c.on[i]), b, c.z));

  const curve = [];
  for (let z = CURVE_FROM; z <= CURVE_TO + 1e-9; z += CURVE_STEP) curve.push({ z, p: sigmoid(z) });

  // Always-positive baseline, half to all-but-one positive.
  const n = D.imbalance.positive + D.imbalance.negative;
  const shares = [];
  for (let positive = Math.ceil(n / 2); positive < n; positive++) {
    const r = majorityBaseline({ positive, negative: n - positive });
    shares.push({ positive, negative: n - positive, accuracy: r.accuracy, negativeRecall: r.negativeRecall, found: r.negativeRecall * (n - positive) });
  }
  const bb = majorityBaseline(D.imbalance);
  const base = { ...bb, found: bb.negativeRecall * D.imbalance.negative };

  // Compute key and slips.
  const alt = linearScore(ALT.weights, ALT.bias);
  const keyed = {
    zOnly: alt.z,
    right: alt.p,
    flipped: sigmoid(-alt.z),
    dropped: linearScore(ALT.weights.map(Math.abs), ALT.bias).p, // the negative weight's sign ignored
  };

  const raw = {
    names,
    w: D.linear.weights,
    b,
    z: lin.z,
    p: lin.p,
    expNeg,
    threshold,
    imb: { ...D.imbalance, n },
    base,
    combos,
    curve,
    shares,
    alt: { ...keyed, z: alt.z, weights: ALT.weights, bias: ALT.bias },
  };

  const s = {
    review: D.review.text,
    tokens: tokens.join(", "),
    known: known.join(", "),
    unknown: unknown.join(", "),
    label: labelOf(lin.p),
    signed: Object.fromEntries(names.map((nm, i) => [nm, signed(wl[i])])),
    comboWords,
    comboSums,
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { plainIntegers: false, format: plain }), s },
    compute: {
      input: { weights: `[${ALT.weights.map(plain).join(", ")}]`, bias: ALT.bias },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { weights: "word weights", bias: "bias" },
    },
  };
}
