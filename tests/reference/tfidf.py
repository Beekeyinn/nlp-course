"""NumPy ref for js/core/tfidf.js, from formulas (not a port).
lecturer: tf=count/doc words, idf=log_b(N/df). sklearn: tf=count, idf=ln((1+N)/(1+df))+1, L2 rows.
Prints {export: {case id: result}}; NaN/inf become strings.
"""
import json
import math
import unicodedata
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "tfidf.json").read_text())
PUNCT = ".,!?;:"
# variant -> (tf mode, smooth idf, L2 rows, minimum word length)
VARIANTS = {"lecturer": ("ratio", False, False, 1), "sklearn": ("count", True, True, 2)}


# ---- tokenizer: a word is a run of letters/marks/digits, with ASCII or curly apostrophes allowed between runs ----

def is_word_char(ch):
    return unicodedata.category(ch)[0] in "LMN"


def tokenize(text, min_len=1, punct=False):
    s = str(text).lower()
    out = []
    i = 0
    while i < len(s):
        ch = s[i]
        if is_word_char(ch):
            j = i
            while j < len(s):
                if is_word_char(s[j]):
                    j += 1
                elif s[j] in "'\u2019" and j + 1 < len(s) and is_word_char(s[j + 1]):
                    j += 1
                else:
                    break
            word = s[i:j]
            if len(word) >= min_len:
                out.append(word)
            i = j
        else:
            if punct and ch in PUNCT:
                out.append(ch)
            i += 1
    return out


# ---- primitives ----

def div(a, b):
    """IEEE-style division: 0/0 is NaN, x/0 is inf (x > 0)."""
    if b == 0:
        return float("nan") if a == 0 else float("inf")
    return a / b


def vocabulary(token_lists, sort=False):
    vocab = list(dict.fromkeys(t for toks in token_lists for t in toks))
    return sorted(vocab) if sort else vocab


def count_matrix(token_lists, vocab):
    col = {w: j for j, w in enumerate(vocab)}
    C = np.zeros((len(token_lists), len(vocab)))
    for d, toks in enumerate(token_lists):
        for t in toks:
            if t in col:
                C[d, col[t]] += 1.0
    return C


def term_frequency(C, mode="ratio"):
    if mode == "count":
        return C.copy()
    totals = C.sum(axis=1, keepdims=True)
    return np.divide(C, totals, out=np.zeros_like(C), where=totals > 0)


def document_frequency(C):
    return (C > 0).sum(axis=0).astype(float)


def idf_vector(df, N, smooth=False, base=10.0):
    df = np.asarray(df, dtype=float)
    if smooth:
        return np.log((1.0 + N) / (1.0 + df)) + 1.0
    return np.log(N / df) / math.log(base)  # change of base: ln x / ln b


def l2_rows(R):
    R = np.asarray(R, dtype=float)
    norms = np.sqrt((R * R).sum(axis=1, keepdims=True))
    return np.divide(R, norms, out=R.copy(), where=norms > 0)


def build(docs, variant="lecturer", base=10.0, sort=False, punct=False):
    tf_mode, smooth, norm, min_len = VARIANTS[variant]
    tokens = [tokenize(d, min_len, punct) for d in docs]
    vocab = vocabulary(tokens, sort or variant == "sklearn")
    C = count_matrix(tokens, vocab)
    TF = term_frequency(C, tf_mode)
    df = document_frequency(C)
    N = len(docs)
    idf = idf_vector(df, N, smooth, base)
    W = TF * idf
    if norm:
        W = l2_rows(W)
    return {
        "variant": variant,
        "base": base,
        "N": N,
        "V": len(vocab),
        "tokens": tokens,
        "vocab": vocab,
        "lengths": [len(t) for t in tokens],
        "counts": C.tolist(),
        "tf": TF.tolist(),
        "df": df.tolist(),
        "idf": idf.tolist(),
        "tfidf": W.tolist(),
    }


def cosine(a, b):
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    dot = sum(x * y for x, y in zip(a, b))
    return div(dot, na * nb)


def cosine_matrix(rows):
    if not rows:
        return []
    return [[cosine(a, b) for b in rows] for a in rows]


