"""NumPy ref for js/core/evaluation.js. Written from the formulas (clipped n-gram counts, brevity penalty, ROUGE, LCS,
confusion-matrix averages), not ported line by line. Prints {export: {case id: result}}.
NaN is written as "NaN" and -inf as "-Infinity", the same encoding the JS test uses."""
import json
import math
import re
from collections import Counter
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "evaluation.json").read_text())


# ---- encoding ----

def enc(x):
    if isinstance(x, np.generic):
        x = x.item()
    if isinstance(x, dict):
        return {k: enc(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [enc(v) for v in x]
    if isinstance(x, float):
        if math.isnan(x):
            return "NaN"
        if math.isinf(x):
            return "Infinity" if x > 0 else "-Infinity"
    return x


# ---- tokens and n-grams ----

WORD = re.compile(r"[^\W_]+(?:'[^\W_]+)*")


def eval_tokens(text):
    """Lowercase; runs of letters/digits with inner apostrophes; everything else dropped."""
    return WORD.findall(text.lower())


def windows(tokens, n):
    return [tuple(tokens[i:i + n]) for i in range(len(tokens) - n + 1)]


def clip_table(cand, refs, n):
    """Rows in first-appearance order of the candidate n-grams. clip = min(cand count, max count over refs)."""
    cand_w = windows(cand, n)
    ref_w = [windows(r, n) for r in refs]
    rows = []
    for g in dict.fromkeys(cand_w):
        per = [w.count(g) for w in ref_w]
        max_ref = max(per) if per else 0
        cc = cand_w.count(g)
        rows.append({"gram": " ".join(g), "cand": cc, "refs": per, "maxRef": max_ref, "clip": min(cc, max_ref)})
    total = len(cand_w)
    return {"n": n, "rows": rows, "clipped": sum(r["clip"] for r in rows), "total": total}


def modified_precision(cand, refs, n):
    t = clip_table(cand, refs, n)
    return t["clipped"] / t["total"] if t["total"] else 0.0


def naive_precision(cand, refs, n):
    """Every candidate n-gram occurrence that appears in at least one reference, no count limit."""
    cand_w = windows(cand, n)
    ref_sets = [set(windows(r, n)) for r in refs]
    hits = sum(1 for g in cand_w if any(g in s for s in ref_sets))
    return hits / len(cand_w) if cand_w else 0.0


# ---- length handling ----

def closest_ref_len(c, lens):
    if not lens:
        return 0
    return min(lens, key=lambda l: (abs(l - c), l))  # nearest; ties to the shorter


def brevity_penalty(c, r):
    if c >= r:
        return 1.0
    if c == 0:
        return 0.0
    return math.exp(1.0 - r / c)


def bleu(cand, refs, max_n=4, smooth="none"):
    c = len(cand)
    ref_lens = [len(r) for r in refs]
    r = closest_ref_len(c, ref_lens)
    orders = []
    for n in range(1, max_n + 1):
        t = clip_table(cand, refs, n)
        p = t["clipped"] / t["total"] if t["total"] else 0.0
        p_used = (t["clipped"] + 1) / (t["total"] + 1) if (smooth == "add1" and n >= 2) else p
        orders.append({"n": n, "clipped": t["clipped"], "total": t["total"], "p": p, "pUsed": p_used, "rows": t["rows"]})
    w = 1.0 / max_n
    if any(o["pUsed"] == 0 for o in orders):
        log_mean = -math.inf
    else:
        log_mean = float(np.sum(np.full(max_n, w) * np.log([o["pUsed"] for o in orders])))
    geo = math.exp(log_mean)
    bp = brevity_penalty(c, r)
    return {"c": c, "r": r, "refLens": ref_lens, "maxN": max_n, "weight": w, "orders": orders,
            "logMean": log_mean, "geoMean": geo, "bp": bp, "bleu": bp * geo}


# ---- ROUGE ----

def rouge_n(cand, ref, n):
    cc, rc = Counter(windows(cand, n)), Counter(windows(ref, n))
    match = sum(min(v, rc[g]) for g, v in cc.items())
    cand_total = sum(cc.values())
    ref_total = sum(rc.values())
    recall = match / ref_total if ref_total else 0.0
    precision = match / cand_total if cand_total else 0.0
    s = precision + recall
    f = 2 * precision * recall / s if s else 0.0
    return {"n": n, "match": match, "candTotal": cand_total, "refTotal": ref_total,
            "recall": recall, "precision": precision, "f": f}


def lcs_grid(x, y):
    """L[i][j] = LCS length of x[:i], y[:j]."""
    m, n = len(x), len(y)
    L = np.zeros((m + 1, n + 1), dtype=int)
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if x[i - 1] == y[j - 1]:
                L[i, j] = L[i - 1, j - 1] + 1
            else:
                L[i, j] = max(L[i - 1, j], L[i, j - 1])
    return L


def lcs_table(x, y):
    L = lcs_grid(x, y)
    m, n = len(x), len(y)
    i, j = m, n
    path = [[i, j]]
    matches = []
    while i > 0 and j > 0:
        if x[i - 1] == y[j - 1]:
            matches.append([i, j])
            i, j = i - 1, j - 1
        elif L[i - 1, j] >= L[i, j - 1]:
            i = i - 1
        else:
            j = j - 1
        path.append([i, j])
    matches.reverse()
    return {"table": L.tolist(), "length": int(L[m, n]), "path": path, "matches": matches,
            "lcs": [x[a - 1] for a, _ in matches]}


def lcs_steps(x, y):
    L = lcs_grid(x, y)
    out = []
    for i in range(1, len(x) + 1):
        for j in range(1, len(y) + 1):
            match = x[i - 1] == y[j - 1]
            if match:
                src = [i - 1, j - 1]
            elif L[i - 1, j] >= L[i, j - 1]:
                src = [i - 1, j]
            else:
                src = [i, j - 1]
            out.append({"i": i, "j": j, "a": x[i - 1], "b": y[j - 1], "match": bool(match),
                        "from": src, "value": int(L[i, j])})
    return out


def f_beta(p, r, beta):
    denom = beta * beta * p + r
    if denom == 0:
        return 0.0
    return (1 + beta * beta) * p * r / denom


def rouge_l(cand, ref, beta=1.0):
    lcs = int(lcs_grid(ref, cand)[len(ref), len(cand)])
    m, n = len(ref), len(cand)
    recall = lcs / m if m else 0.0
    precision = lcs / n if n else 0.0
    return {"lcs": lcs, "m": m, "n": n, "recall": recall, "precision": precision, "f": f_beta(precision, recall, beta)}


# ---- classification metrics ----

def prf(tp, fp, fn, beta=1.0):
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    return {"precision": precision, "recall": recall, "f": f_beta(precision, recall, beta)}


def confusion_stats(M, beta=1.0):
    A = np.array(M, dtype=float)
    k = A.shape[0]
    total = float(A.sum())
    classes = []
    for i in range(k):
        tp = float(A[i, i])
        support = float(A[i, :].sum())
        fn = support - tp
        fp = float(A[:, i].sum()) - tp
        tn = total - tp - fn - fp
        classes.append({"tp": tp, "fp": fp, "fn": fn, "tn": tn, "support": support, **prf(tp, fp, fn, beta)})
    micro = prf(sum(c["tp"] for c in classes), sum(c["fp"] for c in classes), sum(c["fn"] for c in classes), beta)
    macro = {key: float(np.mean([c[key] for c in classes])) for key in ("precision", "recall", "f")}
    accuracy = float(np.trace(A)) / total if total else 0.0
    return {"classes": classes, "micro": micro, "macro": macro, "accuracy": accuracy, "total": total}


def arithmetic_mean(values):
    return float(np.mean(values)) if len(values) else float("nan")


def geometric_mean(values):
    if any(v <= 0 for v in values):
        return 0.0
    return float(np.exp(np.mean(np.log(values))))


# ---- dispatch ----

HANDLERS = {
    "evalTokens": lambda c: eval_tokens(c["text"]),
    "fBeta": lambda c: f_beta(c["p"], c["r"], c["beta"]),
    "prf": lambda c: prf(c["tp"], c["fp"], c["fn"], c["beta"]),
    "confusionStats": lambda c: confusion_stats(c["M"], c["beta"]),
    "arithmeticMean": lambda c: arithmetic_mean(c["values"]),
    "geometricMean": lambda c: geometric_mean(c["values"]),
    "clipTable": lambda c: clip_table(c["cand"], c["refs"], c["n"]),
    "modifiedPrecision": lambda c: modified_precision(c["cand"], c["refs"], c["n"]),
    "naivePrecision": lambda c: naive_precision(c["cand"], c["refs"], c["n"]),
    "closestRefLength": lambda c: closest_ref_len(c["c"], c["refLens"]),
    "brevityPenalty": lambda c: brevity_penalty(c["c"], c["r"]),
    "bleu": lambda c: bleu(c["cand"], c["refs"], c.get("maxN", 4), c.get("smooth", "none")),
    "rougeN": lambda c: rouge_n(c["cand"], c["ref"], c["n"]),
    "lcsTable": lambda c: lcs_table(c["x"], c["y"]),
    "lcsSteps": lambda c: lcs_steps(c["x"], c["y"]),
    "rougeL": lambda c: rouge_l(c["cand"], c["ref"], c.get("beta", 1)),
}


def main():
    missing = set(CASES) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c)) for c in cases} for fn, cases in CASES.items()}
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
