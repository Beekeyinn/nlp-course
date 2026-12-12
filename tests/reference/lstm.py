"""NumPy ref for js/core/lstm.js, from the maths. Prints {export: {case: value}} plus problemBank.
LSTM: one W per gate on z=[h;x]; C=f*C+i*C~; h=o*tanh(C). Notebook draws use np.random.RandomState.
"""

import json
import math
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "lstm.json").read_text())


# ---- JSON <-> NumPy plumbing ----

def enc(x):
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


def arr(x):
    return np.asarray(x, dtype=float)


def col(v):
    """Vector -> column (n, 1)."""
    return arr(v).reshape(-1, 1)


def to_vec(d):
    """Column-valued step dict -> plain vectors (a (n, 1) array becomes length n)."""
    if isinstance(d, dict):
        return {k: to_vec(v) for k, v in d.items()}
    if isinstance(d, np.ndarray) and d.ndim == 2 and d.shape[1] == 1:
        return d[:, 0]
    return d


def P_arr(P):
    return {k: arr(v) for k, v in P.items()}


# ---- primitives ----

def sigmoid(x):
    return 1.0 / (1.0 + np.exp(-arr(x)))


def tanh_prime(h):
    return 1.0 - arr(h) ** 2


def round2(x):
    """Math.round(x * 100) / 100 for the toy weights (ties go toward +inf, as in JS)."""
    return math.floor(x * 100 + 0.5) / 100


def cum_prod(factors):
    out = [1.0]
    for f in factors:
        out.append(out[-1] * f)
    return out


# ---- LSTM (column form: every array is (size, batch)) ----

def lstm_step(P, x, h_prev, c_prev):
    z = np.vstack([h_prev, x])                       # hidden first, then input
    pre = {
        "f": P["Wf"] @ z + P["bf"][:, None],
        "i": P["Wi"] @ z + P["bi"][:, None],
        "C": P["WC"] @ z + P["bC"][:, None],
        "o": P["Wo"] @ z + P["bo"][:, None],
    }
    f = sigmoid(pre["f"])
    i = sigmoid(pre["i"])
    cand = np.tanh(pre["C"])
    o = sigmoid(pre["o"])
    fc = f * c_prev
    ic = i * cand
    c = fc + ic
    tanh_c = np.tanh(c)
    return {"z": z, "pre": pre, "f": f, "i": i, "cand": cand, "o": o,
            "fc": fc, "ic": ic, "c": c, "tanhC": tanh_c, "h": o * tanh_c}


def lstm_forward_vec(P, xs, h0, c0):
    h, c = col(h0), col(c0)
    out = []
    for k, x in enumerate(xs):
        st = lstm_step(P_arr(P), col(x), h, c)
        rec = {"t": k + 1, "x": arr(x), "hPrev": h[:, 0], "cPrev": c[:, 0]}
        rec.update(to_vec(st))
        out.append(rec)
        h, c = st["h"], st["c"]
    return out


def scalar_lstm(p):
    return {
        "Wf": [[p["fh"], p["fx"]]], "Wi": [[p["ih"], p["ix"]]],
        "WC": [[p["Ch"], p["Cx"]]], "Wo": [[p["oh"], p["ox"]]],
        "bf": [p["fb"]], "bi": [p["ib"]], "bC": [p["Cb"]], "bo": [p["ob"]],
    }


def lstm_scalar_run(p, xs, h0=0.0, c0=0.0):
    P = P_arr(scalar_lstm(p))
    h, c = col([h0]), col([c0])
    out = []
    for k, x in enumerate(xs):
        st = lstm_step(P, col([x]), h, c)
        out.append({
            "t": k + 1, "x": float(x), "hPrev": float(h[0, 0]), "cPrev": float(c[0, 0]),
            "z": st["z"][:, 0],
            "pre": {"f": float(st["pre"]["f"][0, 0]), "i": float(st["pre"]["i"][0, 0]),
                    "C": float(st["pre"]["C"][0, 0]), "o": float(st["pre"]["o"][0, 0])},
            "f": float(st["f"][0, 0]), "i": float(st["i"][0, 0]), "cand": float(st["cand"][0, 0]),
            "o": float(st["o"][0, 0]), "fc": float(st["fc"][0, 0]), "ic": float(st["ic"][0, 0]),
            "c": float(st["c"][0, 0]), "tanhC": float(st["tanhC"][0, 0]), "h": float(st["h"][0, 0]),
        })
        h, c = st["h"], st["c"]
    return out


