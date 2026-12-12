"""NumPy ref for js/core/embeddings.js, from the maths. Prints {export: {case id: result}}; NaN to null."""
import json
import math
import unicodedata
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "embeddings.json").read_text(encoding="utf-8"))
MASK = 0xFFFFFFFF
NAN = float("nan")


# ---- JSON <-> NumPy plumbing ----

def enc(x):
    """Arrays and numpy scalars to plain Python; NaN to null; tuples to lists."""
    if isinstance(x, dict):
        return {str(k): enc(v) for k, v in x.items()}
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
        return None if math.isnan(f) else f
    return x


def vec(x):
    return np.asarray(x, dtype=float)


# ---- RNG: mulberry32 from its definition, 32-bit wrap after every operation ----

def mulberry32(seed):
    state = seed & MASK  # JS seed >>> 0

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & MASK
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & MASK          # imul(t ^ t>>>15, t|1)
        t = t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & MASK)) & MASK)
        return ((t ^ (t >> 14)) & MASK) / 4294967296.0

    return draw


def fnv1a(s):
    h = 2166136261
    for b in s.encode("utf-8"):
        h = ((h ^ b) * 16777619) & MASK
    return h


# ---- vectors ----

def dot(a, b):
    return float(vec(a) @ vec(b))


def norm(a):
    return float(np.sqrt(vec(a) @ vec(a)))


def euclidean(a, b):
    d = vec(a) - vec(b)
    return float(np.sqrt(d @ d))


def cosine(a, b):
    na, nb = norm(a), norm(b)
    if na * nb == 0:
        return NAN
    return dot(a, b) / (na * nb)


def angle_deg(a, b):
    c = cosine(a, b)
    if math.isnan(c):
        return NAN
    return math.acos(min(1.0, max(-1.0, c))) * 180.0 / math.pi


def normalize(v):
    n = norm(v)
    if n == 0:
        return [0.0] * len(v)
    return (vec(v) / n).tolist()


def center_rows(M):
    M = vec(M)
    mean = M.sum(axis=0) / M.shape[0]
    return {"mean": mean, "centered": M - mean}


def unit_rows(M):
    return [normalize(r) for r in M]


# ---- similarity ----

def similarity(a, b, metric="cosine"):
    if metric == "dot":
        return dot(a, b)
    if metric == "euclidean":
        return euclidean(a, b)
    return cosine(a, b)


def rank_by(query, words, vecs, metric="cosine", exclude=(), k=None):
    rows = []
    for i, w in enumerate(words):
        if w in exclude:
            continue
        rows.append({"word": w, "index": i, "score": similarity(query, vecs[i], metric)})
    # cosine and dot: bigger first; euclidean: smaller first. NaN scores sort after everything.
    sign = 1.0 if metric == "euclidean" else -1.0

    def key(r):
        return (math.inf, r["index"]) if math.isnan(r["score"]) else (sign * r["score"], r["index"])

    rows.sort(key=key)
    return rows if k is None else rows[:k]


def one_hot(i, n):
    return [1 if i == j else 0 for j in range(n)]


def analogy_vector(a, b, c):
    return vec(b) - vec(a) + vec(c)


# ---- counting facts ----

def sgns_cost(V, d, k):
    # full softmax scores all V outputs with d multiplications each; SGNS scores k+1 targets
    return {"fullSoftmax": V * d, "sgns": (k + 1) * d}


# ---- SGNS math ----

def sigmoid(x):
    # sigma(x) = (1 + tanh(x/2)) / 2 is stable at both tails
    return 0.5 * (1.0 + np.tanh(np.asarray(x, dtype=float) / 2.0))


def sgns_grad(e, u_pos, u_negs):
    """Negative-sampling loss for one centre vector: -ln s(e.u_pos) - sum ln(1 - s(e.u_n))."""
    e = vec(e)
    T = np.array([vec(u_pos), *[vec(u) for u in u_negs]], dtype=float)
    labels = np.zeros(T.shape[0])
    labels[0] = 1.0
    scores = T @ e
    probs = sigmoid(scores)
    # -ln s(x) = ln(1 + e^-x); -ln(1 - s(x)) = ln(1 + e^x)
    loss = float(np.sum(np.logaddexp(0.0, np.where(labels == 1.0, -scores, scores))))
    g = probs - labels                 # d loss / d score
    gE = g @ T                         # d loss / d e
    gU = np.outer(g, e)                # d loss / d u_t = g_t e
    return {"scores": scores, "probs": probs, "labels": labels, "loss": loss, "gE": gE, "gU": gU}


