"""NumPy ref for js/core/lm.js. From the maths, not a port. Prints {export: {id: result}, constants}; seeded weights regenerated."""
import json
import math
import unicodedata
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "lm.json").read_text())
FIX = CASES["fixtures"]
M32 = 0xFFFFFFFF
START = "<s>"


# ---- JSON plumbing ----

def enc(x):
    """Arrays to lists, numpy scalars to Python, bool before int. NaN or inf is an error: the reference must not produce one."""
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
        if math.isnan(f) or math.isinf(f):
            raise ValueError("reference produced NaN or infinity")
        return f
    return x


# ---- seeded generator: mulberry32 and Box-Muller, rewritten from the definitions ----

def imul(a, b):
    """32-bit wrap-around product, as Math.imul does it (bit pattern only)."""
    return (a * b) & M32


def mulberry32(seed):
    state = seed & M32

    def rng():
        nonlocal state
        state = (state + 0x6D2B79F5) & M32
        t = state
        t = imul(t ^ (t >> 15), t | 1)
        t = (t ^ ((t + imul(t ^ (t >> 7), t | 61)) & M32)) & M32
        return ((t ^ (t >> 14)) & M32) / 4294967296.0

    return rng


def gauss(rng):
    """Box-Muller: the first draw feeds the log, the second the cosine."""
    u1 = rng()
    u2 = rng()
    return math.sqrt(-2.0 * math.log(1.0 - u1)) * math.cos(2.0 * math.pi * u2)


def seeded(rows, cols, seed, std):
    rng = mulberry32(seed)
    return [[std * gauss(rng) for _ in range(cols)] for _ in range(rows)]


# ---- bigram LM ----

WORD_CHAR = lambda ch: unicodedata.category(ch)[0] in "LMN"  # noqa: E731


def lm_tokens(text):
    """WORD of js/core/text.js, lowercased: letter/mark/digit runs, one ' or ’ kept inside a word; . ! ? each become '.'."""
    s = str(text).lower()
    out, i, n = [], 0, len(s)
    while i < n:
        ch = s[i]
        if WORD_CHAR(ch):
            j = i
            while j < n and WORD_CHAR(s[j]):
                j += 1
            while j + 1 < n and s[j] in "'’" and WORD_CHAR(s[j + 1]):
                j += 1
                while j < n and WORD_CHAR(s[j]):
                    j += 1
            out.append(s[i:j])
            i = j
        elif ch in ".!?":
            out.append(".")
            i += 1
        else:
            i += 1
    return out


def train_bigram(sentences):
    seqs = [lm_tokens(s) for s in sentences]
    words = list(dict.fromkeys(w for seq in seqs for w in seq))
    vocab = [START] + words
    index = {w: i for i, w in enumerate(vocab)}
    uni = [0] * len(vocab)
    bi = [[0] * len(vocab) for _ in vocab]
    for seq in seqs:
        full = [START] + seq
        for i in range(len(full) - 1):
            a, b = index[full[i]], index[full[i + 1]]
            uni[a] += 1
            bi[a][b] += 1
    return {"vocab": vocab, "uni": uni, "bi": bi, "V": len(words)}


def bigram_prob(model, left, word, k=0.1):
    """Add-k: (count(left, word) + k) / (count(left) + k V)."""
    vocab = model["vocab"]
    a = vocab.index(left) if left in vocab else -1
    b = vocab.index(word) if word in vocab else -1
    c = model["uni"][a] if a >= 0 else 0
    cw = model["bi"][a][b] if (a >= 0 and b >= 0) else 0
    return (cw + k) / (c + k * model["V"])


def _ranked(words, probs):
    order = sorted(range(len(words)), key=lambda i: (-probs[i], i))
    return [{"word": words[i], "p": probs[i]} for i in order]


def predict_ar(model, left, k=0.1):
    words = model["vocab"][1:]
    return _ranked(words, [bigram_prob(model, left, w, k) for w in words])


def predict_mlm(model, left, right, k=0.1):
    """Score each candidate by P(w | left) * P(right | w), then renormalise. right None: the mask is last, so this is AR."""
    words = model["vocab"][1:]
    scores = []
    for w in words:
        s = bigram_prob(model, left, w, k)
        if right is not None:
            s *= bigram_prob(model, w, right, k)
        scores.append(s)
    z = sum(scores)
    return _ranked(words, [s / z for s in scores])


