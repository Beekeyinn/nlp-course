"""NumPy ref for js/core/rag.js. From the maths, not a port. Prints {export: {id: result}, constants}."""
import json
import math
import re
import unicodedata
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "rag.json").read_text())
FIX = CASES["fixtures"]
M32 = 0xFFFFFFFF

STOP_TEXT = ("a an the of to in on at by for with and or is are was were be been do does did i my me you your we it its "
             "this that these those how what when which who can may will have has had as from after about than then so if")
STOPWORDS = set(STOP_TEXT.split(" "))
PARAMETRIC_MEMORY = [
    "Most universities allow a grade review within 14 days of the result.",
    "Parking permits are usually renewed every year.",
    "Exam results are normally released two weeks after the exam.",
]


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
        if math.isnan(f) or math.isinf(f):
            raise ValueError("reference produced NaN or infinity")
        return f
    return x


# ---- tokenisers ----

def _is_word(ch):
    return unicodedata.category(ch)[0] in "LMN"


def tokenize(text, min_len=1):
    """Lowercase letter/mark/digit runs. An inner apostrophe (ASCII or curly) joins two runs. Tokens shorter than min_len go."""
    s = str(text).lower()
    out, i, n = [], 0, len(s)
    while i < n:
        if _is_word(s[i]):
            j = i
            while j < n and _is_word(s[j]):
                j += 1
            while j + 1 < n and s[j] in "'’" and _is_word(s[j + 1]):
                j += 1
                while j < n and _is_word(s[j]):
                    j += 1
            tok = s[i:j]
            if len(tok) >= min_len:
                out.append(tok)
            i = j
        else:
            i += 1
    return out


def content_tokens(text):
    return [w for w in tokenize(text) if w not in STOPWORDS]


# ---- documents and chunks ----

def parse_docs(text):
    blocks = [b.strip() for b in re.split(r"\n\s*\n", str(text))]
    return [{"id": f"D{i + 1}", "text": b} for i, b in enumerate([b for b in blocks if b])]


def _size(size):
    return max(1, int(math.floor(size)))


def _overlap(size, overlap):
    return min(max(0, int(math.floor(overlap))), _size(size) - 1)


def _valid(size):
    """Finite and at least 1, as validSize in js/core/rag.js. Anything else yields no chunks."""
    return math.isfinite(size) and size >= 1


def chunk_count(length, size, overlap):
    """Simulate the window walk: keep adding windows while the last one has not reached the end."""
    if not _valid(size):
        return 0
    s = _size(size)
    stride = s - _overlap(s, overlap)
    n, start = 1, 0
    while start + s < length:
        start += stride
        n += 1
    return n


def chunk_words(words, size, overlap):
    if not _valid(size):
        return []
    s = _size(size)
    stride = s - _overlap(s, overlap)
    out, start = [], 0
    while True:
        out.append(list(words[start:start + s]))
        if start + s >= len(words):
            break
        start += stride
    return out


def chunk_docs(docs, size, overlap):
    if not _valid(size):
        return []
    s = _size(size)
    o = _overlap(s, overlap)
    stride = s - o
    out = []
    for d in docs:
        words = str(d["text"]).strip().split()
        if not words:
            continue
        for i, w in enumerate(chunk_words(words, s, o)):
            start = i * stride
            out.append({"id": f"C{len(out) + 1}", "doc": d["id"], "start": start, "end": start + len(w),
                        "overlap": 0 if i == 0 else o, "words": w, "text": " ".join(w)})
    return out


# ---- tf-idf and cosine retrieval (lecturer and sklearn variants) ----

def cosine(a, b):
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    d = math.sqrt(float(a @ a)) * math.sqrt(float(b @ b))
    return float(a @ b) / d if d else float("nan")


