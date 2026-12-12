"""NumPy ref for js/core/ethics.js: formulas from definitions, not ported. Reads cases/ethics.json.
Prints {export: {case id: result}}; NaN and inf as null.
"""
import json
import math
from decimal import Decimal
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "ethics.json").read_text())
NAN = float("nan")


# ---- JSON <-> Python plumbing ----

def dec_num(x):
    """The cases file encodes non-finite numbers as the strings below."""
    return {"Infinity": math.inf, "-Infinity": -math.inf, "NaN": NAN}.get(x, x) if isinstance(x, str) else x


def enc(x):
    """Lists and dicts recursively; numpy scalars to Python; NaN and +-inf to None."""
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
        return None if (math.isnan(f) or math.isinf(f)) else f
    return x


def vec(x):
    return np.array(x, dtype=float)


def mat(x):
    return np.array(x, dtype=float).reshape(len(x), -1)


def is_nan(x):
    return x is None or (isinstance(x, float) and math.isnan(x))


# ---- vectors ----

def cosine_sim(u, v):
    """cos(u, v) = u.v / (|u| |v|). Undefined (NaN) when either vector has zero length."""
    nu = np.linalg.norm(vec(u))
    nv = np.linalg.norm(vec(v))
    if nu == 0 or nv == 0:
        return NAN
    return float(vec(u) @ vec(v) / (nu * nv))


def mean_of(xs):
    """Arithmetic mean. An empty list has no mean (NaN)."""
    xs = list(xs)
    if not xs:
        return NAN
    return float(sum(xs) / len(xs))


def sample_std(xs):
    """Sample standard deviation, divisor n - 1. Undefined for n < 2."""
    if len(xs) < 2:
        return NAN
    return float(np.std(np.array(xs, dtype=float), ddof=1))


def association(w, A, B):
    """s(w) = mean over A of cos(w, a) minus mean over B of cos(w, b)."""
    return mean_of(cosine_sim(w, a) for a in A) - mean_of(cosine_sim(w, b) for b in B)


def weat(X, Y, A, B):
    sX = [association(x, A, B) for x in X]
    sY = [association(y, A, B) for y in Y]
    pooled_std = sample_std(sX + sY)
    mX = mean_of(sX)
    mY = mean_of(sY)
    # Effect size is undefined when the pooled spread is (numerically) zero.
    effect = (mX - mY) / pooled_std if (not is_nan(pooled_std) and pooled_std >= 1e-9) else NAN
    return {"sX": sX, "sY": sY, "meanX": mX, "meanY": mY, "std": pooled_std, "effect": effect,
            "stat": float(sum(sX) - sum(sY))}


def gender_direction(A, B):
    """Unit vector from the mean of B to the mean of A. Zero vector if the two means coincide."""
    diff = vec(A).mean(axis=0) - vec(B).mean(axis=0)
    n = np.linalg.norm(diff)
    if n < 1e-12:
        return np.zeros_like(diff)
    return diff / n


def project_out(v, g):
    """Remove the component of v along g: v - (v . g_hat) g_hat. A zero g leaves v unchanged."""
    v = vec(v)
    g = vec(g)
    n = np.linalg.norm(g)
    if n == 0:
        return v.copy()
    g_hat = g / n
    return v - (v @ g_hat) * g_hat


def nearest(i, V, k):
    """Indices of the k rows closest to row i by cosine, row i excluded.
    Undefined similarities go last; exact ties keep the lower row index first."""
    scored = []
    for j in range(len(V)):
        if j == i:
            continue
        c = cosine_sim(V[i], V[j])
        scored.append((j, c))
    # Sort key: defined before undefined, then higher similarity, then lower index.
    scored.sort(key=lambda e: (1, 0.0, e[0]) if is_nan(e[1]) else (0, -e[1], e[0]))
    return [j for j, _ in scored[:k]]


def neighbour_purity(V, groups, k):
    shares = []
    for i in range(len(V)):
        nn = nearest(i, V, k)
        shares.append(sum(groups[j] == groups[i] for j in nn) / len(nn) if nn else NAN)
    return mean_of(shares)


def cluster_gap(V, groups):
    within, between = [], []
    for i in range(len(V)):
        for j in range(i + 1, len(V)):
            (within if groups[i] == groups[j] else between).append(cosine_sim(V[i], V[j]))
    return mean_of(within) - mean_of(between)


# ---- fairness ----

def safe_div(num, den):
    """Ratio that is undefined (NaN) for a non-positive denominator."""
    return num / den if den > 0 else NAN


def group_rates(t):
    tp, fp, fn, tn = t["tp"], t["fp"], t["fn"], t["tn"]
    total = tp + fp + fn + tn
    return {
        "n": total,
        "base": safe_div(tp + fn, total),
        "selection": safe_div(tp + fp, total),
        "tpr": safe_div(tp, tp + fn),
        "fpr": safe_div(fp, fp + tn),
        "ppv": safe_div(tp, tp + fp),
        "accuracy": safe_div(tp + tn, total),
    }


