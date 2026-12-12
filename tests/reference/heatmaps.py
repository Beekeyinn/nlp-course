"""NumPy ref for js/core/heatmaps.js. Maths, not port. Prints {export: {case id: result}}; NaN/inf -> null.
Conventions: legend n=1 gives lo; token = WORD of js/core/text.js: letter/mark/digit run, one ' or ’ may join two runs (Devanagari stays whole).
"""
import json
import math
import re
import unicodedata
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "heatmaps.json").read_text(encoding="utf-8"))
EPS = 1e-12
SPECIAL = {"NaN": math.nan, "Infinity": math.inf, "-Infinity": -math.inf}
CVD = {
    "deuteranopia": [[0.625, 0.375, 0.0], [0.7, 0.3, 0.0], [0.0, 0.3, 0.7]],
    "protanopia": [[0.567, 0.433, 0.0], [0.558, 0.442, 0.0], [0.0, 0.242, 0.758]],
    "tritanopia": [[0.95, 0.05, 0.0], [0.0, 0.433, 0.567], [0.0, 0.475, 0.525]],
}


# ---- JSON <-> NumPy plumbing ----

def dec(x):
    """'NaN', 'Infinity', '-Infinity' strings in the cases file become floats."""
    if isinstance(x, list):
        return [dec(v) for v in x]
    if isinstance(x, dict):
        return {k: dec(v) for k, v in x.items()}
    if isinstance(x, str) and x in SPECIAL:
        return SPECIAL[x]
    return x


def arr(x):
    return np.asarray(dec(x), dtype=float)