def tfidf_model(texts, variant):
    if variant == "sklearn":
        min_len, raw_tf, smooth = 2, True, True
    else:
        min_len, raw_tf, smooth = 1, False, False
    tokens = [tokenize(t, min_len) for t in texts]
    flat = [w for toks in tokens for w in toks]
    vocab = sorted(set(flat)) if variant == "sklearn" else list(dict.fromkeys(flat))
    counts = [[toks.count(w) for w in vocab] for toks in tokens]
    tf = [[c if raw_tf else (c / sum(row) if sum(row) else 0.0) for c in row] for row in counts]
    N = len(texts)
    df = [sum(1 for row in counts if row[j] > 0) for j in range(len(vocab))]
    idf = [math.log((1 + N) / (1 + d)) + 1 if smooth else math.log10(N / d) for d in df]
    vecs = [[tf_row[j] * idf[j] for j in range(len(vocab))] for tf_row in tf]
    return {"variant": variant, "min_len": min_len, "raw_tf": raw_tf, "vocab": vocab, "idf": idf, "vecs": vecs}


def retrieve(chunks, query, k=3, variant="lecturer"):
    model = tfidf_model([c["text"] for c in chunks], variant)
    q_tokens = tokenize(query, model["min_len"])
    vocab = model["vocab"]
    q_counts = [q_tokens.count(w) for w in vocab]
    total = len(q_tokens)
    q_tf = [c if model["raw_tf"] else (c / total if total else 0.0) for c in q_counts]
    q_vec = [q_tf[j] * model["idf"][j] for j in range(len(vocab))]
    unknown = list(dict.fromkeys(w for w in q_tokens if w not in vocab))
    raw = [cosine(q_vec, v) for v in model["vecs"]]
    scores = [0.0 if math.isnan(s) else s for s in raw]
    order = sorted(range(len(scores)), key=lambda i: (-scores[i], i))
    top = [{"rank": r + 1, "index": i, "id": chunks[i]["id"], "score": scores[i]} for r, i in enumerate(order[:k])]
    return {"tokens": q_tokens, "unknown": unknown, "scores": scores, "order": order, "top": top,
            "anyHit": any(s > 0 for s in scores)}


def rerank(chunks, retrieved_top, query):
    q = list(dict.fromkeys(content_tokens(query)))
    items = []
    for t in retrieved_top:
        words = set(tokenize(chunks[t["index"]]["text"]))
        coverage = (sum(1 for w in q if w in words) / len(q)) if q else 0.0
        items.append({**t, "coverage": coverage, "rerankScore": 0.5 * t["score"] + 0.5 * coverage})
    items.sort(key=lambda r: (-r["rerankScore"], r["rank"]))
    return [{**r, "newRank": i + 1} for i, r in enumerate(items)]


# ---- generation, grounding ----

def split_sentences(text):
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", str(text)) if s.strip()]


def grounded_answer(chunks, ranked, query, max_sentences=2):
    q = list(dict.fromkeys(content_tokens(query)))
    cands, seen = [], set()
    for ri, r in enumerate(ranked):
        chunk = chunks[r["index"]]
        for si, s in enumerate(split_sentences(chunk["text"])):
            toks = set(tokenize(s))
            overlap = sum(1 for w in q if w in toks)
            if overlap > 0 and s not in seen:
                seen.add(s)
                cands.append({"text": s, "cite": chunk["id"], "overlap": overlap,
                              "complete": bool(re.search(r"[.!?]$", s)), "ri": ri, "si": si})
    cands.sort(key=lambda c: (-c["overlap"], -int(c["complete"]), c["ri"], c["si"]))
    sentences = cands[:max_sentences]
    if not sentences:
        return {"abstain": True, "sentences": [], "text": "The retrieved context does not contain the answer.", "cites": []}
    return {"abstain": False, "sentences": sentences,
            "text": " ".join(f"{s['text']} [{s['cite']}]" for s in sentences),
            "cites": list(dict.fromkeys(s["cite"] for s in sentences))}


def closed_book_answer(query):
    q = set(content_tokens(query))
    scored = [{"text": t, "overlap": sum(1 for w in content_tokens(t) if w in q)} for t in PARAMETRIC_MEMORY]
    best = scored[0]
    for s in scored[1:]:
        if s["overlap"] > best["overlap"]:
            best = s
    if best["overlap"] > 0:
        return best
    return {"text": "I am not sure, but I think it depends on the university.", "overlap": 0}