def nan_max(a, b):
    """Maximum that propagates NaN."""
    return NAN if (is_nan(a) or is_nan(b)) else max(a, b)


def nan_min(a, b):
    return NAN if (is_nan(a) or is_nan(b)) else min(a, b)


def fairness_gaps(a, b):
    ra = group_rates(a)
    rb = group_rates(b)
    tpr_gap = ra["tpr"] - rb["tpr"]
    fpr_gap = ra["fpr"] - rb["fpr"]
    lo = nan_min(ra["selection"], rb["selection"])
    hi = nan_max(ra["selection"], rb["selection"])
    return {
        "demographicParity": ra["selection"] - rb["selection"],
        "equalOpportunity": tpr_gap,
        "fprGap": fpr_gap,
        "equalisedOdds": nan_max(abs(tpr_gap), abs(fpr_gap)),
        "predictiveParity": ra["ppv"] - rb["ppv"],
        "accuracyGap": ra["accuracy"] - rb["accuracy"],
        # Four-fifths ratio: lower selection rate over higher. Undefined when both rates are zero.
        "disparateImpact": NAN if (is_nan(lo) or is_nan(hi) or hi == 0) else lo / hi,
    }


def within_tolerance(gaps, eps):
    def ok(g):
        return None if is_nan(g) else abs(g) <= eps

    di = gaps["disparateImpact"]
    return {
        "demographicParity": ok(gaps["demographicParity"]),
        "equalOpportunity": ok(gaps["equalOpportunity"]),
        "equalisedOdds": ok(gaps["equalisedOdds"]),
        "predictiveParity": ok(gaps["predictiveParity"]),
        "fourFifths": None if is_nan(di) else di >= 0.8,
    }


def implied_fpr(base, tpr, ppv):
    """Bayes: FPR forced when base rate, TPR and PPV are fixed. FPR = base/(1-base) * (1-PPV)/PPV * TPR."""
    return base / (1 - base) * (1 - ppv) / ppv * tpr


def implied_ppv(base, tpr, fpr):
    """PPV = TP / (TP + FP) with TP = base*TPR and FP = (1-base)*FPR (per unit population)."""
    tp = base * tpr
    fp = (1 - base) * fpr
    return NAN if tp + fp == 0 else tp / (tp + fp)


def table_from_rates(n, base, tpr, fpr):
    return {
        "tp": n * base * tpr,
        "fn": n * base * (1 - tpr),
        "fp": n * (1 - base) * fpr,
        "tn": n * (1 - base) * (1 - fpr),
    }


def impossibility(baseA, baseB, tpr, mode, shared, n=1000):
    def side(base):
        fpr = implied_fpr(base, tpr, shared) if mode == "ppv" else shared
        table = table_from_rates(n, base, tpr, fpr)
        return {"base": base, "fpr": fpr, "table": table, "rates": group_rates(table),
                "feasible": bool(0 <= fpr <= 1)}

    a = side(baseA)
    b = side(baseB)
    return {"a": a, "b": b, "gaps": fairness_gaps(a["table"], b["table"]),
            "feasible": a["feasible"] and b["feasible"]}


def table_at_threshold(scores, labels, thr):
    t = {"tp": 0, "fp": 0, "fn": 0, "tn": 0}
    for s, y in zip(scores, labels):
        predicted = s >= thr
        if y == 1:
            t["tp" if predicted else "fn"] += 1
        else:
            t["fp" if predicted else "tn"] += 1
    return t


# ---- environment ----

def training_energy_kwh(gpus, watts, hours, pue):
    """GPUs x power (kW) x hours x PUE."""
    return gpus * (watts / 1000.0) * hours * pue


def co2_kg(kwh, grams_per_kwh):
    return kwh * grams_per_kwh / 1000.0


def training_flops(params, tokens):
    return 6 * params * tokens


def flops_per_token(params):
    return 6 * params


def tokens_per_param(params, tokens):
    return tokens / params


def gpu_hours(flops, peak_tflops, mfu):
    """flops / (peak FLOP/s x utilisation) gives seconds; divide by 3600 for hours."""
    return flops / (peak_tflops * 1e12 * mfu) / 3600.0


def sci_parts(x):
    """Scientific notation via exact decimal exponent: 1 <= |mantissa| < 10."""
    if math.isinf(x) or math.isnan(x):
        return {"mantissa": NAN, "exponent": 0}
    if x == 0:
        return {"mantissa": 0.0, "exponent": 0}
    exponent = Decimal(abs(x)).adjusted()
    mantissa = float(Decimal(x).scaleb(-exponent))
    return {"mantissa": mantissa, "exponent": int(exponent)}