def forget_gate(W, b, h, x):
    z = np.concatenate([arr(h), arr(x)])
    pre = arr(W) @ z + arr(b)
    return {"z": z, "pre": pre, "f": sigmoid(pre)}


# ---- vanilla RNN and BPTT (vectors) ----

def rnn_step(P, x, h_prev):
    a = arr(P["Whh"]) @ h_prev + arr(P["Wxh"]) @ arr(x) + arr(P["b"])
    h = np.tanh(a)
    return {"a": a, "h": h, "slope": tanh_prime(h)}


def rnn_forward(P, xs, h0):
    h = arr(h0)
    out = []
    for k, x in enumerate(xs):
        st = rnn_step(P, x, h)
        out.append({"t": k + 1, "x": arr(x), "hPrev": h, **st})
        h = st["h"]
    return out


def rnn_bptt(P, xs, h0, y):
    """Backprop through time for L = 1/2 |h_T - y|^2. Only the last hidden state is in the loss."""
    steps = rnn_forward(P, xs, h0)
    T = len(steps)
    Whh, Wxh = arr(P["Whh"]), arr(P["Wxh"])
    nh, nx = Whh.shape[0], Wxh.shape[1]
    h_T = steps[-1]["h"]
    loss = 0.5 * float(np.sum((h_T - arr(y)) ** 2))
    dh = [None] * (T + 1)
    da = [None] * (T + 1)
    terms = [None] * T
    dh[T] = h_T - arr(y)
    gWhh, gWxh, gb = np.zeros((nh, nh)), np.zeros((nh, nx)), np.zeros(nh)
    for t in range(T, 0, -1):
        st = steps[t - 1]
        da[t] = dh[t] * st["slope"]
        dh[t - 1] = Whh.T @ da[t]
        terms[t - 1] = np.outer(da[t], st["hPrev"])
        gWhh = gWhh + terms[t - 1]
        gWxh = gWxh + np.outer(da[t], arr(xs[t - 1]))
        gb = gb + da[t]

    # Self-check against central finite differences on every parameter entry.
    def loss_of(Q):
        return 0.5 * float(np.sum((rnn_forward(Q, xs, h0)[-1]["h"] - arr(y)) ** 2))

    eps = 1e-6
    for name, G in (("Whh", gWhh), ("Wxh", gWxh)):
        for idx in np.ndindex(G.shape):
            Qp = {k: arr(v).copy() for k, v in P.items()}
            Qm = {k: arr(v).copy() for k, v in P.items()}
            Qp[name][idx] += eps
            Qm[name][idx] -= eps
            fd = (loss_of(Qp) - loss_of(Qm)) / (2 * eps)
            assert abs(fd - G[idx]) < 1e-6, f"BPTT {name}{idx}: analytic {G[idx]} vs finite diff {fd}"
    for i in range(nh):
        Qp = {k: arr(v).copy() for k, v in P.items()}
        Qm = {k: arr(v).copy() for k, v in P.items()}
        Qp["b"][i] += eps
        Qm["b"][i] -= eps
        fd = (loss_of(Qp) - loss_of(Qm)) / (2 * eps)
        assert abs(fd - gb[i]) < 1e-6, f"BPTT b[{i}]: analytic {gb[i]} vs finite diff {fd}"

    return {"steps": steps, "loss": loss, "dh": dh, "da": da, "terms": terms,
            "gWhh": gWhh, "gWxh": gWxh, "gb": gb}


