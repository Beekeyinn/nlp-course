/* Ethics core. Pure, no DOM, no imports. vec = number[], table = {tp,fp,fn,tn}.
 * API contract per export (test agent reads).
 *
// Exports (signature -> semantics)
// -- vectors --
// dot(a, b) -> sum a_i b_i
// norm(a) -> Euclidean length
// cosine(a, b) -> dot / (|a||b|); NaN if either is the zero vector
// meanVector(vs) -> componentwise mean of the rows of vs; [] -> []
// mean(x) -> arithmetic mean of a number list; [] -> NaN
// sampleStd(x) -> sample standard deviation (divide by n-1); NaN if n < 2
// -- embedding association (WEAT-style, Caliskan et al. 2017; not covered in slides) --
// association(w, A, B) -> s(w,A,B) = mean_{a in A} cos(w,a) - mean_{b in B} cos(w,b)
// weat(X, Y, A, B) -> { sX[], sY[], meanX, meanY, std, effect, stat }
//   sX[i] = s(X[i],A,B); sY likewise; std = sampleStd over sX then sY together;
//   effect d = (meanX - meanY) / std, NaN when std < 1e-9 (every score equal, so d is not defined);
//   stat S = sum(sX) - sum(sY)
// genderDirection(A, B) -> unit vector along mean(A) - mean(B); zeros of the same length if that difference is ~0 (norm < 1e-12)
// projectOut(v, g) -> v - (v . ĝ) ĝ with ĝ = g / |g|; g = 0 -> copy of v
// debias(V, g) -> V.map(v => projectOut(v, g))
// nearest(i, V, k) -> indices of the k rows most cosine-similar to row i (i excluded); ties by lower index; NaN last
// neighbourPurity(V, groups, k = 2) -> mean over rows i of (share of nearest(i, V, k) with the same group label)
// clusterGap(V, groups) -> mean cosine over same-group pairs minus mean cosine over different-group pairs (i < j)
// -- fairness (two groups, confusion tables; standard definitions, not covered in slides) --
// groupRates(t) -> { n, base, selection, tpr, fpr, ppv, accuracy }; NaN where the denominator is 0
//   base = (tp+fn)/n, selection = (tp+fp)/n, tpr = tp/(tp+fn), fpr = fp/(fp+tn), ppv = tp/(tp+fp), accuracy = (tp+tn)/n
// fairnessGaps(a, b) -> { demographicParity, equalOpportunity, fprGap, equalisedOdds, predictiveParity, accuracyGap, disparateImpact }
//   differences are group a minus group b (selection, tpr, fpr, ppv, accuracy); equalisedOdds = max(|tprGap|, |fprGap|);
//   disparateImpact = min(selection) / max(selection) (the four-fifths ratio); NaN propagates
// withinTolerance(gaps, eps) -> { demographicParity, equalOpportunity, equalisedOdds, predictiveParity: true|false|null (null = NaN), fourFifths: ratio >= 0.8 }; |gap| <= eps
// impliedFpr(base, tpr, ppv) -> base/(1-base) * (1-ppv)/ppv * tpr   (FPR forced by equal TPR and PPV)
// impliedPpv(base, tpr, fpr) -> base*tpr / (base*tpr + (1-base)*fpr); NaN if the denominator is 0
// tableFromRates({ n = 1000, base, tpr, fpr }) -> { tp, fp, fn, tn } expected counts (may be fractional)
// impossibility({ baseA, baseB, tpr, mode, shared, n = 1000 }) -> { a, b, gaps, feasible }
//   mode "ppv": shared = common PPV, each group's FPR = impliedFpr(base, tpr, shared); mode "fpr": shared = common FPR
//   a, b = { base, fpr, table, rates, feasible }; feasible = 0 <= fpr <= 1 for that group; gaps = fairnessGaps(a.table, b.table)
// tableAtThreshold(scores, labels, thr) -> { tp, fp, fn, tn }; predict 1 when score >= thr; labels are 0/1
// -- environment (training cost; not covered in slides) --
// GRID_PRESETS -> [{ id, label, gramsPerKwh }] illustrative grid carbon intensities in g CO2e per kWh (hydro-heavy 30, world average 450, coal-heavy 800)
// trainingEnergyKwh({ gpus, watts, hours, pue }) -> gpus * watts/1000 * hours * pue   (kWh)
// co2Kg(kwh, gramsPerKwh) -> kwh * gramsPerKwh / 1000   (kg CO2e)
// trainingFlops(params, tokens) -> 6 * params * tokens   (rule of thumb for dense transformer training)
// flopsPerToken(params) -> 6 * params
// tokensPerParam(params, tokens) -> tokens / params
// gpuHours(flops, { peakTflops, mfu }) -> flops / (peakTflops * 1e12 * mfu) / 3600   (mfu = fraction of peak actually achieved, 0..1)
// sciParts(x) -> { mantissa, exponent } with 1 <= |mantissa| < 10, x = mantissa * 10^exponent; 0 -> { 0, 0 }; non-finite -> { NaN, 0 }
// -- scenario matching --
// matchScore(chosen, key) -> number of positions where chosen[i] === key[i] and chosen[i] is not null/""
 */

