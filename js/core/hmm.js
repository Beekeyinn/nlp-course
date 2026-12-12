// HMM part-of-speech tagging, module 6. Pure, DOM-free, no imports. Viterbi and HMM equations not covered in slides (standard forms).
// Model = { states: string[N], vocab: string[V], pi: number[N], A: number[N][N], B: number[N][V] }.

// A[i][j] = P(tag j | previous tag i); B[j][o] = P(word o | tag j); pi[j] = P(first tag j). Rows should sum to 1; not enforced.
// obs = word indices into vocab; index -1 (unknown word) has emission 0 for every state.

// EXPORTS. DEFAULT_HMM: toy model, states PRP, VB, NN; vocab they, can, fish, run. Input data, not a result.
// obsIndex(hmm, words) -> number[]; vocab index of each word, lower-cased, -1 when absent.

// viterbi(hmm, obs, { log = false }) -> { delta, psi, cand, path, tags, last, bestProb, bestLog }.
// delta[t][j] = best score of any path ending in state j at time t; probability space, or ln space when log is true (ln 0 = -Infinity).

// delta[0][j] = pi[j] B[j][o0]; delta[t][j] = max_i(delta[t-1][i] A[i][j]) B[j][ot]. Log space: products become sums.
// cand[t][j][i] = delta[t-1][i] A[i][j] (null at t = 0); psi[t][j] = argmax_i cand[t][j][i] (null at t = 0).

// Ties pick the lowest index everywhere. last = argmax_j delta[T-1][j]; path follows psi back from last; tags = state names along path.
// bestProb = probability of the best path; bestLog = its ln. Empty obs -> empty arrays, bestProb 0, bestLog -Infinity.

// jointProb(hmm, obs, path) -> number; P(tags, words) = pi[p0] B[p0][o0] prod A[p(t-1)][pt] B[pt][ot], probability space.
// allPaths(hmm, obs) -> [{ path, tags, prob }]; all N^T paths, prob descending, ties in index order. Brute-force check of Viterbi.

// forwardProb(hmm, obs) -> number; P(words) = sum over all paths, forward recursion. lnProb(x) -> ln x, -Infinity when x <= 0.
// rowSums(M) -> number[]; sum of each row. isDistribution(row, tol = 1e-9) -> boolean; sums to 1 within tol.

// underflow(p, n) -> { direct, log }; direct = p^n in doubles, log = n ln p. Shows why long sentences need log space.

export const DEFAULT_HMM = {
  states: ["PRP", "VB", "NN"],
  vocab: ["they", "can", "fish", "run"],
  pi: [0.6, 0.1, 0.3],
  A: [
    [0.05, 0.7, 0.25],
    [0.2, 0.5, 0.3],
    [0.1, 0.6, 0.3],
  ],
  B: [
    [1, 0, 0, 0],
    [0, 0.4, 0.35, 0.25],
    [0, 0.2, 0.5, 0.3],
  ],
};

const ln = (x) => (x > 0 ? Math.log(x) : -Infinity);
export const lnProb = ln;
const emit = (hmm, j, o) => (o >= 0 && o < hmm.vocab.length ? hmm.B[j][o] : 0);
const argmax = (v) => v.reduce((k, x, i) => (x > v[k] ? i : k), 0);

export const obsIndex = (hmm, words) => words.map((w) => hmm.vocab.indexOf(String(w).toLowerCase()));

export function viterbi(hmm, obs, { log = false } = {}) {
  const N = hmm.states.length;
  const T = obs.length;
  if (!T) return { delta: [], psi: [], cand: [], path: [], tags: [], last: -1, bestProb: 0, bestLog: -Infinity };
  const mul = log ? (a, b) => a + b : (a, b) => a * b;
  const val = log ? ln : (x) => x;
  const idx = hmm.states.map((_, j) => j);
  const delta = [idx.map((j) => mul(val(hmm.pi[j]), val(emit(hmm, j, obs[0]))))];
  const psi = [idx.map(() => null)];
  const cand = [null];
  for (let t = 1; t < T; t++) {
    const row = idx.map((j) => idx.map((i) => mul(delta[t - 1][i], val(hmm.A[i][j]))));
    const back = row.map(argmax);
    cand.push(row);
    psi.push(back);
    delta.push(idx.map((j) => mul(row[j][back[j]], val(emit(hmm, j, obs[t])))));
  }
  const last = argmax(delta[T - 1]);
  const path = new Array(T);
  path[T - 1] = last;
  for (let t = T - 1; t > 0; t--) path[t - 1] = psi[t][path[t]];
  const top = delta[T - 1][last];
  return { delta, psi, cand, path, tags: path.map((j) => hmm.states[j]), last, bestProb: log ? Math.exp(top) : top, bestLog: log ? top : ln(top) };
}

export function jointProb(hmm, obs, path) {
  let p = hmm.pi[path[0]] * emit(hmm, path[0], obs[0]);
  for (let t = 1; t < obs.length; t++) p *= hmm.A[path[t - 1]][path[t]] * emit(hmm, path[t], obs[t]);
  return p;
}

export function allPaths(hmm, obs) {
  const N = hmm.states.length;
  const out = [];
  const walk = (path) => {
    if (path.length === obs.length) out.push({ path, tags: path.map((j) => hmm.states[j]), prob: jointProb(hmm, obs, path) });
    else for (let j = 0; j < N; j++) walk([...path, j]);
  };
  if (obs.length) walk([]);
  return out.sort((a, b) => b.prob - a.prob);
}

export function forwardProb(hmm, obs) {
  const N = hmm.states.length;
  if (!obs.length) return 0;
  let alpha = hmm.states.map((_, j) => hmm.pi[j] * emit(hmm, j, obs[0]));
  for (let t = 1; t < obs.length; t++) {
    alpha = hmm.states.map((_, j) => {
      let s = 0;
      for (let i = 0; i < N; i++) s += alpha[i] * hmm.A[i][j];
      return s * emit(hmm, j, obs[t]);
    });
  }
  return alpha.reduce((a, b) => a + b, 0);
}

export const rowSums = (M) => M.map((r) => r.reduce((a, b) => a + b, 0));

export const isDistribution = (row, tol = 1e-9) => Math.abs(row.reduce((a, b) => a + b, 0) - 1) <= tol;

export const underflow = (p, n) => ({ direct: p ** n, log: n * Math.log(p) });