def groundedness(answer, chunks, threshold=0.6):
    """A sentence with no content words is not scored: noContent, support NaN, supported None, left out of the fraction."""
    chunk_sets = [set(content_tokens(c["text"])) for c in chunks]
    sentences = []
    for s in split_sentences(re.sub(r"\[[^\]]*\]", "", str(answer))):
        toks = list(dict.fromkeys(content_tokens(s)))
        if not toks:
            sentences.append({"sentence": s, "tokens": toks, "support": float("nan"), "chunk": None,
                              "supported": None, "missing": [], "noContent": True})
            continue
        scores = [sum(1 for w in toks if w in cs) / len(toks) for cs in chunk_sets]
        support = max(scores) if scores else 0.0
        bi = scores.index(support) if scores else -1
        sentences.append({
            "sentence": s, "tokens": toks, "support": support,
            "chunk": chunks[bi]["id"] if bi >= 0 else None,
            "supported": support >= threshold,
            "missing": [w for w in toks if w not in chunk_sets[bi]] if bi >= 0 else toks,
            "noContent": False,
        })
    scored = [s for s in sentences if not s["noContent"]]
    supported = sum(1 for s in scored if s["supported"])
    return {"sentences": sentences, "supportedCount": supported, "scoredCount": len(scored),
            "fraction": supported / len(scored) if scored else float("nan"), "threshold": threshold}


def nan_str(x):
    """NaN becomes the string "NaN" (JSON has no NaN). Used only where the JS cover maps NaN the same way."""
    if isinstance(x, float) and math.isnan(x):
        return "NaN"
    if isinstance(x, dict):
        return {k: nan_str(v) for k, v in x.items()}
    if isinstance(x, list):
        return [nan_str(v) for v in x]
    return x


def build_rag_prompt(query, chunks, ranked):
    ctx = [f"[{chunks[r['index']]['id']}] {chunks[r['index']]['text']}" for r in ranked]
    return "\n".join(["Answer only from the context. If it is not there, say the context is insufficient.", "",
                      "Context:", *ctx, "", f"Question: {query}"])


# ---- retrieval metrics (lecturer forms) ----

def relevant_in(rels, K):
    return sum(1 for r in rels[:K] if r > 0)


def recall_at_k(rels, K, total):
    return relevant_in(rels, K) / total if total > 0 else float("nan")


def precision_at_k(rels, K):
    return relevant_in(rels, K) / K


def hit_rate_at_k(rels, K):
    return 1 if relevant_in(rels, K) > 0 else 0


def reciprocal_rank(rels):
    for i, r in enumerate(rels):
        if r > 0:
            return 1 / (i + 1)
    return 0


def mrr(ranks):
    return sum((1 / r) if (r is not None and r > 0) else 0.0 for r in ranks) / len(ranks)


def dcg_terms(rels, K):
    out = []
    for i, rel in enumerate(rels[:K]):
        rank = i + 1
        gain = 2 ** rel - 1
        discount = math.log2(rank + 1)
        out.append({"rank": rank, "rel": rel, "gain": gain, "discount": discount, "term": gain / discount})
    return out


def dcg_at(rels, K):
    return sum(t["term"] for t in dcg_terms(rels, K))


def ideal_rels(rels):
    return sorted(rels, reverse=True)


def idcg_at(rels, K, all_rels=None):
    """Ideal DCG from every grade in all_rels (default: the retrieved grades), sorted descending, first K."""
    return dcg_at(ideal_rels(rels if all_rels is None else all_rels), K)


def ndcg_at(rels, K, all_rels=None):
    ideal = idcg_at(rels, K, all_rels)
    return dcg_at(rels, K) / ideal if ideal > 0 else float("nan")


# ---- dense retrieval and ranks ----

