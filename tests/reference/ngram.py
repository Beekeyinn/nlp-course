"""NumPy ref for js/core/ngram.js, from the formulas (not a port).
MLE: P(w|p)=C(p,w)/C(p). Add-k: (C+k)/(C(p)+kV). V counts </s> when it is in the model.
Prints {export: {case id: result}}; NaN/inf become strings.
"""
import json
import math
import re
from collections import Counter
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "ngram.json").read_text())
BOS, EOS = "<s>", "</s>"
TOKEN = re.compile(r"[^\W_]+(?:'[^\W_]+)*")  # ASCII-apostrophe words, as in the tokenizer spec


def words(text):
    return TOKEN.findall(str(text).lower())


def sentence_tokens(text, boundary=True):
    w = words(text)
    return [BOS] + w + [EOS] if boundary else w


def div(a, b):
    if b == 0:
        return float("nan") if a == 0 else float("inf")
    return a / b


def ngram_windows(tokens, n):
    return [tokens[i:i + n] for i in range(max(0, len(tokens) - n + 1))]


def count_ngrams(sentences, n):
    out = Counter()
    for s in sentences:
        for g in ngram_windows(s, n):
            out[" ".join(g)] += 1
    return dict(out)


def build(sentences):
    unigram = Counter()
    bigram = Counter()
    for s in sentences:
        for t in s:
            if t != BOS:
                unigram[t] += 1
        for a, b in zip(s, s[1:]):
            bigram[(a, b)] += 1
    context = {}
    for (a, _), c in bigram.items():
        context[a] = context.get(a, 0) + c
    vocab = [t for t in unigram if t != EOS] + ([EOS] if EOS in unigram else [])
    return {
        "vocab": vocab,
        "V": len(vocab),
        "N": sum(unigram.values()),
        "unigram": dict(unigram),
        "bigram": {f"{a} {b}": c for (a, b), c in bigram.items()},
        "context": context,
        "_raw_bigram": bigram,
    }


def unigram_prob(m, w, k=0):
    return div(m["unigram"].get(w, 0) + k, m["N"] + k * m["V"])


def bigram_prob(m, prev, nxt, k=0):
    c = m["_raw_bigram"].get((prev, nxt), 0)
    return div(c + k, m["context"].get(prev, 0) + k * m["V"])


def bigram_row(m, prev, k=0):
    return [bigram_prob(m, prev, w, k) for w in m["vocab"]]


def unseen_mass(m, prev, k):
    row = bigram_row(m, prev, k)
    return sum(p for p, w in zip(row, m["vocab"]) if m["_raw_bigram"].get((prev, w), 0) == 0)


def add_k(counts, k=1):
    total = sum(counts)
    return [div(c + k, total + k * len(counts)) for c in counts]


def sentence_prob(m, tokens, k=0):
    factors = [{"prev": a, "next": b, "p": bigram_prob(m, a, b, k)} for a, b in zip(tokens, tokens[1:])]
    ps = [f["p"] for f in factors]
    if any(p == 0 for p in ps):
        return factors, 0.0, -math.inf
    if any(math.isnan(p) for p in ps):
        return factors, float("nan"), float("nan")
    prob = float(np.prod(ps)) if ps else 1.0
    return factors, prob, sum(math.log(p) for p in ps)


def unknown_tokens(m, tokens):
    known = set(m["vocab"])
    return list(dict.fromkeys(t for t in tokens if t != BOS and t not in known))


def perplexity(probs):
    n = len(probs)
    if n == 0:
        return float("nan")
    if any(p == 0 for p in probs):
        return float("inf")
    return math.exp(-sum(math.log(p) for p in probs) / n)


def cross_entropy(probs, base=2):
    n = len(probs)
    if n == 0:
        return float("nan")
    if any(p == 0 for p in probs):
        return float("inf")
    return -sum(math.log(p) / math.log(base) for p in probs) / n


def exp_safe(x):
    if math.isnan(x):
        return float("nan")
    return float("inf") if math.isinf(x) and x > 0 else math.exp(x)


def sentence_perplexity(m, tokens, k=0):
    factors, prob, log_prob = sentence_prob(m, tokens, k)
    n = len(factors)
    nats = float("nan") if math.isnan(log_prob) else div(-log_prob, n)
    return {
        "N": n,
        "factors": factors,
        "prob": prob,
        "logProb": log_prob,
        "crossEntropyNats": nats,
        "crossEntropyBits": nats / math.log(2),
        "perplexity": exp_safe(nats),
    }


def entropy(probs, base=2):
    return -sum((p * math.log(p)) / math.log(base) for p in probs if p > 0)


def loaded_die(sides, p_first):
    rest = div(1 - p_first, sides - 1) if sides > 1 else None
    return [p_first] + ([rest] * (sides - 1) if sides > 1 else [])


def model_from(c):
    return build([sentence_tokens(s, c["boundary"]) for s in c["sents"]])


def tokens_of(c, m_boundary=None):
    return c["tokens"] if "tokens" in c else sentence_tokens(c["test"], c.get("boundary", True))


HANDLERS = {
    "sentenceTokens": lambda c: sentence_tokens(c["text"], c.get("boundary", True)),
    "ngrams": lambda c: ngram_windows(c["tokens"], c["n"]),
    "countNgrams": lambda c: count_ngrams([sentence_tokens(s, c["boundary"]) for s in c["sents"]], c["n"]),
    "buildModel": lambda c: {k: v for k, v in build([sentence_tokens(s, c["boundary"]) for s in c["sents"]]).items() if k != "_raw_bigram"},
    "unigramProb": lambda c: unigram_prob(model_from(c), c["w"], c.get("k", 0)),
    "bigramProb": lambda c: bigram_prob(model_from(c), c["prev"], c["next"], c.get("k", 0)),
    "bigramRow": lambda c: bigram_row(model_from(c), c["prev"], c.get("k", 0)),
    "bigramMatrix": lambda c: [bigram_row(model_from(c), p, c.get("k", 0)) for p in c["prevs"]],
    "unseenMass": lambda c: unseen_mass(model_from(c), c["prev"], c["k"]),
    "addK": lambda c: add_k(c["counts"], c.get("k", 1)),
    "sentenceProb": lambda c: _sentence_prob_case(c),
    "unknownTokens": lambda c: unknown_tokens(model_from(c), c["tokens"]),
    "perplexity": lambda c: perplexity(c["probs"]),
    "crossEntropy": lambda c: cross_entropy(c["probs"], c.get("base", 2)),
    "sentencePerplexity": lambda c: sentence_perplexity(model_from(c), tokens_of(c), c.get("k", 0)),
    "perplexityCurve": lambda c: [sentence_perplexity(model_from(c), tokens_of(c), k)["perplexity"] for k in c["ks"]],
    "entropy": lambda c: entropy(c["probs"], c.get("base", 2)),
    "effectiveBranching": lambda c: 2 ** entropy(c["probs"], 2),
    "loadedDie": lambda c: loaded_die(c["sides"], c["pFirst"]),
    "possibleNgrams": lambda c: c["V"] ** c["n"],
}


def _sentence_prob_case(c):
    factors, prob, log_prob = sentence_prob(model_from(c), tokens_of(c), c.get("k", 0))
    return {"factors": factors, "prob": prob, "logProb": log_prob}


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
            return "NaN"
        if math.isinf(f):
            return "Infinity" if f > 0 else "-Infinity"
        return f
    return x


def main():
    missing = set(CASES) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c)) for c in cases} for fn, cases in CASES.items()}
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