def sgns_update(e, u_pos, u_negs, lr):
    r = sgns_grad(e, u_pos, u_negs)
    U_new = np.array([vec(u_pos), *[vec(u) for u in u_negs]], dtype=float) - lr * r["gU"]
    return {**r, "e": vec(e) - lr * r["gE"], "uPos": U_new[0], "uNegs": U_new[1:]}


def unigram_probs(counts, power=0.75):
    w = np.asarray(counts, dtype=float) ** power
    return w / w.sum()


def sample_index(probs, rng):
    """Draw u in [0,1); return the first index whose cumulative mass exceeds u, else the last index."""
    cum = np.cumsum(np.asarray(probs, dtype=float))
    u = rng()
    return min(int(np.searchsorted(cum, u, side="right")), len(probs) - 1)


def sample_negatives(probs, k, rng, exclude):
    out = []
    for _ in range(k):
        i = sample_index(probs, rng)
        redraws = 0
        while i == exclude and redraws < 1000:
            i = sample_index(probs, rng)
            redraws += 1
        out.append(i)
    return out


# ---- corpus ----

# WORD from js/core/text.js: a run of letters, marks or digits; one ' or ’ may join two runs.
APOSTROPHES = "'’"


def is_word_char(ch):
    return unicodedata.category(ch)[0] in "LMN"


def words_of(line):
    s = line.lower()
    out, i, n = [], 0, len(s)
    while i < n:
        if not is_word_char(s[i]):
            i += 1
            continue
        j = i
        while True:
            while j < n and is_word_char(s[j]):
                j += 1
            if j + 1 < n and s[j] in APOSTROPHES and is_word_char(s[j + 1]):
                j += 1
            else:
                break
        out.append(s[i:j])
        i = j
    return out


def tokenize(text):
    sents = []
    for line in text.split("\n"):
        words = words_of(line)
        if words:
            sents.append(words)
    return sents


def build_vocab(sentences):
    words, counts, index = [], [], {}
    for s in sentences:
        for w in s:
            if w not in index:
                index[w] = len(words)
                words.append(w)
                counts.append(0)
            counts[index[w]] += 1
    return {"words": words, "index": index, "counts": counts}


def skipgram_pairs(id_sentences, window):
    pairs = []
    for s in id_sentences:
        n = len(s)
        for t in range(n):
            for off in list(range(-window, 0)) + list(range(1, window + 1)):
                j = t + off
                if 0 <= j < n:
                    pairs.append([s[t], s[j]])
    return pairs


# ---- SGNS trainer, one pair per step ----

class Sgns:
    def __init__(self, text, opts):
        o = {"dim": 2, "window": 2, "k": 3, "lr": 0.2, "seed": 1, "initScale": 0.5, "shuffle": True, **opts}
        self.lr, self.k, self.shuffle = o["lr"], o["k"], o["shuffle"]
        sents = tokenize(text)
        voc = build_vocab(sents)
        self.words, self.counts = voc["words"], voc["counts"]
        ids = [[voc["index"][w] for w in s] for s in sents]
        self.pairs = skipgram_pairs(ids, o["window"])
        V = len(self.words)
        self.probs = unigram_probs(self.counts) if V else np.zeros(0)
        self.rng = mulberry32(o["seed"])
        # embedding table E first, then context table U, each row-major with dim draws per row
        self.E = np.array([[(self.rng() * 2 - 1) * o["initScale"] for _ in range(o["dim"])] for _ in range(V)],
                          dtype=float).reshape(V, o["dim"])
        self.U = np.array([[(self.rng() * 2 - 1) * o["initScale"] for _ in range(o["dim"])] for _ in range(V)],
                          dtype=float).reshape(V, o["dim"])
        self.order = list(range(len(self.pairs)))
        self.cursor = 0
        self.loss_sum = 0.0
        self.history = []
        self.steps = 0
        self.epoch = 0

    def step(self):
        n = len(self.pairs)
        if n == 0:
            return None
        if self.cursor == 0 and self.shuffle:  # Fisher-Yates at the start of each epoch
            for i in range(n - 1, 0, -1):
                j = int(self.rng() * (i + 1))
                self.order[i], self.order[j] = self.order[j], self.order[i]
        center, context = self.pairs[self.order[self.cursor]]
        negs = sample_negatives(self.probs, self.k, self.rng, context)
        targets = [context] + negs
        r = sgns_grad(self.E[center], self.U[targets[0]], [self.U[t] for t in negs])
        # all gradients come from pre-update vectors; np.subtract.at accumulates repeated negatives
        self.E[center] = self.E[center] - self.lr * r["gE"]
        np.subtract.at(self.U, targets, self.lr * r["gU"])
        self.loss_sum += r["loss"]
        self.cursor += 1
        self.steps += 1
        done = self.cursor == n
        if done:
            self.history.append(self.loss_sum / n)
            self.epoch += 1
            self.cursor = 0
            self.loss_sum = 0.0
        return {"center": center, "context": context, "negatives": negs, "scores": r["scores"],
                "probs": r["probs"], "loss": r["loss"], "epochDone": done}

    def run_epoch(self):
        if not self.pairs:
            return NAN
        while True:
            self.step()
            if self.cursor == 0:
                break
        return self.history[-1]