def dense_retrieval(q, C, k=2):
    q = np.asarray(q, dtype=float)
    C = np.asarray(C, dtype=float)
    dots = C @ q
    norms = np.sqrt((C * C).sum(axis=1))
    cos = [cosine(q, c) for c in C]
    key = [0.0 if math.isnan(x) else x for x in cos]
    order = sorted(range(len(key)), key=lambda i: (-key[i], i))
    return {"dots": dots, "norms": norms, "qNorm": float(math.sqrt(q @ q)), "cosines": cos, "order": order, "top": order[:k]}


def rank_of(scores):
    order = sorted(range(len(scores)), key=lambda i: (-scores[i], i))
    ranks = [0] * len(scores)
    for r, i in enumerate(order):
        ranks[i] = r + 1
    return ranks


# ---- seeded points, k-means, IVF ----

M = M32


def mulberry32(seed):
    state = seed & M

    def rng():
        nonlocal state
        state = (state + 0x6D2B79F5) & M
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & M
        t = (t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & M)) & M)) & M
        return ((t ^ (t >> 14)) & M) / 4294967296.0

    return rng


def gauss(rng):
    u1 = rng()
    u2 = rng()
    return math.sqrt(-2.0 * math.log(1.0 - u1)) * math.cos(2.0 * math.pi * u2)


def make_points(n=60, clusters=6, seed=7, spread=0.6):
    rng = mulberry32(seed)
    pts = []
    for i in range(n):
        a = 2 * math.pi * (i % clusters) / clusters
        x = 3 * math.cos(a) + spread * gauss(rng)
        y = 3 * math.sin(a) + spread * gauss(rng)
        pts.append([x, y])
    return pts


def _d(p, q):
    return float(np.hypot(p[0] - q[0], p[1] - q[1]))


def kmeans(points, c, iters=10):
    centroids = [list(points[0])]
    while len(centroids) < c:
        best_i, best_d = 0, -1.0
        for i, p in enumerate(points):
            d = min(_d(p, q) for q in centroids)
            if d > best_d:
                best_i, best_d = i, d
        centroids.append(list(points[best_i]))
    for _ in range(iters):
        assign = [min(range(len(centroids)), key=lambda j: (_d(p, centroids[j]), j)) for p in points]
        for j in range(len(centroids)):
            members = [points[i] for i in range(len(points)) if assign[i] == j]
            if members:
                centroids[j] = [sum(m[0] for m in members) / len(members), sum(m[1] for m in members) / len(members)]
    assign = [min(range(len(centroids)), key=lambda j: (_d(p, centroids[j]), j)) for p in points]
    return {"centroids": centroids, "assign": assign}


def exact_search(points, q, k):
    order = sorted(range(len(points)), key=lambda i: (_d(points[i], q), i))
    return [{"i": i, "d": _d(points[i], q)} for i in order[:k]]


def ivf_search(points, index, q, k, nprobe):
    cells = sorted(range(len(index["centroids"])), key=lambda j: (_d(index["centroids"][j], q), j))
    probed = cells[:nprobe]
    candidates = [i for i in range(len(points)) if index["assign"][i] in probed]
    top = sorted(candidates, key=lambda i: (_d(points[i], q), i))[:k]
    return {"probed": probed, "candidates": candidates, "scanned": len(candidates),
            "top": [{"i": i, "d": _d(points[i], q)} for i in top]}


def recall_of(approx, exact):
    return sum(1 for a in approx if any(e["i"] == a["i"] for e in exact)) / len(exact)


def probe_curve(points, index, q, k):
    exact = exact_search(points, q, k)
    out = []
    for j in range(len(index["centroids"])):
        r = ivf_search(points, index, q, k, j + 1)
        out.append({"nprobe": j + 1, "recall": recall_of(r["top"], exact), "scanned": r["scanned"]})
    return out


# ---- approval gate and index memory ----

def deadline_check(release, today, window, threshold):
    deadline = release + window
    remaining = deadline - today
    is_open = remaining >= 0
    urgent = is_open and remaining <= threshold
    action = "draft" if urgent else ("report" if is_open else "closed")
    return {"deadline": deadline, "remaining": remaining, "open": is_open, "urgent": urgent, "draft": urgent,
            "action": action, "needsApproval": action == "draft"}