def mask_demo(model, tokens, t, k=0.1):
    truth = tokens[t]
    left = tokens[t - 1] if t > 0 else START
    right = tokens[t + 1] if t + 1 < len(tokens) else None
    ar = predict_ar(model, left, k)
    mlm = predict_mlm(model, left, right, k)
    p_ar = next(x["p"] for x in ar if x["word"] == truth)
    p_mlm = next(x["p"] for x in mlm if x["word"] == truth)
    return {"tokens": tokens, "t": t, "truth": truth, "left": left, "right": right, "ar": ar, "mlm": mlm,
            "pAR": p_ar, "pMLM": p_mlm, "lossAR": -math.log(p_ar), "lossMLM": -math.log(p_mlm)}


def context_row(n, t, kind):
    """MLM sees every other position; AR sees only the positions before the target."""
    if kind == "mlm":
        return [j != t for j in range(n)]
    return [j < t for j in range(n)]


# ---- prompting toy ----

PROMPT_CLASSES = ["Positive", "Neutral", "Negative", "(rambling text)"]
DEMO_REVIEWS = ["The setup was effortless.", "It works, but nothing stands out.", "I love the fast screen.", "The case arrived broken."]
LEX_POS = {"effortless", "great", "love", "excellent", "fast", "good", "easy", "perfect", "happy"}
LEX_NEG = {"died", "broken", "slow", "bad", "terrible", "poor", "crashed", "refund", "disappointed", "worst"}
LEX_NEU = {"okay", "average", "fine", "works", "nothing"}


def cue_counts(text):
    tokens = lm_tokens(text)
    found = {"pos": [], "neg": [], "neu": []}
    for t in tokens:
        if t in LEX_POS:
            found["pos"].append(t)
        if t in LEX_NEG:
            found["neg"].append(t)
        if t in LEX_NEU:
            found["neu"].append(t)
    return {"tokens": tokens, "pos": len(found["pos"]), "neg": len(found["neg"]), "neu": len(found["neu"]), "found": found}


def softmax(z):
    z = np.asarray(z, dtype=float)
    e = np.exp(z - z.max())
    return e / e.sum()


def prompt_logits(query, demos, cot):
    counts = cue_counts(query)
    s = len(demos)
    fmt = s / (s + 1)
    w = 1.6 * (1.5 if cot else 1.0)
    prior = [0.2, 0.3, 0.2, 1.5]
    no_sentiment = counts["pos"] + counts["neg"] == 0
    cue = [w * counts["pos"], w * (counts["neu"] + (0.4 if no_sentiment else 0.0)), w * counts["neg"], 0.0]
    fmt_term = [0.5 * fmt, 0.5 * fmt, 0.5 * fmt, -2.5 * fmt - (0.5 if cot else 0.0)]
    demo = [(sum(1 for d in demos if d == c) / s if s else 0.0) for c in (0, 1, 2)] + [0.0]
    logits = [prior[i] + cue[i] + fmt_term[i] + demo[i] for i in range(4)]
    return {"classes": PROMPT_CLASSES, "prior": prior, "cue": cue, "format": fmt_term, "demo": demo,
            "logits": logits, "probs": softmax(logits), "counts": counts, "fmt": fmt}


def build_prompt(query, demos, cot):
    lines = ["Classify the sentiment as Positive, Neutral or Negative."]
    for i, label in enumerate(demos):
        lines += [f"Review: {DEMO_REVIEWS[i]}", f"Label: {PROMPT_CLASSES[label]}"]
    lines.append(f"Review: {query}")
    lines.append("Think step by step, then give the label." if cot else "Label:")
    return "\n".join(lines)


# ---- LoRA and parameter counts ----

def lora_params(d, k, r):
    """A is r x k and B is d x r, so r(d + k) trainable entries against d k frozen."""
    return r * (d + k)


def lora_summary(d, k, r, targets=2, layers=1):
    per_matrix = lora_params(d, k, r)
    frozen = d * k
    return {"perMatrix": per_matrix, "frozen": frozen, "fraction": per_matrix / frozen, "perLayer": per_matrix * targets,
            "total": per_matrix * targets * layers, "adapted": frozen * targets * layers}


def lora_delta(B, A, alpha, r):
    return (alpha / r) * (np.array(B, dtype=float) @ np.array(A, dtype=float))


def matrix_rank(M, tol=1e-9):
    """Count singular values above an absolute tolerance (SVD, not the elimination the JS uses)."""
    s = np.linalg.svd(np.array(M, dtype=float), compute_uv=False)
    return int(np.sum(s > tol))