def vectorize_query(model, text, punct=False):
    tf_mode, smooth, norm, min_len = VARIANTS[model["variant"]]
    tokens = tokenize(text, min_len, punct)
    vocab = model["vocab"]
    total = len(tokens)
    counts = [float(tokens.count(w)) for w in vocab]
    tf = [div(c, total) if tf_mode == "ratio" else c for c in counts]
    tf = [0.0 if (tf_mode == "ratio" and total == 0) else x for x in tf]
    raw = [x * w for x, w in zip(tf, model["idf"])]
    vec = raw
    if norm:
        n = math.sqrt(sum(x * x for x in raw))
        vec = [x / n for x in raw] if n > 0 else raw
    unknown = list(dict.fromkeys(t for t in tokens if t not in set(vocab)))
    return {"tokens": tokens, "unknown": unknown, "tf": tf, "vector": vec}


def rank_documents(model, text, punct=False):
    q = vectorize_query(model, text, punct)
    scores = [cosine(q["vector"], row) for row in model["tfidf"]]
    # NaN scores go last; otherwise best first; equal scores keep document order.
    order = sorted(range(len(scores)), key=lambda i: (math.isnan(scores[i]), -(0.0 if math.isnan(scores[i]) else scores[i]), i))
    return {"tokens": q["tokens"], "unknown": q["unknown"], "vector": q["vector"], "scores": scores, "order": order}


def cooccurrence(sentences, vocab, window=1):
    col = {w: j for j, w in enumerate(vocab)}
    M = np.zeros((len(vocab), len(vocab)))
    # Each unordered pair of positions within `window` of each other in one sentence counts in both cells.
    for s in sentences:
        for i in range(len(s)):
            for j in range(len(s)):
                if i == j or abs(i - j) > window:
                    continue
                if s[i] in col and s[j] in col:
                    M[col[s[i]], col[s[j]]] += 1.0
    return M.tolist()


# ---- case handlers ----

def handle_tfidf(c):
    o = c.get("opts", {})
    return build(c["docs"], variant=o.get("variant", "lecturer"), base=o.get("base", 10),
                 sort=o.get("sort", False), punct=o.get("punct", False))


def model_from(c):
    o = c.get("model", {})
    return build(c["docs"], variant=o.get("variant", "lecturer"))


HANDLERS = {
    "logBase": lambda c: math.log(c["x"]) / math.log(c.get("base", 10)),
    "tokenize": lambda c: tokenize(c["text"], c.get("minLen", 1), c.get("punct", False)),
    "vocabulary": lambda c: vocabulary(c["tokenLists"], c.get("sort", False)),
    "countMatrix": lambda c: count_matrix(c["tokenLists"], c["vocab"]).tolist(),
    "termFrequency": lambda c: term_frequency(np.asarray(c["counts"], dtype=float), c.get("mode", "ratio")).tolist(),
    "documentFrequency": lambda c: document_frequency(np.asarray(c["counts"], dtype=float).reshape(len(c["counts"]), -1)).tolist() if c["counts"] else [],
    "idf": lambda c: idf_vector(c["df"], c["N"], c.get("smooth", False), c.get("base", 10)).tolist() if c["df"] else [],
    "l2Normalize": lambda c: l2_rows(np.asarray(c["rows"], dtype=float)).tolist(),
    "tfidf": handle_tfidf,
    "cosine": lambda c: cosine(c["a"], c["b"]),
    "cosineMatrix": lambda c: cosine_matrix(c["rows"] if "rows" in c else build(c["docs"], **_opts(c))["tfidf"]),
    "vectorizeQuery": lambda c: vectorize_query(model_from(c), c["query"], c.get("punct", False)),
    "rankDocuments": lambda c: rank_documents(model_from(c), c["query"], c.get("punct", False)),
    "cooccurrence": lambda c: cooccurrence(c["sentences"], c["vocab"], c.get("window", 1)),
}


def _opts(c):
    o = c.get("opts", {})
    return {"variant": o.get("variant", "lecturer"), "base": o.get("base", 10),
            "sort": o.get("sort", False), "punct": o.get("punct", False)}


# ---- JSON plumbing ----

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