def index_memory(n, dim, pqBytes):
    flat = n * dim * 4
    pq = n * pqBytes
    return {"flat": flat, "pq": pq, "ratio": flat / pq}


# ---- handlers ----

def _chunks(c):
    return c.get("chunks", FIX["chunks"])


def _points(make):
    return make_points(make.get("n", 60), make.get("clusters", 6), make.get("seed", 7), make.get("spread", 0.6))


HANDLERS = {
    "contentTokens": lambda c: content_tokens(c["text"]),
    "parseDocs": lambda c: parse_docs(c["text"]),
    "chunkCount": lambda c: chunk_count(c["len"], c["size"], c["overlap"]),
    "chunkWords": lambda c: chunk_words(c["words"], c["size"], c["overlap"]),
    "chunkDocs": lambda c: chunk_docs(FIX["docs"], c["size"], c["overlap"]),
    "retrieve": lambda c: retrieve(FIX["chunks"], c["query"], c.get("k", 3), c.get("variant", "lecturer")),
    "rerank": lambda c: rerank(FIX["chunks"], c["top"], c["query"]),
    "splitSentences": lambda c: split_sentences(c["text"]),
    "groundedAnswer": lambda c: grounded_answer(FIX["chunks"], c["ranked"], c["query"], c.get("maxSentences", 2)),
    "closedBookAnswer": lambda c: closed_book_answer(c["query"]),
    "groundedness": lambda c: nan_str(groundedness(c["answer"], _chunks(c), c.get("threshold", 0.6))),
    "buildRagPrompt": lambda c: build_rag_prompt(c["query"], FIX["chunks"], c["ranked"]),
    "relevantIn": lambda c: relevant_in(c["rels"], c["K"]),
    "recallAtK": lambda c: recall_at_k(c["rels"], c["K"], c["total"]),
    "precisionAtK": lambda c: precision_at_k(c["rels"], c["K"]),
    "hitRateAtK": lambda c: hit_rate_at_k(c["rels"], c["K"]),
    "reciprocalRank": lambda c: reciprocal_rank(c["rels"]),
    "mrr": lambda c: mrr(c["ranks"]),
    "dcgTerms": lambda c: dcg_terms(c["rels"], c["K"]),
    "dcgAt": lambda c: dcg_at(c["rels"], c["K"]),
    "idealRels": lambda c: ideal_rels(c["rels"]),
    "idcgAt": lambda c: idcg_at(c["rels"], c["K"], c.get("allRels")),
    "ndcgAt": lambda c: ndcg_at(c["rels"], c["K"], c.get("allRels")),
    "denseRetrieval": lambda c: dense_retrieval(c["q"], c["C"], c.get("k", 2)),
    "rankOf": lambda c: rank_of(c["scores"]),
    "makePoints": lambda c: make_points(c.get("n", 60), c.get("clusters", 6), c.get("seed", 7), c.get("spread", 0.6)),
    "kmeans": lambda c: kmeans(_points(c["make"]), c["c"], c.get("iters", 10)),
    "exactSearch": lambda c: exact_search(_points(c["make"]), c["q"], c["k"]),
    "ivfSearch": lambda c: ivf_search(_points(c["make"]), kmeans(_points(c["make"]), c["c"]), c["q"], c["k"], c["nprobe"]),
    "recallOf": lambda c: recall_of(c["approx"], c["exact"]),
    "probeCurve": lambda c: probe_curve(_points(c["make"]), kmeans(_points(c["make"]), c["c"]), c["q"], c["k"]),
    "deadlineCheck": lambda c: deadline_check(c["release"], c["today"], c["window"], c["threshold"]),
    "indexMemory": lambda c: index_memory(c["n"], c["dim"], c["pqBytes"]),
}


def constants():
    return {"STOPWORDS": sorted(STOPWORDS), "PARAMETRIC_MEMORY": PARAMETRIC_MEMORY}


def main():
    missing = set(k for k in CASES if k != "fixtures") - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c)) for c in CASES[fn]} for fn in HANDLERS if fn in CASES}
    out["constants"] = enc(constants())
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