def model_params(kind, layers, dModel, dff, vocab, ffn="relu", untied=False, decLayers=None):
    decLayers = layers if decLayers is None else decLayers
    attn = 4 * dModel * dModel
    ff = (3 if ffn == "swiglu" else 2) * dModel * dff
    emb = vocab * dModel
    head = emb if untied else 0
    if kind == "encdec":
        body = layers * (attn + ff) + decLayers * (2 * attn + ff)
    else:
        body = layers * (attn + ff)
    return {"attn": attn, "ff": ff, "emb": emb, "head": head, "perLayer": attn + ff, "body": body, "total": body + emb + head}


# ---- LLaMA pieces ----

def rms(x, eps=1e-6):
    x = np.asarray(x, dtype=float)
    return math.sqrt(float(np.mean(x * x)) + eps)


def rms_norm(x, eps=1e-6):
    x = np.asarray(x, dtype=float)
    return x / rms(x, eps)


def silu(z):
    return z / (1.0 + math.exp(-z))


def swiglu(x, Wg, Wu, Wd):
    x = np.asarray(x, dtype=float)
    g = x @ np.array(Wg, dtype=float)
    u = x @ np.array(Wu, dtype=float)
    gate = np.array([silu(v) for v in g])
    hidden = gate * u
    return {"g": g, "u": u, "gate": gate, "hidden": hidden, "output": hidden @ np.array(Wd, dtype=float)}