// ---- vectors ----

export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const norm = (a) => Math.sqrt(dot(a, a));

export function cosine(a, b) {
  const d = norm(a) * norm(b);
  return d === 0 ? NaN : dot(a, b) / d;
}

export const mean = (x) => (x.length ? x.reduce((s, v) => s + v, 0) / x.length : NaN);

export function meanVector(vs) {
  if (!vs.length) return [];
  return vs[0].map((_, j) => vs.reduce((s, v) => s + v[j], 0) / vs.length);
}

export function sampleStd(x) {
  if (x.length < 2) return NaN;
  const m = mean(x);
  return Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / (x.length - 1));
}

const sum = (x) => x.reduce((s, v) => s + v, 0);

// ---- embedding association ----

export function association(w, A, B) {
  return mean(A.map((a) => cosine(w, a))) - mean(B.map((b) => cosine(w, b)));
}

export function weat(X, Y, A, B) {
  const sX = X.map((w) => association(w, A, B));
  const sY = Y.map((w) => association(w, A, B));
  const std = sampleStd([...sX, ...sY]);
  const meanX = mean(sX);
  const meanY = mean(sY);
  return { sX, sY, meanX, meanY, std, effect: std >= 1e-9 ? (meanX - meanY) / std : NaN, stat: sum(sX) - sum(sY) };
}

export function genderDirection(A, B) {
  const a = meanVector(A);
  const b = meanVector(B);
  const diff = a.map((x, i) => x - b[i]);
  const n = norm(diff);
  return n < 1e-12 ? diff.map(() => 0) : diff.map((x) => x / n);
}

export function projectOut(v, g) {
  const n = norm(g);
  if (n === 0) return v.slice();
  const u = g.map((x) => x / n);
  const c = dot(v, u);
  return v.map((x, i) => x - c * u[i]);
}

export const debias = (V, g) => V.map((v) => projectOut(v, g));

export function nearest(i, V, k) {
  return V.map((v, j) => ({ j, c: cosine(V[i], v) }))
    .filter((e) => e.j !== i)
    .sort((p, q) => (Number.isNaN(p.c) - Number.isNaN(q.c)) || q.c - p.c || p.j - q.j)
    .slice(0, k)
    .map((e) => e.j);
}

export function neighbourPurity(V, groups, k = 2) {
  const shares = V.map((_, i) => {
    const nn = nearest(i, V, k);
    return nn.length ? nn.filter((j) => groups[j] === groups[i]).length / nn.length : NaN;
  });
  return mean(shares);
}

export function clusterGap(V, groups) {
  const within = [];
  const between = [];
  for (let i = 0; i < V.length; i++) {
    for (let j = i + 1; j < V.length; j++) (groups[i] === groups[j] ? within : between).push(cosine(V[i], V[j]));
  }
  return mean(within) - mean(between);
}

// ---- fairness ----

const ratio = (a, b) => (b > 0 ? a / b : NaN);

export function groupRates(t) {
  const { tp, fp, fn, tn } = t;
  const n = tp + fp + fn + tn;
  return {
    n,
    base: ratio(tp + fn, n),
    selection: ratio(tp + fp, n),
    tpr: ratio(tp, tp + fn),
    fpr: ratio(fp, fp + tn),
    ppv: ratio(tp, tp + fp),
    accuracy: ratio(tp + tn, n),
  };
}