def scalar_rnn(p):
    return {"Whh": [[p["whh"]]], "Wxh": [[p["wxh"]]], "b": [p["b"]]}


# ---- Colah GRU ----

def gru_step(P, x, h_prev):
    z = np.concatenate([h_prev, arr(x)])
    zg = sigmoid(arr(P["Wz"]) @ z)
    r = sigmoid(arr(P["Wr"]) @ z)
    r_h = r * h_prev
    cand = np.tanh(arr(P["W"]) @ np.concatenate([r_h, arr(x)]))
    h = (1 - zg) * h_prev + zg * cand
    return {"z": z, "zg": zg, "r": r, "rhPrev": r_h, "cand": cand, "h": h}


def scalar_gru(p):
    return {"Wz": [[p["zh"], p["zx"]]], "Wr": [[p["rh"], p["rx"]]], "W": [[p["ch"], p["cx"]]]}


# ---- counts, toy weights, curves ----

def rnn_params(nh, nx, biases=1):
    return nh * nh + nh * nx + biases * nh


def lstm_params(nh, nx, biases=1):
    return 4 * (nh * (nh + nx) + biases * nh)


def gru_params(nh, nx, biases=1):
    return 3 * (nh * (nh + nx) + biases * nh)


def toy_lstm_params(nH, nX):
    def W(g):
        return [[round2(0.8 * math.sin(1.3 * (r + 1) + 0.7 * (c + 1) + 2.1 * g)) for c in range(nH + nX)] for r in range(nH)]

    def b(g):
        return [round2(0.3 * math.cos(1.1 * (r + 1) + 1.9 * g)) for r in range(nH)]

    return {"Wf": W(0), "Wi": W(1), "WC": W(2), "Wo": W(3), "bf": b(0), "bi": b(1), "bC": b(2), "bo": b(3)}


def toy_rnn_params(nH, nX):
    return {
        "Whh": [[round2(0.6 * math.sin(1.3 * (r + 1) + 0.7 * (c + 1) + 0.5)) for c in range(nH)] for r in range(nH)],
        "Wxh": [[round2(0.8 * math.sin(1.1 * (r + 1) + 0.9 * (c + 1) + 1.2)) for c in range(nX)] for r in range(nH)],
        "b": [round2(0.2 * math.cos(1.7 * (r + 1))) for r in range(nH)],
    }


def gradient_curves(f, w, slope, n):
    return {"gaps": list(range(n + 1)), "lstm": cum_prod([f] * n), "rnn": cum_prod([w * slope] * n)}


def steps_to_fall(r, thr=0.01):
    if 0 < r < 1:
        return math.log(thr) / math.log(r)
    return math.inf


def cell_path(fs, k, t):
    p = 1.0
    for j in range(k + 1, t + 1):
        p *= fs[j - 1]
    return p


# ---- notebook exercises (course RNN_SUPP_03 order of draws) ----

def numpy_rs(c):
    rs = np.random.RandomState(c["seed"])
    out = []
    for o in c["ops"]:
        if o["op"] == "random":
            out.append(rs.random_sample(o["n"]).tolist())
        elif o["op"] == "gauss":
            out.append(rs.standard_normal(o["n"]).tolist())
        else:
            out.append(rs.randn(*o["shape"]).tolist())
    return out


def softmax_cols(z):
    """Softmax over the output axis (axis 0): each column is a distribution."""
    z = arr(z)
    e = np.exp(z - z.max(axis=0, keepdims=True))
    return e / e.sum(axis=0, keepdims=True)