def rope(x, pos, base=10000.0):
    """Each pair (x[2i], x[2i+1]) is rotated by pos / base^(2i/d)."""
    x = np.asarray(x, dtype=float)
    d = len(x)
    out = np.zeros(d)
    for i in range(d // 2):
        theta = pos / base ** (2 * i / d)
        c, s = math.cos(theta), math.sin(theta)
        R = np.array([[c, -s], [s, c]])
        out[2 * i:2 * i + 2] = R @ x[2 * i:2 * i + 2]
    return out


def rope_score(q, k, m, n):
    return float(np.dot(rope(q, m), rope(k, n)))


# ---- family toy (fixed weights, no training) ----

FAM_D = 4
FAM_WORDS = ["the", "cat", "dog", "sat", "slept", "on", "mat"]
FAM_VEC = {
    "the": [0.5, 0, 0, 0], "cat": [1.5, 0, 2, 0], "dog": [1.5, 0, 1.8, 0.2], "sat": [0, 1.5, 0.2, 0],
    "slept": [0, 1.4, 0.4, 0], "on": [0.2, 0.3, 0, 0.6], "mat": [1.2, 0, 0, 1.5],
}
MASK_VEC = [0.4, 0.4, 0.4, 0.4]
BOS_VEC = [0.2, 0.2, 0.2, 0.2]
FAM_W = {"Wg": seeded(4, 6, 31, 0.6), "Wu": seeded(4, 6, 32, 0.6), "Wd": seeded(6, 4, 33, 0.6)}
LORA_DEMO = {"W0": seeded(4, 4, 41, 0.5), "B": seeded(4, 4, 42, 0.5), "A": seeded(4, 4, 43, 0.5)}


def pe_matrix(n, d):
    """Sinusoidal PE, interleaved: even columns sin, odd columns cos, angle pos / 10000^(2i/d)."""
    P = np.zeros((n, d))
    for p in range(n):
        for i in range(d // 2):
            angle = p / 10000 ** (2 * i / d)
            P[p, 2 * i] = math.sin(angle)
            P[p, 2 * i + 1] = math.cos(angle)
    return P


def causal(n):
    i = np.arange(n)[:, None]
    j = np.arange(n)[None, :]
    return np.where(j <= i, 0.0, -np.inf)


def attn(Q, K, V, mask=None):
    Q = np.asarray(Q, dtype=float)
    Z = (Q @ np.asarray(K, dtype=float).T) / math.sqrt(Q.shape[1])
    if mask is not None:
        Z = Z + mask
    E = np.exp(Z - Z.max(axis=1, keepdims=True))
    W = E / E.sum(axis=1, keepdims=True)
    return W @ np.asarray(V, dtype=float), W


def embed(tokens):
    return np.array([FAM_VEC.get(w, [0.0, 0.0, 0.0, 0.0]) for w in tokens], dtype=float)


def readout(hidden):
    logits = np.array([float(np.dot(hidden, FAM_VEC[w])) for w in FAM_WORDS])
    probs = softmax(logits)
    return {"hidden": hidden, "logits": logits, "probs": probs, "best": FAM_WORDS[int(np.argmax(probs))]}


def fam_forward(kind, tokens):
    n = len(tokens)
    emb = embed(tokens)
    if kind == "llama":
        norm1 = np.array([rms_norm(r) for r in emb])
        Qr = np.array([rope(norm1[i], i) for i in range(n)])
        att_out, _ = attn(Qr, Qr, norm1, causal(n))
        res1 = emb + att_out
        norm2 = np.array([rms_norm(r) for r in res1])
        ff = np.array([swiglu(r, FAM_W["Wg"], FAM_W["Wu"], FAM_W["Wd"])["output"] for r in norm2])
        res2 = res1 + ff
        return {"headRow": n - 1, "n": n, **readout(res2[n - 1])}
    pe = pe_matrix(n, FAM_D)
    if kind == "bert":
        X = emb.copy()
        X[n - 1] = MASK_VEC
        Xp = X + pe
        out, _ = attn(Xp, Xp, Xp)
        return {"headRow": n - 1, "n": n, **readout(out[n - 1])}
    Xp = emb + pe
    if kind == "gpt":
        out, _ = attn(Xp, Xp, Xp, causal(n))
        return {"headRow": n - 1, "n": n, **readout(out[n - 1])}
    enc_out, _ = attn(Xp, Xp, Xp)
    Y = np.array(BOS_VEC) + pe_matrix(1, FAM_D)
    msa_out, _ = attn(Y, Y, Y, causal(1))
    cross_out, _ = attn(msa_out, enc_out, enc_out)
    return {"headRow": 0, "n": n, **readout(cross_out[0])}


# ---- handlers: one per export that has cases ----

def _model(c):
    return train_bigram(c.get("sentences", FIX["corpus"]))


HANDLERS = {
    "lmTokens": lambda c: lm_tokens(c["text"]),
    "trainBigram": lambda c: train_bigram(c.get("sentences", FIX["corpus"])),
    "bigramProb": lambda c: bigram_prob(_model(c), c["left"], c["word"], c.get("k", 0.1)),
    "predictAR": lambda c: predict_ar(_model(c), c["left"], c.get("k", 0.1)),
    "predictMLM": lambda c: predict_mlm(_model(c), c["left"], c.get("right"), c.get("k", 0.1)),
    "maskDemo": lambda c: mask_demo(_model(c), c["tokens"], c["t"], c.get("k", 0.1)),
    "contextRow": lambda c: context_row(c["n"], c["t"], c["kind"]),
    "cueCounts": lambda c: cue_counts(c["text"]),
    "promptLogits": lambda c: prompt_logits(c["query"], c["demos"], c.get("cot", False)),
    "buildPrompt": lambda c: build_prompt(c["query"], c["demos"], c.get("cot", False)),
    "loraParams": lambda c: lora_params(c["d"], c["k"], c["r"]),
    "loraSummary": lambda c: lora_summary(c["d"], c["k"], c["r"], c.get("targets", 2), c.get("layers", 1)),
    "loraDelta": lambda c: lora_delta(c["B"], c["A"], c["alpha"], c["r"]),
    "matrixRank": lambda c: matrix_rank(c["M"]),
    "modelParams": lambda c: model_params(c["kind"], c["layers"], c["dModel"], c["dff"], c["vocab"],
                                          c.get("ffn", "relu"), c.get("untied", False), c.get("decLayers")),
    "rms": lambda c: rms(c["x"], c.get("eps", 1e-6)),
    "rmsNorm": lambda c: rms_norm(c["x"], c.get("eps", 1e-6)),
    "silu": lambda c: silu(c["z"]),
    "swiGLU": lambda c: swiglu(c["x"], c["Wg"], c["Wu"], c["Wd"]),
    "rope": lambda c: rope(c["x"], c["pos"], c.get("base", 10000.0)),
    "ropeScore": lambda c: rope_score(c["q"], c["k"], c["m"], c["n"]),
    "famForward": lambda c: fam_forward(c["kind"], c["tokens"]),
}


def constants():
    return {
        "LM_CORPUS": FIX["corpus"],
        "START": START,
        "PROMPT_CLASSES": PROMPT_CLASSES,
        "DEMO_REVIEWS": DEMO_REVIEWS,
        "FAM_D": FAM_D,
        "FAM_WORDS": FAM_WORDS,
        "FAM_VEC": FAM_VEC,
        "MASK_VEC": MASK_VEC,
        "BOS_VEC": BOS_VEC,
        "FAM_W": FAM_W,
        "LORA_DEMO": LORA_DEMO,
    }


def main():
    missing = set(k for k in CASES if k != "fixtures") - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c)) for c in CASES[fn]} for fn in HANDLERS if fn in CASES}
    out["constants"] = enc(constants())
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
