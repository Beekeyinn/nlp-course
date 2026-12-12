"""NumPy ref for js/core/attention.js. From the math, not a port. Prints {export: {case id: result}}; -inf to null."""
import json
import math
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "attention.json").read_text())
M32 = 0xFFFFFFFF


# ---- JSON <-> NumPy plumbing ----

def dec(x):
    """'-Infinity' strings in the cases file become -inf."""
    if isinstance(x, list):
        return [dec(v) for v in x]
    if isinstance(x, str) and x == "-Infinity":
        return -np.inf
    return x


def arr(x):
    return np.array(dec(x), dtype=float)


def enc(x):
    """Arrays to lists, numpy scalars to Python, -inf to null."""
    if isinstance(x, dict):
        return {k: enc(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [enc(v) for v in x]
    if isinstance(x, np.ndarray):
        return enc(x.tolist())
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if isinstance(x, (int, np.integer)):
        return int(x)
    if isinstance(x, (float, np.floating)):
        f = float(x)
        if math.isnan(f):
            raise ValueError("reference produced NaN")
        return None if math.isinf(f) else f
    return x


# ---- primitives ----

def softmax(Z):
    """Softmax over the last axis. Subtracting the max keeps exp finite; -inf entries get 0."""
    Z = np.asarray(Z, dtype=float)
    e = np.exp(Z - Z.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)


def causal_mask(n, m=None, fill=-np.inf):
    """0 where key j <= query i, fill elsewhere."""
    m = n if m is None else m
    i = np.arange(n)[:, None]
    j = np.arange(m)[None, :]
    return np.where(j <= i, 0.0, fill).astype(float)


def mask_of(spec):
    """Case mask: {"causal": n} builds the causal mask, a matrix is decoded, absent gives None."""
    if isinstance(spec, dict) and "causal" in spec:
        return causal_mask(spec["causal"])
    return None if spec is None else arr(spec)


def round_half_up(x, d):
    f = 10.0 ** d
    return np.floor(np.asarray(x, dtype=float) * f + 0.5) / f


def layer_norm(X, eps=1e-5):
    """(x - mean) / sqrt(population variance + eps), per row."""
    X = np.asarray(X, dtype=float)
    m = X.mean(axis=-1, keepdims=True)
    v = X.var(axis=-1, keepdims=True)
    return (X - m) / np.sqrt(v + eps)


def relu(M):
    return np.maximum(0.0, np.asarray(M, dtype=float))


def ffn(X, W1, b1, W2, b2):
    hidden = relu(arr(X) @ arr(W1) + arr(b1))
    return {"hidden": hidden, "output": hidden @ arr(W2) + arr(b2)}


# ---- attention ----

def _divisor(dk, scale, temperature):
    return (math.sqrt(dk) if scale else 1.0) * temperature


def attention(Q, K, V, mask=None, round_digits=None, scale=True, temperature=1.0):
    """Scores = Q K^T; scaled = scores / (sqrt(d_k) T) + mask; weights = softmax(scaled); output = weights V.
    With round_digits, weights are rounded (half up) before the V product; scaled keeps the mask."""
    Q = np.asarray(Q, dtype=float)
    K = np.asarray(K, dtype=float)
    V = np.asarray(V, dtype=float)
    single = Q.ndim == 1
    Q2 = Q[None, :] if single else Q
    scores = Q2 @ K.T
    scaled = scores / _divisor(Q2.shape[1], scale, temperature) + (0.0 if mask is None else mask)
    W = softmax(scaled)
    if round_digits is not None:
        W = round_half_up(W, round_digits)
    out = W @ V
    res = {"scores": scores, "scaled": scaled, "weights": W, "output": out}
    return {k: (v[0] if single else v) for k, v in res.items()}


def scores_to_weights(S, dk, mask=None, scale=True, temperature=1.0):
    S = np.asarray(S, dtype=float)
    single = S.ndim == 1
    S2 = S[None, :] if single else S
    scaled = S2 / _divisor(dk, scale, temperature) + (0.0 if mask is None else mask)
    W = softmax(scaled)
    if single:
        return {"scaled": scaled[0], "weights": W[0]}
    return {"scaled": scaled, "weights": W}


def multi_head(Xq, heads, Wo=None, Xkv=None, mask=None):
    Xq = arr(Xq)
    Xkv = Xq if Xkv is None else arr(Xkv)
    parts = []
    for h in heads:
        Q = Xq @ arr(h["Wq"])
        K = Xkv @ arr(h["Wk"])
        V = Xkv @ arr(h["Wv"])
        parts.append({"Q": Q, "K": K, "V": V, **attention(Q, K, V, mask=mask)})
    concat = np.concatenate([p["output"] for p in parts], axis=1)
    output = concat @ arr(Wo) if Wo is not None else concat
    return {"heads": parts, "concat": concat, "output": output}


def encoder_layer(X, heads, Wo, W1, b1, W2, b2):
    X = arr(X)
    mh = multi_head(X, heads, Wo=arr(Wo))
    an1 = layer_norm(X + mh["output"])
    f = ffn(an1, W1, b1, W2, b2)
    return {"output": layer_norm(an1 + f["output"]), "an1": an1,
            "ffn_output": f["output"], "mh_output": mh["output"]}


def decoder_layer(Y, H, self_, cross, W1, b1, W2, b2):
    Y = arr(Y)
    H = arr(H)
    msa = multi_head(Y, self_["heads"], Wo=arr(self_["Wo"]), mask=causal_mask(len(Y)))
    an1 = layer_norm(Y + msa["output"])
    xa = multi_head(an1, cross["heads"], Wo=arr(cross["Wo"]), Xkv=H)
    an2 = layer_norm(an1 + xa["output"])
    f = ffn(an2, W1, b1, W2, b2)
    return {"output": layer_norm(an2 + f["output"]), "an1": an1, "an2": an2,
            "msa_output": msa["output"], "cross_output": xa["output"], "ffn_output": f["output"]}


# ---- positional encoding ----

def positional_encoding(pos, d, base=10000.0):
    """Interleaved sin/cos: index k uses angle pos / base^(2*floor(k/2)/d)."""
    k = np.arange(d)
    angle = pos / base ** (2 * (k // 2) / d)
    return np.where(k % 2 == 0, np.sin(angle), np.cos(angle))


def omega(i, d, base=10000.0):
    return 1.0 / base ** (2 * i / d)


def rotation(w, k):
    """Maps (sin wp, cos wp) to (sin w(p+k), cos w(p+k)) by angle addition."""
    a = w * k
    return np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]])


def pe_curve(i, d, base=10000.0, n=64):
    w = omega(i, d, base)
    return {
        "sin": [[p, math.sin(w * p)] for p in range(n)],
        "cos": [[p, math.cos(w * p)] for p in range(n)],
        "omega": w,
        "wavelength": 2 * math.pi / w,
    }


# ---- multi-head, scalar (d_k = 1, one token: softmax of one score is 1) ----

def multi_head_scalar(x, heads):
    out = []
    for h in heads:
        q, k, v = x * h["wq"], x * h["wk"], x * h["wv"]
        score = q * k
        weight = float(softmax(np.array([score]))[0])
        out.append({"q": q, "k": k, "v": v, "score": score, "weight": weight, "output": weight * v})
    return {"heads": out, "concat": [o["output"] for o in out]}


def multi_head_scalar_seq(xs, qi, heads):
    xs = np.asarray(xs, dtype=float)
    out = []
    for h in heads:
        q = xs[qi] * h["wq"]
        k = xs * h["wk"]
        v = xs * h["wv"]
        scores = q * k  # d_k = 1, so no sqrt scaling
        w = softmax(scores)
        out.append({"q": q, "k": k, "v": v, "scores": scores, "weights": w, "output": float(w @ v)})
    return {"heads": out, "concat": [o["output"] for o in out]}


# ---- seeded sampling: mulberry32 + Box-Muller, 32-bit arithmetic ----

def _imul(a, b):
    return (a * b) & M32


def mulberry32(seed):
    state = [seed & M32]

    def rng():
        state[0] = (state[0] + 0x6D2B79F5) & M32
        t = state[0]
        t = _imul(t ^ (t >> 15), t | 1)
        t = t ^ ((t + _imul(t ^ (t >> 7), t | 61)) & M32)
        return ((t ^ (t >> 14)) & M32) / 4294967296.0

    return rng


def gauss(rng):
    u1 = rng()  # draw order matters: u1 first, then u2
    u2 = rng()
    return math.sqrt(-2.0 * math.log(1.0 - u1)) * math.cos(2.0 * math.pi * u2)


def saturation_demo(dk, seed=1, trials=150, keys=8):
    rng = mulberry32(seed)
    rows = []
    for _ in range(trials):
        q = np.array([gauss(rng) for _ in range(dk)])
        rows.append([float(q @ np.array([gauss(rng) for _ in range(dk)])) for _ in range(keys)])
    dots = np.array(rows)

    def stat(div):
        z = dots / div
        a = softmax(z)
        grads = [np.sqrt(np.sum((np.diag(r) - np.outer(r, r)) ** 2)) for r in a]
        return {
            "dots": z.reshape(-1).tolist(),
            "variance": float(np.var(z.reshape(-1))),
            "meanMax": float(a.max(axis=1).mean()),
            "meanGrad": float(np.mean(grads)),
            "firstWeights": a[0].tolist(),
        }

    return {"dk": dk, "raw": stat(1.0), "scaled": stat(math.sqrt(dk))}


def histogram(vals, lo, hi, bins):
    """Density over all N values; values outside [lo, hi) are not counted but still count toward N."""
    w = (hi - lo) / bins
    counts = [0] * bins
    for v in vals:
        b = math.floor((v - lo) / w)
        if 0 <= b < bins:
            counts[b] += 1
    return [[lo + (i + 0.5) * w, n / (len(vals) * w)] for i, n in enumerate(counts)]


# ---- helpers exported by the module ----

def pe_rotate_pair(pair, w, k):
    return rotation(w, k) @ np.asarray(pair, dtype=float)


def pe_shift_ref(c):
    return positional_encoding(c["pos"] + c["k"], c["dModel"], c.get("base", 10000.0))


def softmax_parts(z):
    z = arr(z)
    exps = np.exp(z)
    return {"exps": exps, "sum": float(exps.sum()), "weights": softmax(z)}


def softmax_jacobian(a):
    a = arr(a)
    return np.diag(a) - np.outer(a, a)


def softmax_gap_curve(max_gap, n=61):
    gaps = [max_gap * i / (n - 1) for i in range(n)]
    a1 = [math.exp(g) / (math.exp(g) + 1.0) for g in gaps]  # softmax([g, 0])[0]
    return {"a": [[g, a] for g, a in zip(gaps, a1)], "grad": [[g, a * (1 - a)] for g, a in zip(gaps, a1)]}


def attention_cost(n, d_model, heads, layers, bytes_=2):
    return {
        "scoreMatrixBytes": n * n * heads * bytes_,
        "attnFlops": 4 * n * n * d_model,
        "kvCacheBytes": 2 * layers * n * d_model * bytes_,
    }


HANDLERS = {
    "attention": lambda c: attention(
        arr(c["Q"]), arr(c["K"]), arr(c["V"]), mask=mask_of(c.get("mask")),
        round_digits=c.get("roundDigits"), scale=c.get("scale", True), temperature=c.get("temperature", 1.0)),
    "positionalEncoding": lambda c: positional_encoding(c["pos"], c["dModel"], c.get("base", 10000.0)),
    "multiHeadScalar": lambda c: multi_head_scalar(c["x"], c["heads"]),
    "multiHeadScalarSeq": lambda c: multi_head_scalar_seq(c["xs"], c["qi"], c["heads"]),
    "scoresToWeights": lambda c: scores_to_weights(
        arr(c["S"]), c["dk"], mask=mask_of(c.get("mask")), scale=c.get("scale", True),
        temperature=c.get("temperature", 1.0)),
    "causalMask": lambda c: causal_mask(c["n"], c.get("m"), c.get("fill", -np.inf)),
    "visibilityGrid": lambda c: [[None if (c["kind"] == "causal" and j > i) else 1 for j in range(c["n"])]
                                 for i in range(c["n"])],
    "visiblePairs": lambda c: c["n"] * (c["n"] + 1) // 2 if c["kind"] == "causal" else c["n"] * c["n"],
    "softmax": lambda c: softmax(arr(c["z"])),
    "softmaxParts": lambda c: softmax_parts(c["z"]),
    "softmaxJacobian": lambda c: softmax_jacobian(c["a"]),
    "softmaxGradNorm": lambda c: float(np.sqrt(np.sum(softmax_jacobian(c["a"]) ** 2))),
    "softmaxGapCurve": lambda c: softmax_gap_curve(c["maxGap"], c.get("n", 61)),
    "positionalEncodingMatrix": lambda c: [positional_encoding(p, c["dModel"], c.get("base", 10000.0)) for p in range(c["n"])],
    "peOmega": lambda c: omega(c["i"], c["dModel"], c.get("base", 10000.0)),
    "peWavelength": lambda c: 2 * math.pi / omega(c["i"], c["dModel"], c.get("base", 10000.0)),
    "peRotation": lambda c: rotation(c["omega"], c["k"]),
    "peRotate": lambda c: pe_rotate_pair(c["pair"], c["omega"], c["k"]),
    "peShift": pe_shift_ref,
    "peCurve": lambda c: pe_curve(c["i"], c["dModel"], c.get("base", 10000.0), c.get("n", 64)),
    "learnedPeParams": lambda c: c["maxLen"] * c["dModel"],
    "multiHead": lambda c: multi_head(c["Xq"], c["heads"], Wo=c.get("Wo"), Xkv=c.get("Xkv"), mask=mask_of(c.get("mask"))),
    "layerNorm": lambda c: layer_norm(arr(c["row"]), c.get("eps", 1e-5)),
    "layerNormRows": lambda c: layer_norm(arr(c["M"]), c.get("eps", 1e-5)),
    "relu": lambda c: relu(c["M"]),
    "ffn": lambda c: ffn(c["X"], c["W1"], c["b1"], c["W2"], c["b2"]),
    "encoderLayer": lambda c: encoder_layer(c["X"], c["heads"], c["Wo"], c["W1"], c["b1"], c["W2"], c["b2"]),
    "decoderLayer": lambda c: decoder_layer(c["Y"], c["H"], c["self"], c["cross"], c["W1"], c["b1"], c["W2"], c["b2"]),
    "makeRng": lambda c: _draws(c["seed"], c["n"]),
    "gaussian": lambda c: _gaussians(c["seed"], c["n"]),
    "saturationDemo": lambda c: saturation_demo(c["dk"], **c.get("opts", {})),
    "histogram": lambda c: histogram(c["vals"], c["lo"], c["hi"], c["bins"]),
    "kvCache": lambda c: {"withCache": c["t"], "withoutCache": c["t"] * (c["t"] + 1) // 2,
                          "cachedFloats": 2 * c["t"] * c["dk"]},
    "attentionCost": lambda c: attention_cost(c["n"], c["dModel"], c["heads"], c["layers"], c.get("bytes", 2)),
    "dot": lambda c: float(np.dot(arr(c["a"]), arr(c["b"]))),
    "transpose": lambda c: arr(c["M"]).T,
    "matmul": lambda c: arr(c["A"]) @ arr(c["B"]),
    "add": lambda c: arr(c["A"]) + arr(c["B"]),
    "mean": lambda c: float(np.mean(arr(c["v"]))),
    "variance": lambda c: float(np.var(arr(c["v"]))),  # population variance
    "rowSums": lambda c: arr(c["M"]).sum(axis=1),
    "roundTo": lambda c: float(round_half_up(c["x"], c["d"])),
    "sinDeg": lambda c: math.sin(c["deg"] * math.pi / 180),
}


def _draws(seed, n):
    rng = mulberry32(seed)
    return [rng() for _ in range(n)]


def _gaussians(seed, n):
    rng = mulberry32(seed)
    return [gauss(rng) for _ in range(n)]


def main():
    missing = set(CASES) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c)) for c in cases} for fn, cases in CASES.items()}
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
