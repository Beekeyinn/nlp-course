// LSTM/RNN/GRU core. Pure, no DOM, no imports. Vectors = arrays; matrix = array of rows (n_h rows).
// Lecturer notation (LSTM.pptx s26-30, DECISIONS D7): ONE W per gate on z=[h_{t-1}, x_t], hidden FIRST,

// W shape n_h x (n_h+n_x), bias b per gate, cand C~, cell C, * = elementwise, no peepholes. sigma = sigmoid.

// EXPORTS (signature -> meaning). Test agent: write NumPy refs from this list.
// sigmoid(x) -> 1/(1+e^-x)                tanhPrime(h) -> 1-h^2, h = tanh output

// zeros(n); concat(h, x) -> [...h,...x]; matVec(W, v); vecAdd(a, b); hadamard(a, b); transpose(M); outer(a, b); roundTo(x, d)
// lstmStep(P, x, hPrev, cPrev) -> { z, pre:{f,i,C,o}, f, i, cand, o, fc, ic, c, tanhC, h }

//   P = { Wf, Wi, WC, Wo, bf, bi, bC, bo }. f=s(Wf z+bf) i=s(Wi z+bi) cand=tanh(WC z+bC) o=s(Wo z+bo)
//   fc=f*cPrev ic=i*cand c=fc+ic tanhC=tanh(c) h=o*tanhC

// forgetGate(W, b, h, x) -> { z, pre, f }: z=[h,x], pre=W z+b, f=sigmoid(pre); any sizes (slide 27)
// lstmForward(P, xs, h0, c0) -> [{ t (1-based), x, hPrev, cPrev, ...lstmStep }], xs = array of vectors

// SCALAR_LSTM_KEYS = [fh,fx,fb, ih,ix,ib, Ch,Cx,Cb, oh,ox,ob]; scalarLstm(p) -> P with 1x2 W (hidden weight first), 1-vector b

// lstmScalarRun(p, xs, h0 = 0, c0 = 0) -> [{ t, x, hPrev, cPrev, z, f, i, cand, o, fc, ic, c, tanhC, h }] all numbers; xs numbers
// rnnStep(P, x, hPrev) -> { a, h, slope };  P = { Whh, Wxh, b }; a=Whh h+Wxh x+b; h=tanh(a); slope=1-h^2

// rnnForward(P, xs, h0) -> [{ t, x, hPrev, a, h, slope }]
// scalarRnn(p) -> P from { whh, wxh, b }

// rnnBptt(P, xs, h0, y) -> { steps, loss, dh, da, terms, gWhh, gWxh, gb }
//   loss = 1/2 sum (h_T - y)^2. dh[t] = dL/dh_t (t=0..T); da[t] = dh[t]*slope_t (t=1..T, da[0] null);

//   dh[t-1] = Whh^T da[t]; terms[k-1] = outer(da[k], h_{k-1}) = effect of time k on dL/dWhh (LSTM-slide-13 sum); gWhh = sum terms
// cumProd(factors) -> [1, f1, f1 f2, ...] (length n+1)

// gradientCurves({ f, w, slope, n }) -> { gaps:[0..n], lstm: cumProd(n x f), rnn: cumProd(n x w*slope) }
// stepsToFall(r, thr = 0.01) -> steps until r^k < thr (Infinity if r >= 1 or r <= 0)

// cellPath(fs, k, t) -> product of fs[j-1], j = k+1..t  (dC_t/dC_k direct path; fs[t-1] = f_t)
// gruStep(P, x, hPrev) -> { z, zg, r, rhPrev, cand, h };  P = { Wz, Wr, W } (no bias, Colah form)

//   zg=s(Wz z) r=s(Wr z) rhPrev=r*hPrev cand=tanh(W [rhPrev, x]) h=(1-zg)*hPrev+zg*cand
// SCALAR_GRU_KEYS = [zh,zx, rh,rx, ch,cx]; scalarGru(p) -> P

// rnnParams(nh, nx, biases = 1) = nh*nh+nh*nx+biases*nh;  lstmParams = 4*(nh*(nh+nx)+biases*nh);  gruParams = 3*(...)
// toyLstmParams(nH, nX) -> P:  W[g][r][c] = round2(0.8 sin(1.3(r+1)+0.7(c+1)+2.1 g)), g=0..3 for f,i,C,o; b[g][r] = round2(0.3 cos(1.1(r+1)+1.9 g))