# ---- GloVe ----

def cooccurrence(sentences, window, decay=True):
    voc = build_vocab(sentences)
    V = len(voc["words"])
    X = np.zeros((V, V))
    idx = voc["index"]
    for s in sentences:
        for i in range(len(s)):
            for j in range(i + 1, len(s)):
                d = j - i
                if d > window:
                    break
                w = 1.0 / d if decay else 1.0
                X[idx[s[i]], idx[s[j]]] += w
                X[idx[s[j]], idx[s[i]]] += w
    return {"words": voc["words"], "X": X}


def glove_weight(x, x_max=100.0, alpha=0.75):
    if x <= 0:
        return 0.0
    if x < x_max:
        return (x / x_max) ** alpha
    return 1.0


def glove_term(wi, wj, bi, bj, x, x_max=100.0, alpha=0.75):
    if x <= 0:
        return 0.0
    return glove_weight(x, x_max, alpha) * (dot(wi, wj) + bi + bj - math.log(x)) ** 2


# ---- FastText ----

def char_ngrams(word, n_min, n_max, boundary=False):
    chars = list(f"<{word}>" if boundary else word)  # code points, not bytes
    out = []
    for i in range(len(chars)):
        for n in range(n_min, n_max + 1):
            if n >= 1 and i + n <= len(chars):
                out.append("".join(chars[i:i + n]))
    return out


def ngram_vector(gram, dim):
    rng = mulberry32(fnv1a(gram))
    return [rng() * 2 - 1 for _ in range(dim)]


def fasttext_vector(word, dim, n_min=3, n_max=3, boundary=False):
    grams = char_ngrams(word, n_min, n_max, boundary)
    acc = np.zeros(dim)
    for g in grams:
        acc = acc + np.array(ngram_vector(g, dim))
    return acc.tolist()


def ngram_overlap(a, b, n_min, n_max, boundary=False):
    A = char_ngrams(a, n_min, n_max, boundary)
    B = char_ngrams(b, n_min, n_max, boundary)
    b_set = set(B)
    shared = [g for g in dict.fromkeys(A) if g in b_set]  # order: first occurrence in a
    union = len(set(A) | b_set)
    return {"shared": shared, "union": union, "jaccard": len(shared) / union if union else NAN}


# ---- limits ----

def compose_vectors(vecs, mode="mean"):
    total = np.zeros(len(vecs[0]))
    for v in vecs:
        total = total + vec(v)
    return total if mode == "sum" else total / len(vecs)


def mix_vectors(a, b, p):
    return p * vec(a) + (1 - p) * vec(b)


# ---- case handlers ----

def sgns_state(t):
    return {"words": t.words, "counts": t.counts, "probs": t.probs, "pairs": t.pairs,
            "E": t.E, "U": t.U, "history": t.history, "epoch": t.epoch, "steps": t.steps}


def train(c):
    t = Sgns(c["text"], c.get("opts", {}))
    for _ in range(c["epochs"]):
        t.run_epoch()
    return t


def step_run(c):
    t = Sgns(c["text"], c.get("opts", {}))
    return [t.step() for _ in range(c["steps"])]


def epoch_run(c):
    t = Sgns(c["text"], c.get("opts", {}))
    return [t.run_epoch() for _ in range(c["epochs"])]