def match_score(chosen, key):
    return sum(1 for i, c in enumerate(chosen) if c is not None and c != "" and i < len(key) and c == key[i])


# ---- driver: one result per case ----

def cases_of(name):
    return CASES[name]


def run():
    out = {}
    out["dot"] = {c["id"]: float(vec(c["a"]) @ vec(c["b"])) for c in cases_of("dot")}
    out["norm"] = {c["id"]: float(np.linalg.norm(vec(c["a"]))) for c in cases_of("norm")}
    out["cosine"] = {c["id"]: cosine_sim(c["a"], c["b"]) for c in cases_of("cosine")}
    out["meanVector"] = {
        c["id"]: (enc(mat(c["vs"]).mean(axis=0)) if c["vs"] else []) for c in cases_of("meanVector")
    }
    out["mean"] = {c["id"]: mean_of(c["x"]) for c in cases_of("mean")}
    out["sampleStd"] = {c["id"]: sample_std(c["x"]) for c in cases_of("sampleStd")}
    out["association"] = {c["id"]: association(c["w"], c["A"], c["B"]) for c in cases_of("association")}
    out["weat"] = {c["id"]: weat(c["X"], c["Y"], c["A"], c["B"]) for c in cases_of("weat")}
    out["genderDirection"] = {c["id"]: gender_direction(c["A"], c["B"]) for c in cases_of("genderDirection")}
    out["projectOut"] = {c["id"]: project_out(c["v"], c["g"]) for c in cases_of("projectOut")}
    out["debias"] = {c["id"]: [project_out(v, c["g"]) for v in c["V"]] for c in cases_of("debias")}
    out["nearest"] = {c["id"]: nearest(c["i"], c["V"], c["k"]) for c in cases_of("nearest")}
    out["neighbourPurity"] = {
        c["id"]: neighbour_purity(c["V"], c["groups"], c["k"]) for c in cases_of("neighbourPurity")
    }
    out["clusterGap"] = {c["id"]: cluster_gap(c["V"], c["groups"]) for c in cases_of("clusterGap")}
    out["groupRates"] = {c["id"]: group_rates(c["t"]) for c in cases_of("groupRates")}
    out["fairnessGaps"] = {c["id"]: fairness_gaps(c["a"], c["b"]) for c in cases_of("fairnessGaps")}
    out["withinTolerance"] = {
        c["id"]: within_tolerance(fairness_gaps(c["a"], c["b"]), c["eps"]) for c in cases_of("withinTolerance")
    }
    out["impliedFpr"] = {c["id"]: implied_fpr(c["base"], c["tpr"], c["ppv"]) for c in cases_of("impliedFpr")}
    out["impliedPpv"] = {c["id"]: implied_ppv(c["base"], c["tpr"], c["fpr"]) for c in cases_of("impliedPpv")}
    out["tableFromRates"] = {
        c["id"]: table_from_rates(c.get("n", 1000), c["base"], c["tpr"], c["fpr"]) for c in cases_of("tableFromRates")
    }
    out["impossibility"] = {
        c["id"]: impossibility(c["baseA"], c["baseB"], c["tpr"], c["mode"], c["shared"], c.get("n", 1000))
        for c in cases_of("impossibility")
    }
    out["tableAtThreshold"] = {
        c["id"]: table_at_threshold(c["scores"], c["labels"], c["thr"]) for c in cases_of("tableAtThreshold")
    }
    out["trainingEnergyKwh"] = {
        c["id"]: training_energy_kwh(c["gpus"], c["watts"], c["hours"], c["pue"]) for c in cases_of("trainingEnergyKwh")
    }
    out["co2Kg"] = {c["id"]: co2_kg(c["kwh"], c["gramsPerKwh"]) for c in cases_of("co2Kg")}
    out["trainingFlops"] = {
        c["id"]: training_flops(c["params"], c["tokens"]) / c.get("scale", 1) for c in cases_of("trainingFlops")
    }
    out["flopsPerToken"] = {c["id"]: flops_per_token(c["params"]) for c in cases_of("flopsPerToken")}
    out["tokensPerParam"] = {c["id"]: tokens_per_param(c["params"], c["tokens"]) for c in cases_of("tokensPerParam")}
    out["gpuHours"] = {
        c["id"]: gpu_hours(dec_num(c["flops"]), c["peakTflops"], c["mfu"]) for c in cases_of("gpuHours")
    }
    out["sciParts"] = {c["id"]: sci_parts(dec_num(c["x"])) for c in cases_of("sciParts")}
    out["matchScore"] = {c["id"]: match_score(c["chosen"], c["key"]) for c in cases_of("matchScore")}
    return out


if __name__ == "__main__":
    print(json.dumps(enc(run()), allow_nan=False))