// toyRnnParams(nH, nX) -> P:  Whh[r][c] = round2(0.6 sin(1.3(r+1)+0.7(c+1)+0.5)); Wxh[r][c] = round2(0.8 sin(1.1(r+1)+0.9(c+1)+1.2)); b[r] = round2(0.2 cos(1.7(r+1)))
//   round2 = Math.round(x*100)/100; columns of W index [h_1..h_nH, x_1..x_nX] (c is 0-based over the stacked vector; Wxh c over x only)

// NumpyRandomState(seed) -> numpy legacy RandomState: random(), gauss(), randn(...shape) nested arrays (C order)
// notebookLstm(T = 0, seed = 1) -> course notebook (RNN_SUPP_03 lstm_cell_forward T=0 / lstm_forward T>0): { a, c }

//   T=0: a,c = 5x10 matrices (a_next, c_next). T>0: [row][col][t] arrays, c0 = 0
// notebookRnnCell(seed = 1) -> { aNext } 5x10 (rnn_cell_forward)

export const sigmoid = (x) => 1 / (1 + Math.exp(-x));
export const tanhPrime = (h) => 1 - h * h;
export const zeros = (n) => Array(n).fill(0);
export const concat = (h, x) => [...h, ...x];
export const matVec = (W, v) => W.map((r) => r.reduce((t, w, j) => t + w * v[j], 0));
export const vecAdd = (a, b) => a.map((x, i) => x + b[i]);
export const hadamard = (a, b) => a.map((x, i) => x * b[i]);
export const transpose = (M) => M[0].map((_, j) => M.map((r) => r[j]));
export const outer = (a, b) => a.map((x) => b.map((y) => x * y));
export const roundTo = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

// ---- LSTM ----

export function lstmStep(P, x, hPrev, cPrev) {
  const z = concat(hPrev, x);
  const lin = (W, b) => vecAdd(matVec(W, z), b);
  const pre = { f: lin(P.Wf, P.bf), i: lin(P.Wi, P.bi), C: lin(P.WC, P.bC), o: lin(P.Wo, P.bo) };
  const f = pre.f.map(sigmoid);
  const i = pre.i.map(sigmoid);
  const cand = pre.C.map(Math.tanh);
  const o = pre.o.map(sigmoid);
  const fc = hadamard(f, cPrev);
  const ic = hadamard(i, cand);
  const c = vecAdd(fc, ic);
  const tanhC = c.map(Math.tanh);
  return { z, pre, f, i, cand, o, fc, ic, c, tanhC, h: hadamard(o, tanhC) };
}

/** One gate alone, any sizes: { z: [h, x], pre: W z + b, f: sigmoid(pre) }. Used for the slide-27 forget-gate numbers. */
export function forgetGate(W, b, h, x) {
  const z = concat(h, x);
  const pre = vecAdd(matVec(W, z), b);
  return { z, pre, f: pre.map(sigmoid) };
}

export function lstmForward(P, xs, h0, c0) {
  let h = h0;
  let c = c0;
  return xs.map((x, k) => {
    const st = { t: k + 1, x, hPrev: h, cPrev: c, ...lstmStep(P, x, h, c) };
    h = st.h;
    c = st.c;
    return st;
  });
}

export const SCALAR_LSTM_KEYS = ["fh", "fx", "fb", "ih", "ix", "ib", "Ch", "Cx", "Cb", "oh", "ox", "ob"];

export const scalarLstm = (p) => ({
  Wf: [[p.fh, p.fx]],
  Wi: [[p.ih, p.ix]],
  WC: [[p.Ch, p.Cx]],
  Wo: [[p.oh, p.ox]],
  bf: [p.fb],
  bi: [p.ib],
  bC: [p.Cb],
  bo: [p.ob],
});

/** Scalar LSTM (n_h = n_x = 1): every field a number. */
export function lstmScalarRun(p, xs, h0 = 0, c0 = 0) {
  return lstmForward(scalarLstm(p), xs.map((x) => [x]), [h0], [c0]).map((s) => ({
    t: s.t,
    x: s.x[0],
    hPrev: s.hPrev[0],
    cPrev: s.cPrev[0],
    z: s.z,
    pre: { f: s.pre.f[0], i: s.pre.i[0], C: s.pre.C[0], o: s.pre.o[0] },
    f: s.f[0],
    i: s.i[0],
    cand: s.cand[0],
    o: s.o[0],
    fc: s.fc[0],
    ic: s.ic[0],
    c: s.c[0],
    tanhC: s.tanhC[0],
    h: s.h[0],
  }));
}

// ---- vanilla RNN and BPTT ----