HANDLERS = {
    "makeRng": lambda c: (lambda r: [r() for _ in range(c["n"])])(mulberry32(c["seed"])),
    "dot": lambda c: dot(c["a"], c["b"]),
    "norm": lambda c: norm(c["a"]),
    "euclidean": lambda c: euclidean(c["a"], c["b"]),
    "cosine": lambda c: cosine(c["a"], c["b"]),
    "angleDeg": lambda c: angle_deg(c["a"], c["b"]),
    "normalize": lambda c: normalize(c["v"]),
    "addVec": lambda c: (vec(c["a"]) + vec(c["b"])).tolist(),
    "subVec": lambda c: (vec(c["a"]) - vec(c["b"])).tolist(),
    "scaleVec": lambda c: (vec(c["v"]) * c["s"]).tolist(),
    "sumVec": lambda c: np.sum(np.asarray(c["vs"], dtype=float), axis=0).tolist(),
    "meanVec": lambda c: (np.sum(np.asarray(c["vs"], dtype=float), axis=0) / len(c["vs"])).tolist(),
    "centerRows": lambda c: center_rows(c["M"]),
    "unitRows": lambda c: unit_rows(c["M"]),
    "similarity": lambda c: similarity(c["a"], c["b"], c.get("metric", "cosine")),
    "similarityMatrix": lambda c: [[similarity(a, b, c.get("metric", "cosine")) for b in c["M"]] for a in c["M"]],
    "rankBy": lambda c: rank_by(c["query"], c["words"], c["vecs"], c.get("metric", "cosine"),
                                c.get("exclude", []), c.get("k")),
    "oneHot": lambda c: one_hot(c["i"], c["n"]),
    "oneHotMatrix": lambda c: [one_hot(i, c["n"]) for i in range(c["n"])],
    "analogyVector": lambda c: analogy_vector(c["a"], c["b"], c["c"]).tolist(),
    "dotOps": lambda c: 2 * c["n"] - 1,
    "euclidOps": lambda c: 3 * c["n"] - 1,
    "tableEntries": lambda c: c["M"] * c["N"],
    "windowSize": lambda c: 2 * c["C"] + 1,
    "sgnsCost": lambda c: sgns_cost(c["V"], c["d"], c["k"]),
    "sigmoid": lambda c: float(sigmoid(c["x"])),
    "softplus": lambda c: float(np.logaddexp(0.0, c["x"])),
    "initialLoss": lambda c: (c["k"] + 1) * math.log(2),
    "sgnsGrad": lambda c: sgns_grad(c["e"], c["uPos"], c["uNegs"]),
    "sgnsUpdate": lambda c: sgns_update(c["e"], c["uPos"], c["uNegs"], c["lr"]),
    "unigramProbs": lambda c: unigram_probs(c["counts"], c.get("power", 0.75)).tolist(),
    "sampleIndex": lambda c: (lambda r: [sample_index(c["probs"], r) for _ in range(c["n"])])(mulberry32(c["seed"])),
    "sampleNegatives": lambda c: sample_negatives(c["probs"], c["k"], mulberry32(c["seed"]), c["exclude"]),
    "tokenize": lambda c: tokenize(c["text"]),
    "buildVocab": lambda c: (lambda v: {"words": v["words"], "index": v["index"], "counts": v["counts"]})(
        build_vocab(c["sentences"])),
    "skipgramPairs": lambda c: skipgram_pairs(c["idSentences"], c["window"]),
    "createSgns": lambda c: sgns_state(train(c)),
    "sgnsStep": step_run,
    "sgnsEpoch": epoch_run,
    "sgnsTrain": lambda c: train(c).history,
    "cooccurrence": lambda c: cooccurrence(c["sentences"], c["window"], c.get("decay", True)),
    "gloveWeight": lambda c: glove_weight(c["x"], c.get("xMax", 100), c.get("alpha", 0.75)),
    "gloveTerm": lambda c: glove_term(c["wi"], c["wj"], c["bi"], c["bj"], c["x"],
                                      c.get("xMax", 100), c.get("alpha", 0.75)),
    "charNgrams": lambda c: char_ngrams(c["word"], c["nMin"], c["nMax"], c.get("boundary", False)),
    "hashString": lambda c: fnv1a(c["s"]),
    "ngramVector": lambda c: ngram_vector(c["gram"], c["dim"]),
    "fastTextVector": lambda c: fasttext_vector(c["word"], c["dim"], c.get("nMin", 3), c.get("nMax", 3),
                                                c.get("boundary", False)),
    "ngramOverlap": lambda c: ngram_overlap(c["a"], c["b"], c["nMin"], c["nMax"], c.get("boundary", False)),
    "composeVectors": lambda c: compose_vectors(c["vecs"], c.get("mode", "mean")).tolist(),
    "mixVectors": lambda c: mix_vectors(c["a"], c["b"], c["p"]).tolist(),
}


def main():
    missing = set(CASES) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c)) for c in cases} for fn, cases in CASES.items()}
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