def notebook_lstm(T, seed):
    rs = np.random.RandomState(seed)
    cell = T == 0
    x = rs.randn(3, 10) if cell else rs.randn(3, 10, T)
    a0 = rs.randn(5, 10)
    c0 = rs.randn(5, 10) if cell else np.zeros((5, 10))
    P = {}
    for g in ("f", "i", "o", "C"):                 # draw order: Wf,bf, Wi,bi, Wo,bo, WC,bC
        P["W" + g] = rs.randn(5, 8)
        P["b" + g] = rs.randn(5, 1)[:, 0]
    if cell:
        st = lstm_step(P, x, a0, c0)
        return {"a": st["h"], "c": st["c"]}
    h, c = a0, c0
    hs, cs = [], []
    for t in range(T):
        st = lstm_step(P, x[:, :, t], h, c)
        h, c = st["h"], st["c"]
        hs.append(h)
        cs.append(c)
    return {"a": np.stack(hs, axis=2), "c": np.stack(cs, axis=2)}


def notebook_rnn_cell(seed):
    rs = np.random.RandomState(seed)
    x = rs.randn(3, 10)
    a0 = rs.randn(5, 10)
    Waa = rs.randn(5, 5)
    Wax = rs.randn(5, 3)
    rs.randn(2, 5)                                   # Wya: drawn, not used by the cell
    ba = rs.randn(5, 1)
    return {"aNext": np.tanh(Waa @ a0 + Wax @ x + ba)}


# ---- problem bank: lstm exercises PB-lstm-04..07 (forward pass, with the output layer y) ----

def problem_bank():
    # PB-lstm-04: rnn_cell_forward, seed 1, draws x, a_prev, Waa, Wax, Wya, ba, by.
    rs = np.random.RandomState(1)
    x = rs.randn(3, 10); a0 = rs.randn(5, 10); Waa = rs.randn(5, 5); Wax = rs.randn(5, 3)
    Wya = rs.randn(2, 5); ba = rs.randn(5, 1); by = rs.randn(2, 1)
    a_next = np.tanh(Waa @ a0 + Wax @ x + ba)
    y = softmax_cols(Wya @ a_next + by)
    pb04 = {"aNext4": a_next[4], "yt1": y[1]}

    # PB-lstm-05: rnn_forward, T_x = 4, same parameter order after x (3,10,4) and a0 (5,10).
    rs = np.random.RandomState(1)
    x = rs.randn(3, 10, 4); a0 = rs.randn(5, 10); Waa = rs.randn(5, 5); Wax = rs.randn(5, 3)
    Wya = rs.randn(2, 5); ba = rs.randn(5, 1); by = rs.randn(2, 1)
    A = np.zeros((5, 10, 4)); Y = np.zeros((2, 10, 4))
    h = a0
    for t in range(4):
        h = np.tanh(Waa @ h + Wax @ x[:, :, t] + ba)
        A[:, :, t] = h
        Y[:, :, t] = softmax_cols(Wya @ h + by)
    pb05 = {"a41": A[4, 1, :], "y13": Y[1, 3, :]}

    # PB-lstm-06: lstm_cell_forward, draws x, a_prev, c_prev, then Wf,bf, Wi,bi, Wo,bo, Wc,bc, Wy,by.
    rs = np.random.RandomState(1)
    x = rs.randn(3, 10); a0 = rs.randn(5, 10); c0 = rs.randn(5, 10)
    P = {}
    for g in ("f", "i", "o", "C"):
        P["W" + g] = rs.randn(5, 8)
        P["b" + g] = rs.randn(5, 1)[:, 0]
    Wy = rs.randn(2, 5); by = rs.randn(2, 1)
    st = lstm_step(P, x, a0, c0)
    y = softmax_cols(Wy @ st["h"] + by)
    pb06 = {"aNext4": st["h"][4], "cNext2": st["c"][2], "yt1": y[1]}

    # PB-lstm-07: lstm_forward, T_x = 7, c0 = 0, same parameter order.
    rs = np.random.RandomState(1)
    x = rs.randn(3, 10, 7); a0 = rs.randn(5, 10)
    P = {}
    for g in ("f", "i", "o", "C"):
        P["W" + g] = rs.randn(5, 8)
        P["b" + g] = rs.randn(5, 1)[:, 0]
    Wy = rs.randn(2, 5); by = rs.randn(2, 1)
    h, c = a0, np.zeros((5, 10))
    A = np.zeros((5, 10, 7)); C = np.zeros((5, 10, 7)); Y = np.zeros((2, 10, 7))
    for t in range(7):
        st = lstm_step(P, x[:, :, t], h, c)
        h, c = st["h"], st["c"]
        A[:, :, t] = h
        C[:, :, t] = c
        Y[:, :, t] = softmax_cols(Wy @ h + by)
    pb07 = {"a436": A[4, 3, 6], "c121": C[1, 2, 1], "y143": Y[1, 4, 3]}

    return {"pb04": pb04, "pb05": pb05, "pb06": pb06, "pb07": pb07}