export function rnnStep(P, x, hPrev) {
  const a = vecAdd(vecAdd(matVec(P.Whh, hPrev), matVec(P.Wxh, x)), P.b);
  const h = a.map(Math.tanh);
  return { a, h, slope: h.map(tanhPrime) };
}

export function rnnForward(P, xs, h0) {
  let h = h0;
  return xs.map((x, k) => {
    const st = { t: k + 1, x, hPrev: h, ...rnnStep(P, x, h) };
    h = st.h;
    return st;
  });
}

export const scalarRnn = (p) => ({ Whh: [[p.whh]], Wxh: [[p.wxh]], b: [p.b] });

export function rnnBptt(P, xs, h0, y) {
  const steps = rnnForward(P, xs, h0);
  const T = steps.length;
  const hT = steps[T - 1].h;
  const loss = 0.5 * hT.reduce((t, v, i) => t + (v - y[i]) ** 2, 0);
  const dh = Array(T + 1);
  const da = Array(T + 1).fill(null);
  dh[T] = hT.map((v, i) => v - y[i]);
  const Wt = transpose(P.Whh);
  const nh = h0.length;
  const nx = xs[0].length;
  const terms = [];
  let gWhh = Array.from({ length: nh }, () => zeros(nh));
  let gWxh = Array.from({ length: nh }, () => zeros(nx));
  let gb = zeros(nh);
  for (let t = T; t >= 1; t--) {
    da[t] = hadamard(dh[t], steps[t - 1].slope);
    dh[t - 1] = matVec(Wt, da[t]);
    terms[t - 1] = outer(da[t], steps[t - 1].hPrev);
    gWhh = gWhh.map((r, i) => r.map((v, j) => v + terms[t - 1][i][j]));
    gWxh = gWxh.map((r, i) => r.map((v, j) => v + da[t][i] * xs[t - 1][j]));
    gb = vecAdd(gb, da[t]);
  }
  return { steps, loss, dh, da, terms, gWhh, gWxh, gb };
}

// ---- gradient path ----

export function cumProd(factors) {
  const out = [1];
  factors.forEach((f) => out.push(out[out.length - 1] * f));
  return out;
}

export function gradientCurves({ f, w, slope, n }) {
  return { gaps: Array.from({ length: n + 1 }, (_, k) => k), lstm: cumProd(Array(n).fill(f)), rnn: cumProd(Array(n).fill(w * slope)) };
}

export const stepsToFall = (r, thr = 0.01) => (r > 0 && r < 1 ? Math.log(thr) / Math.log(r) : Infinity);

export function cellPath(fs, k, t) {
  let p = 1;
  for (let j = k + 1; j <= t; j++) p *= fs[j - 1];
  return p;
}

// ---- GRU (Colah form; Variant note only) ----

export function gruStep(P, x, hPrev) {
  const z = concat(hPrev, x);
  const zg = matVec(P.Wz, z).map(sigmoid);
  const r = matVec(P.Wr, z).map(sigmoid);
  const rhPrev = hadamard(r, hPrev);
  const cand = matVec(P.W, concat(rhPrev, x)).map(Math.tanh);
  return { z, zg, r, rhPrev, cand, h: hPrev.map((hp, i) => (1 - zg[i]) * hp + zg[i] * cand[i]) };
}

export const SCALAR_GRU_KEYS = ["zh", "zx", "rh", "rx", "ch", "cx"];
export const scalarGru = (p) => ({ Wz: [[p.zh, p.zx]], Wr: [[p.rh, p.rx]], W: [[p.ch, p.cx]] });

// ---- parameter counts ----

export const rnnParams = (nh, nx, biases = 1) => nh * nh + nh * nx + biases * nh;
export const lstmParams = (nh, nx, biases = 1) => 4 * (nh * (nh + nx) + biases * nh);
export const gruParams = (nh, nx, biases = 1) => 3 * (nh * (nh + nx) + biases * nh);

// ---- toy weights (deterministic, for the data-flow diagrams) ----

const r2 = (x) => Math.round(x * 100) / 100;

export function toyLstmParams(nH, nX) {
  const W = (g) => Array.from({ length: nH }, (_, r) => Array.from({ length: nH + nX }, (_, c) => r2(0.8 * Math.sin(1.3 * (r + 1) + 0.7 * (c + 1) + 2.1 * g))));
  const b = (g) => Array.from({ length: nH }, (_, r) => r2(0.3 * Math.cos(1.1 * (r + 1) + 1.9 * g)));
  return { Wf: W(0), Wi: W(1), WC: W(2), Wo: W(3), bf: b(0), bi: b(1), bC: b(2), bo: b(3) };
}