def enc(x):
    """Arrays to lists, numpy scalars to Python, NaN and +-inf to null."""
    if isinstance(x, dict):
        return {k: enc(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [enc(v) for v in x]
    if isinstance(x, np.ndarray):
        return enc(x.tolist())
    if x is None:
        return None
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if isinstance(x, (int, np.integer)):
        return int(x)
    if isinstance(x, (float, np.floating)):
        f = float(x)
        return f if math.isfinite(f) else None
    return x


def safe_div(a, b):
    """a / b elementwise (broadcast), 0 where b is 0."""
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    out = np.zeros(np.broadcast(a, b).shape)
    np.divide(a, b, out=out, where=b != 0)
    return out


def clamp01(x):
    return min(1.0, max(0.0, x))


# ---- colour scale ----

def data_domain(M):
    A = arr(M)
    vals = A[np.isfinite(A)]
    return [float(vals.min()), float(vals.max())] if vals.size else [0.0, 1.0]


def value_to_t(v, lo, hi, diverging=False):
    if not math.isfinite(v):
        return {"t": math.nan, "side": None}
    if diverging:
        m = max(abs(lo), abs(hi)) or 1.0
        return {"t": clamp01(abs(v) / m), "side": "neg" if v < 0 else "pos"}
    t = 0.5 if hi == lo else clamp01((v - lo) / (hi - lo))
    return {"t": t, "side": "pos"}


def legend_stops(domain, n=5, diverging=False):
    lo, hi = float(domain[0]), float(domain[1])
    m = max(abs(lo), abs(hi)) or 1.0
    a, b = (-m, m) if diverging else (lo, hi)
    out = []
    for v in np.linspace(a, b, int(n)):
        v = float(v)
        out.append({"value": v, **value_to_t(v, a, b, diverging)})
    return out


# ---- normalisation ----

def normalise(M, kind, tau=1.0):
    A = arr(M)
    if kind == "minmax":
        lo, hi = data_domain(M)
        return np.zeros_like(A) if hi == lo else (A - lo) / (hi - lo)
    if kind == "rowsoftmax":
        Z = A / tau
        E = np.exp(Z - Z.max(axis=1, keepdims=True))
        return E / E.sum(axis=1, keepdims=True)
    if kind == "log":
        return np.sign(A) * np.log(1.0 + np.abs(A))
    if kind == "rowshare":
        return safe_div(A, A.sum(axis=1, keepdims=True))
    return A.copy()  # "none" and unknown kinds


# ---- confusion matrix ----

def confusion_matrix(truth, pred, classes):
    index = {}
    for i, c in enumerate(classes):
        index.setdefault(c, i)
    C = np.zeros((len(classes), len(classes)), dtype=int)
    for t, p in zip(truth, pred):  # zip stops at the shorter list
        a, b = index.get(t), index.get(p)
        if a is not None and b is not None:
            C[a, b] += 1
    return C


def row_normalise(C):
    A = arr(C)
    return safe_div(A, A.sum(axis=1, keepdims=True))


def col_normalise(C):
    A = arr(C)
    return safe_div(A, A.sum(axis=0, keepdims=True))


def confusion_stats(C):
    A = arr(C)
    total = float(A.sum())
    correct = float(np.trace(A))
    diag = np.diag(A)
    recall = safe_div(diag, A.sum(axis=1))
    precision = safe_div(diag, A.sum(axis=0))
    f1 = safe_div(2 * recall * precision, recall + precision)
    return {
        "total": total,
        "correct": correct,
        "accuracy": correct / total if total else 0.0,
        "recall": recall,
        "precision": precision,
        "f1": f1,
    }


# ---- correlation, cosine ----

def pearson(x, y):
    x = arr(x)
    y = arr(y)
    if x.size < 2 or np.ptp(x) == 0 or np.ptp(y) == 0:
        return math.nan
    dx = x - x.mean()
    dy = y - y.mean()
    return float(np.clip(dx @ dy / math.sqrt((dx @ dx) * (dy @ dy)), -1.0, 1.0))


def correlation_matrix(X):
    A = arr(X)
    with np.errstate(divide="ignore", invalid="ignore"):
        R = np.corrcoef(A, rowvar=False)  # NaN wherever a column is constant
    R = np.atleast_2d(R).astype(float)
    for j in range(A.shape[1]):
        R[j, j] = 1.0 if np.ptp(A[:, j]) > 0 else math.nan
    return R


def cosine(a, b):
    a = arr(a)
    b = arr(b)
    na = np.linalg.norm(a)
    nb = np.linalg.norm(b)
    if na == 0 or nb == 0:
        return math.nan
    return float(np.clip(a @ b / (na * nb), -1.0, 1.0))


def cosine_matrix(V):
    A = arr(V)
    norms = np.linalg.norm(A, axis=1)
    denom = np.outer(norms, norms)
    G = A @ A.T
    out = np.full(G.shape, math.nan)
    ok = denom > 0
    out[ok] = np.clip(G[ok] / denom[ok], -1.0, 1.0)
    return out


# ---- counting ----

# WORD from js/core/text.js: a run of letters, marks or digits; one ' or ’ may join two runs.
APOSTROPHES = "'’"


def _is_word_char(ch):
    return unicodedata.category(ch)[0] in "LMN"


def tokenize(text):
    s = str(text).lower()
    out, i, n = [], 0, len(s)
    while i < n:
        if not _is_word_char(s[i]):
            i += 1
            continue
        j = i
        while True:
            while j < n and _is_word_char(s[j]):
                j += 1
            if j + 1 < n and s[j] in APOSTROPHES and _is_word_char(s[j + 1]):
                j += 1
            else:
                break
        out.append(s[i:j])
        i = j
    return out


def vocab_order(tokens):
    return list(dict.fromkeys(tokens))


def cooccurrence(tokens, window=1, order=None):
    order = vocab_order(tokens) if order is None else list(order)
    idx = {w: i for i, w in enumerate(order)}
    M = np.zeros((len(order), len(order)), dtype=int)
    n = len(tokens)
    for i, w in enumerate(tokens):
        for d in range(1, window + 1):
            if i + d >= n:
                break
            u = tokens[i + d]
            if w in idx and u in idx:
                a, b = idx[w], idx[u]
                M[a, b] += 1
                M[b, a] += 1  # a same-word pair (a == b) gets +1 twice, so +2 on the diagonal
    return {"order": order, "M": M}


def term_doc_matrix(docs, top_n=6):
    toks = [tokenize(d) for d in docs]
    vocab = vocab_order([t for ts in toks for t in ts])
    rows = []
    for first, w in enumerate(vocab):
        counts = [ts.count(w) for ts in toks]
        rows.append((-sum(counts), first, w, counts))
    rows.sort(key=lambda r: (r[0], r[1]))  # most frequent first, ties by first appearance
    top = rows[:top_n]
    return {"vocab": [r[2] for r in top], "M": [r[3] for r in top], "totals": [len(ts) for ts in toks]}


def read_row(row):
    a = arr(row)
    k = int(np.argmax(a))
    s = float(a.sum())
    return {"argmax": k, "max": float(a[k]), "sum": s, "remainder": 1.0 - s}


def argmax_rows(M):
    return [int(np.argmax(r)) for r in arr(M)]


def strongest_pair(M, by_abs=False):
    A = arr(M)
    best = None
    for i in range(A.shape[0]):
        for j in range(i + 1, A.shape[1]):
            v = float(A[i, j])
            if math.isnan(v):
                continue
            key = abs(v) if by_abs else v
            if best is None or key > best[0]:  # strict: first pair wins ties
                best = (key, i, j, v)
    return None if best is None else {"i": best[1], "j": best[2], "value": best[3]}


def self_attention_map(X, mask=None, scale=True, temperature=1.0):
    X = arr(X)
    d = X.shape[1]
    scores = X @ X.T
    div = (math.sqrt(d) if scale else 1.0) * temperature
    scaled = scores / div + (0.0 if mask is None else arr(mask))
    E = np.exp(scaled - scaled.max(axis=1, keepdims=True))
    W = E / E.sum(axis=1, keepdims=True)
    return {"scores": scores, "scaled": scaled, "weights": W, "output": W @ X}


def mask_of(spec):
    if isinstance(spec, dict) and "causal" in spec:
        n = spec["causal"]
        i = np.arange(n)[:, None]
        j = np.arange(n)[None, :]
        return np.where(j <= i, 0.0, -np.inf)
    return None if spec is None else arr(spec)


# ---- attention is not explanation ----

def null_vector(A):
    """Null vector with the free column of the last rank-deficient position set to 1.

    Pivot columns are those that raise the rank of the prefix; the free value is set to 1 and the
    pivot unknowns are solved from A_pivot x = -A_free (A_pivot has full column rank)."""
    A = arr(A)
    m, n = A.shape

    def rank(cols):
        return 0 if cols == 0 else int(np.linalg.matrix_rank(A[:, :cols]))

    pivots = [c for c in range(n) if rank(c + 1) > rank(c)]
    free = [c for c in range(n) if c not in pivots]
    if not free:
        return None
    f = free[-1]
    v = np.zeros(n)
    v[f] = 1.0
    if pivots:
        x = np.linalg.lstsq(A[:, pivots], -A[:, f], rcond=None)[0]
        for c, val in zip(pivots, x):
            v[c] = float(val)
    return v


def equivalent_range(W, V):
    W = arr(W)
    V = arr(V)
    n = V.shape[0]
    d = null_vector(np.vstack([V.T, np.ones((1, n))]))  # V^T d = 0 and sum(d) = 0
    if d is None:
        return {"dir": None, "ranges": [{"tMin": 0.0, "tMax": 0.0} for _ in W]}
    ranges = []
    for w in W:
        # w + t d >= 0 gives t >= -w/d where d > 0 and t <= -w/d where d < 0
        lows = [-w[j] / d[j] for j in range(n) if d[j] > EPS]
        highs = [-w[j] / d[j] for j in range(n) if d[j] < -EPS]
        lo = max(lows) if lows else -math.inf
        hi = min(highs) if highs else math.inf
        ranges.append({
            "tMin": min(0.0, lo) if math.isfinite(lo) else 0.0,
            "tMax": max(0.0, hi) if math.isfinite(hi) else 0.0,
        })
    return {"dir": d, "ranges": ranges}


def alternative_weights(W, V, f=1.0):
    W = arr(W)
    er = equivalent_range(W, V)
    d = er["dir"]
    shifts = [f * (r["tMax"] if r["tMax"] >= -r["tMin"] else r["tMin"]) for r in er["ranges"]]
    if d is None:
        weights = W.copy()
    else:
        weights = np.array([[max(0.0, x + s * dj) for x, dj in zip(w, d)] for w, s in zip(W, shifts)])
    return {"weights": weights, "dir": d, "shifts": shifts}


def max_abs_diff(A, B):
    return float(np.max(np.abs(arr(A).ravel() - arr(B).ravel())))


def weight_distance(W1, W2):
    return float(np.mean(0.5 * np.abs(arr(W1) - arr(W2)).sum(axis=1)))


# ---- colour vision ----

def parse_rgb(s):
    found = re.findall(r"[0-9.]+", str(s))
    return [float(x) for x in found[:3]] if len(found) >= 3 else None


def cvd_simulate(rgb, kind):
    c = arr(rgb)
    if kind == "greyscale":
        g = float(np.dot([0.2126, 0.7152, 0.0722], c))
        return [g, g, g]
    if kind in CVD:
        return np.clip(np.asarray(CVD[kind]) @ c, 0.0, 255.0)
    return c.copy()


def relative_luminance(rgb):
    c = arr(rgb) / 255.0
    lin = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return float(np.dot([0.2126, 0.7152, 0.0722], lin))


def contrast_ratio(l1, l2):
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def colour_distance(a, b):
    return float(np.sqrt(np.sum((arr(a) - arr(b)) ** 2)) / (255.0 * math.sqrt(3)))


HANDLERS = {
    "dataDomain": lambda c: data_domain(c["M"]),
    "valueToT": lambda c: value_to_t(float(c["v"]), float(c["domain"][0]), float(c["domain"][1]), c.get("diverging", False)),
    "legendStops": lambda c: legend_stops(c["domain"], c.get("n", 5), c.get("diverging", False)),
    "normalise": lambda c: normalise(c["M"], c["kind"], c.get("tau", 1.0)),
    "confusionMatrix": lambda c: confusion_matrix(c["truth"], c["pred"], c["classes"]),
    "rowNormalise": lambda c: row_normalise(c["C"]),
    "colNormalise": lambda c: col_normalise(c["C"]),
    "confusionStats": lambda c: confusion_stats(c["C"]),
    "pearson": lambda c: pearson(c["x"], c["y"]),
    "correlationMatrix": lambda c: correlation_matrix(c["X"]),
    "cosine": lambda c: cosine(c["a"], c["b"]),
    "cosineMatrix": lambda c: cosine_matrix(c["V"]),
    "tokenize": lambda c: tokenize(c["text"]),
    "vocabOrder": lambda c: vocab_order(c["tokens"]),
    "cooccurrence": lambda c: cooccurrence(c["tokens"], c.get("window", 1), c.get("order")),
    "termDocMatrix": lambda c: term_doc_matrix(c["docs"], c.get("topN", 6)),
    "readRow": lambda c: read_row(c["row"]),
    "argmaxRows": lambda c: argmax_rows(c["M"]),
    "strongestPair": lambda c: strongest_pair(c["M"], c.get("byAbs", False)),
    "selfAttentionMap": lambda c: self_attention_map(
        c["X"], mask_of(c.get("mask")), c.get("scale", True), c.get("temperature", 1.0)),
    "nullVector": lambda c: null_vector(c["A"]),
    "equivalentRange": lambda c: equivalent_range(c["W"], c["V"]),
    "alternativeWeights": lambda c: alternative_weights(c["W"], c["V"], c.get("f", 1.0)),
    "maxAbsDiff": lambda c: max_abs_diff(c["A"], c["B"]),
    "weightDistance": lambda c: weight_distance(c["W1"], c["W2"]),
    "parseRgb": lambda c: parse_rgb(c["str"]),
    "cvdSimulate": lambda c: cvd_simulate(c["rgb"], c["kind"]),
    "relativeLuminance": lambda c: relative_luminance(c["rgb"]),
    "contrastRatio": lambda c: contrast_ratio(c["l1"], c["l2"]),
    "colourDistance": lambda c: colour_distance(c["a"], c["b"]),
}


def main():
    missing = set(CASES) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](dec(c))) for c in cases} for fn, cases in CASES.items()}
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