# ---- handlers: one per export in js/core/lstm.js ----

def _scalar_run_case(c):
    return lstm_scalar_run(c["p"], c["xs"], c.get("h0", 0), c.get("c0", 0))


HANDLERS = {
    "sigmoid": lambda c: sigmoid(c["x"]),
    "tanhPrime": lambda c: tanh_prime(c["h"]),
    "zeros": lambda c: [0.0] * c["n"],
    "concat": lambda c: list(c["h"]) + list(c["x"]),
    "matVec": lambda c: arr(c["W"]) @ arr(c["v"]),
    "vecAdd": lambda c: arr(c["a"]) + arr(c["b"]),
    "hadamard": lambda c: arr(c["a"]) * arr(c["b"]),
    "transpose": lambda c: arr(c["M"]).T,
    "outer": lambda c: np.outer(arr(c["a"]), arr(c["b"])),
    "roundTo": lambda c: math.floor(c["x"] * 10 ** c["d"] + 0.5) / 10 ** c["d"],
    "lstmStep": lambda c: to_vec(lstm_step(P_arr(c["P"]), col(c["x"]), col(c["hPrev"]), col(c["cPrev"]))),
    "forgetGate": lambda c: forget_gate(c["W"], c["b"], c["h"], c["x"]),
    "lstmForward": lambda c: lstm_forward_vec(c["P"], c["xs"], c["h0"], c["c0"]),
    "scalarLstm": lambda c: scalar_lstm(c["p"]),
    "lstmScalarRun": _scalar_run_case,
    "rnnStep": lambda c: rnn_step(P_arr(c["P"]), arr(c["x"]), arr(c["hPrev"])),
    "rnnForward": lambda c: rnn_forward(P_arr(c["P"]), c["xs"], c["h0"]),
    "scalarRnn": lambda c: scalar_rnn(c["p"]),
    "rnnBptt": lambda c: rnn_bptt(P_arr(c["P"]), c["xs"], c["h0"], c["y"]),
    "cumProd": lambda c: cum_prod(c["factors"]),
    "gradientCurves": lambda c: gradient_curves(c["f"], c["w"], c["slope"], c["n"]),
    "stepsToFall": lambda c: steps_to_fall(c["r"], c.get("thr", 0.01)),
    "cellPath": lambda c: cell_path(c["fs"], c["k"], c["t"]),
    "gruStep": lambda c: gru_step(P_arr(c["P"]), c["x"], arr(c["hPrev"])),
    "scalarGru": lambda c: scalar_gru(c["p"]),
    "rnnParams": lambda c: rnn_params(c["nh"], c["nx"], c.get("biases", 1)),
    "lstmParams": lambda c: lstm_params(c["nh"], c["nx"], c.get("biases", 1)),
    "gruParams": lambda c: gru_params(c["nh"], c["nx"], c.get("biases", 1)),
    "toyLstmParams": lambda c: toy_lstm_params(c["nH"], c["nX"]),
    "toyRnnParams": lambda c: toy_rnn_params(c["nH"], c["nX"]),
    "NumpyRandomState": numpy_rs,
    "notebookLstm": lambda c: notebook_lstm(c["T"], c["seed"]),
    "notebookRnnCell": lambda c: notebook_rnn_cell(c["seed"]),
}


def main():
    missing = set(CASES) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c)) for c in cases} for fn, cases in CASES.items()}
    out["problemBank"] = enc(problem_bank())
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