export function toyRnnParams(nH, nX) {
  return {
    Whh: Array.from({ length: nH }, (_, r) => Array.from({ length: nH }, (_, c) => r2(0.6 * Math.sin(1.3 * (r + 1) + 0.7 * (c + 1) + 0.5)))),
    Wxh: Array.from({ length: nH }, (_, r) => Array.from({ length: nX }, (_, c) => r2(0.8 * Math.sin(1.1 * (r + 1) + 0.9 * (c + 1) + 1.2)))),
    b: Array.from({ length: nH }, (_, r) => r2(0.2 * Math.cos(1.7 * (r + 1)))),
  };
}

// ---- numpy legacy RandomState port (MT19937 + polar Box-Muller) ----
// Reproduces np.random.seed(s); np.random.randn(...) so the notebook exercises match digit for digit.

export class NumpyRandomState {
  constructor(seed = 0) {
    this.mt = new Uint32Array(624);
    let s = seed >>> 0;
    for (let p = 0; p < 624; p++) {
      this.mt[p] = s;
      s = (Math.imul(1812433253, (s ^ (s >>> 30)) >>> 0) + p + 1) >>> 0;
    }
    this.pos = 624;
    this.spare = null; // second polar-method normal, returned by the next gauss() call
  }

  next() {
    const mt = this.mt;
    if (this.pos >= 624) {
      for (let k = 0; k < 624; k++) {
        const y = (mt[k] & 0x80000000) | (mt[(k + 1) % 624] & 0x7fffffff);
        mt[k] = mt[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      this.pos = 0;
    }
    let y = mt[this.pos++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }

  random() {
    const a = this.next() >>> 5;
    const b = this.next() >>> 6;
    return (a * 67108864 + b) / 9007199254740992;
  }

  gauss() {
    if (this.spare !== null) {
      const g = this.spare;
      this.spare = null;
      return g;
    }
    let x1;
    let x2;
    let r;
    do {
      x1 = 2 * this.random() - 1;
      x2 = 2 * this.random() - 1;
      r = x1 * x1 + x2 * x2;
    } while (r >= 1 || r === 0);
    const f = Math.sqrt((-2 * Math.log(r)) / r);
    this.spare = f * x1;
    return f * x2; // numpy returns the x2 draw first
  }

  randn(...shape) {
    const build = (d) => (d === shape.length ? this.gauss() : Array.from({ length: shape[d] }, () => build(d + 1)));
    return build(0);
  }
}

/** Column m of an [row][col] matrix. */
const col = (M, m) => M.map((r) => r[m]);

export function notebookLstm(T = 0, seed = 1) {
  const rs = new NumpyRandomState(seed);
  const cell = T === 0;
  const x = cell ? rs.randn(3, 10) : rs.randn(3, 10, T);
  const a0 = rs.randn(5, 10);
  const c0 = cell ? rs.randn(5, 10) : null;
  const w = {};
  for (const g of ["f", "i", "o", "C"]) {
    w[`W${g}`] = rs.randn(5, 8);
    w[`b${g}`] = rs.randn(5, 1).map((r) => r[0]);
  }
  const rows = (fn) => Array.from({ length: 5 }, (_, r) => Array.from({ length: 10 }, (_, m) => fn(r, m)));
  if (cell) {
    const cols = Array.from({ length: 10 }, (_, m) => lstmStep(w, col(x, m), col(a0, m), col(c0, m)));
    return { a: rows((r, m) => cols[m].h[r]), c: rows((r, m) => cols[m].c[r]) };
  }
  const runs = Array.from({ length: 10 }, (_, m) =>
    lstmForward(w, Array.from({ length: T }, (_, t) => [0, 1, 2].map((k) => x[k][m][t])), col(a0, m), zeros(5)),
  );
  const cube = (key) => rows((r, m) => runs[m].map((st) => st[key][r]));
  return { a: cube("h"), c: cube("c") };
}

export function notebookRnnCell(seed = 1) {
  const rs = new NumpyRandomState(seed);
  const x = rs.randn(3, 10);
  const a0 = rs.randn(5, 10);
  const P = { Whh: rs.randn(5, 5), Wxh: rs.randn(5, 3) };
  rs.randn(2, 5); // Wya, unused here but drawn so the stream matches
  P.b = rs.randn(5, 1).map((r) => r[0]);
  const cols = Array.from({ length: 10 }, (_, m) => rnnStep(P, col(x, m), col(a0, m)).h);
  return { aNext: Array.from({ length: 5 }, (_, r) => cols.map((c) => c[r])) };
}