export function fairnessGaps(a, b) {
  const ra = groupRates(a);
  const rb = groupRates(b);
  const tprGap = ra.tpr - rb.tpr;
  const fprGap = ra.fpr - rb.fpr;
  return {
    demographicParity: ra.selection - rb.selection,
    equalOpportunity: tprGap,
    fprGap,
    equalisedOdds: Math.max(Math.abs(tprGap), Math.abs(fprGap)),
    predictiveParity: ra.ppv - rb.ppv,
    accuracyGap: ra.accuracy - rb.accuracy,
    disparateImpact: Math.min(ra.selection, rb.selection) / Math.max(ra.selection, rb.selection),
  };
}

export function withinTolerance(gaps, eps) {
  const ok = (g) => (Number.isNaN(g) ? null : Math.abs(g) <= eps);
  return {
    demographicParity: ok(gaps.demographicParity),
    equalOpportunity: ok(gaps.equalOpportunity),
    equalisedOdds: ok(gaps.equalisedOdds),
    predictiveParity: ok(gaps.predictiveParity),
    fourFifths: Number.isNaN(gaps.disparateImpact) ? null : gaps.disparateImpact >= 0.8,
  };
}

export const impliedFpr = (base, tpr, ppv) => (base / (1 - base)) * ((1 - ppv) / ppv) * tpr;

export function impliedPpv(base, tpr, fpr) {
  const tp = base * tpr;
  const fp = (1 - base) * fpr;
  return tp + fp === 0 ? NaN : tp / (tp + fp);
}

export function tableFromRates({ n = 1000, base, tpr, fpr }) {
  return { tp: n * base * tpr, fn: n * base * (1 - tpr), fp: n * (1 - base) * fpr, tn: n * (1 - base) * (1 - fpr) };
}

export function impossibility({ baseA, baseB, tpr, mode, shared, n = 1000 }) {
  const side = (base) => {
    const fpr = mode === "ppv" ? impliedFpr(base, tpr, shared) : shared;
    const table = tableFromRates({ n, base, tpr, fpr });
    return { base, fpr, table, rates: groupRates(table), feasible: fpr >= 0 && fpr <= 1 };
  };
  const a = side(baseA);
  const b = side(baseB);
  return { a, b, gaps: fairnessGaps(a.table, b.table), feasible: a.feasible && b.feasible };
}

export function tableAtThreshold(scores, labels, thr) {
  const t = { tp: 0, fp: 0, fn: 0, tn: 0 };
  scores.forEach((s, i) => {
    const pred = s >= thr;
    if (labels[i] === 1) t[pred ? "tp" : "fn"] += 1;
    else t[pred ? "fp" : "tn"] += 1;
  });
  return t;
}

// ---- environment ----

// Illustrative annual-average grid intensities, g CO2e per kWh. Not measured values for any named grid.
export const GRID_PRESETS = [
  { id: "hydro", label: "Hydro-heavy grid (Nepal-like, illustrative)", gramsPerKwh: 30 },
  { id: "world", label: "World average (illustrative)", gramsPerKwh: 450 },
  { id: "coal", label: "Coal-heavy grid (illustrative)", gramsPerKwh: 800 },
];

export const trainingEnergyKwh = ({ gpus, watts, hours, pue }) => gpus * (watts / 1000) * hours * pue;
export const co2Kg = (kwh, gramsPerKwh) => (kwh * gramsPerKwh) / 1000;
export const trainingFlops = (params, tokens) => 6 * params * tokens;
export const flopsPerToken = (params) => 6 * params;
export const tokensPerParam = (params, tokens) => tokens / params;
export const gpuHours = (flops, { peakTflops, mfu }) => flops / (peakTflops * 1e12 * mfu) / 3600;

export function sciParts(x) {
  if (!Number.isFinite(x)) return { mantissa: NaN, exponent: 0 };
  if (x === 0) return { mantissa: 0, exponent: 0 };
  let exponent = Math.floor(Math.log10(Math.abs(x)));
  let mantissa = x / 10 ** exponent;
  if (Math.abs(mantissa) >= 10) {
    mantissa /= 10;
    exponent += 1;
  } else if (Math.abs(mantissa) < 1) {
    mantissa *= 10;
    exponent -= 1;
  }
  return { mantissa, exponent };
}

// ---- scenario matching ----

export const matchScore = (chosen, key) => chosen.filter((c, i) => c !== null && c !== "" && c === key[i]).length;
