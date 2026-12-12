"""Ref for js/core/preprocessing.js. Independent of JS: unicodedata classes, brute-force Viterbi, insertion-order BPE ties.
Prints {export: {case id: result}} plus "constants". NaN errors, -inf -> null.
"""
import itertools
import json
import math
import re
import unicodedata
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "preprocessing.json").read_text(encoding="utf-8"))

# Virama code points listed in the module header (Devanagari to Malayalam).
VIRAMA_CPS = [0x094D, 0x09CD, 0x0A4D, 0x0ACD, 0x0B4D, 0x0BCD, 0x0C4D, 0x0CCD, 0x0D4D]
ZWJ = "‍"
ZWNJ = "‌"
END = "</w>"

# Input data copied from the module's toy model (data, not logic).
DEFAULT_HMM = {
    "states": ["PRP", "VB", "NN"],
    "vocab": ["they", "can", "fish", "run"],
    "pi": [0.6, 0.1, 0.3],
    "A": [[0.05, 0.7, 0.25], [0.2, 0.5, 0.3], [0.1, 0.6, 0.3]],
    "B": [[1, 0, 0, 0], [0, 0.4, 0.35, 0.25], [0, 0.2, 0.5, 0.3]],
}


# ---- JSON plumbing ----

def enc(x):
    """Arrays to lists, numpy and Python numbers to plain numbers, -inf to null, NaN is an error."""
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


def cat(c):
    return unicodedata.category(c)


def in_lmn(c):
    return cat(c)[0] in "LMN"


def hex_surrogate_safe(text):
    """Lone surrogates count as U+FFFD, as the module header says."""
    return re.sub(r"[\ud800-\udfff]", "�", text)


# ---- unicode.js ----

def is_virama(ch):
    return len(ch) > 0 and ord(ch[0]) in VIRAMA_CPS


def code_point_kind(ch):
    if is_virama(ch):
        return "virama"
    k = cat(ch)[0]
    if k == "M":
        return "mark"
    if k == "L":
        return "letter"
    if cat(ch) == "Nd":
        return "digit"
    if ch.isspace():
        return "space"
    if k in "PS":
        return "punct"
    return "other"


def utf8_length(cp):
    if 0xD800 <= cp <= 0xDFFF:
        cp = 0xFFFD
    return len(chr(cp).encode("utf-8"))


def utf8_bytes(text):
    return list(hex_surrogate_safe(text).encode("utf-8"))


def code_points(text):
    out = []
    for ch in text:
        cp = ord(ch)
        out.append({"char": ch, "cp": cp, "hex": f"U+{cp:04X}", "kind": code_point_kind(ch), "bytes": utf8_length(cp)})
    return out


def grapheme_fallback(text):
    """Rule set from the header: a mark, ZWJ or ZWNJ joins; a letter joins after a virama or after ZWJ/ZWNJ
    that follows a virama; CR LF is one cluster. The emoji rule (Extended_Pictographic after ZWJ) is not
    reproduced: unicodedata has no such property, and no case here reaches it."""
    out = []
    p1 = ""
    p2 = ""
    for ch in text:
        mark = cat(ch).startswith("M") or ch in (ZWJ, ZWNJ)
        conjunct = cat(ch).startswith("L") and (is_virama(p1) or (p1 in (ZWJ, ZWNJ) and is_virama(p2)))
        crlf = p1 == "\r" and ch == "\n"
        if out and (mark or conjunct or crlf):
            out[-1] += ch
        else:
            out.append(ch)
        p2, p1 = p1, ch
    return out


def grapheme_clusters(text, segmenter=None):
    if segmenter == "codepoint":
        return list(text)
    return grapheme_fallback(text)


def text_units(text, segmenter=None):
    return {
        "words": len(text.split()),
        "codePoints": len(text),
        "graphemes": len(grapheme_clusters(text, segmenter)),
        "graphemesRules": len(grapheme_fallback(text)),
        "bytes": len(utf8_bytes(text)),
    }


# ---- text helpers in preprocessing.js ----

def is_word(token):
    return any(in_lmn(c) for c in token)


def whitespace_tokenize(text):
    return text.split()


def rule_tokenize(text):
    """Word = run of letters, marks, digits, with inner ' or ’ or - kept. Other non-space code point is one token."""
    out = []
    i = 0
    n = len(text)
    while i < n:
        c = text[i]
        if in_lmn(c):
            j = i
            while j < n and in_lmn(text[j]):
                j += 1
            while j + 1 < n and text[j] in "'’-" and in_lmn(text[j + 1]):
                j += 1
                while j < n and in_lmn(text[j]):
                    j += 1
            out.append(text[i:j])
            i = j
        elif c.isspace():
            i += 1
        else:
            out.append(c)
            i += 1
    return out


def token_stats(tokens, lowercase=True, drop_punct=False):
    kept = [t for t in tokens if is_word(t)] if drop_punct else list(tokens)
    norm = [t.lower() for t in kept] if lowercase else kept
    n = len(norm)
    types = len(set(norm))
    return {"tokens": n, "types": types, "bigrams": max(0, n - 1), "trigrams": max(0, n - 2),
            "ttr": types / n if n else 0}


def parse_tagged(text):
    out = []
    for piece in text.split():
        k = piece.rfind("/")
        if k > 0:
            out.append([piece[:k], piece[k + 1:]])
        else:
            out.append([piece, ""])
    return out


def extract_by_tag(tagged, prefix):
    return [[w, t] for w, t in tagged if t.startswith(prefix)]


def noun_verb(tagged):
    return {"nouns": extract_by_tag(tagged, "NN"), "verbs": extract_by_tag(tagged, "VB")}


def fertility(tokens, words):
    return tokens / words if words else 0


# ---- Porter (documented teaching subset) ----

VOWELS = "aeiou"


def is_cons(w, i):
    c = w[i]
    if c in VOWELS:
        return False
    if c == "y":
        return i == 0 or not is_cons(w, i - 1)
    return True


def measure(s):
    """Count of VC transitions in the collapsed C/V pattern: [C](VC)^m[V]."""
    pattern = "".join("c" if is_cons(s, i) else "v" for i in range(len(s)))
    collapsed = re.sub(r"(.)\1+", r"\1", pattern)
    return collapsed.count("vc")


def has_vowel(s):
    return any(not is_cons(s, i) for i in range(len(s)))


def ends_double_cons(s):
    return len(s) >= 2 and s[-1] == s[-2] and is_cons(s, len(s) - 1)


def ends_cvc(s):
    n = len(s)
    return n >= 3 and is_cons(s, n - 1) and not is_cons(s, n - 2) and is_cons(s, n - 3) and s[-1] not in "wxy"


STEP2 = [("ational", "ate"), ("tional", "tion"), ("enci", "ence"), ("anci", "ance"), ("izer", "ize"),
         ("abli", "able"), ("alli", "al"), ("entli", "ent"), ("eli", "e"), ("ousli", "ous"), ("ization", "ize"),
         ("ation", "ate"), ("ator", "ate"), ("alism", "al"), ("iveness", "ive"), ("fulness", "ful"),
         ("ousness", "ous"), ("aliti", "al"), ("iviti", "ive"), ("biliti", "ble")]
STEP3 = [("icate", "ic"), ("ative", ""), ("alize", "al"), ("iciti", "ic"), ("ical", "ic"), ("ful", ""), ("ness", "")]
STEP4 = [(s, "") for s in ["al", "ance", "ence", "er", "ic", "able", "ible", "ant", "ement", "ment", "ent",
                           "ion", "ou", "ism", "ate", "iti", "ous", "ive", "ize"]]


def porter(word):
    raw = word
    w = raw.lower()
    if len(w) <= 2 or not re.fullmatch(r"[a-z]+", w):
        return {"word": raw, "stem": w, "trace": []}
    trace = []

    def setw(step, suffix, repl, new):
        nonlocal w
        if new != w:
            trace.append({"step": step, "suffix": suffix, "repl": repl, "from": w, "to": new})
        w = new

    # 1a
    for suf, rep in (("sses", "ss"), ("ies", "i"), ("ss", "ss"), ("s", "")):
        if w.endswith(suf):
            setw("1a", suf, rep, w[:-len(suf)] + rep)
            break
    # 1b
    cleanup = False
    if w.endswith("eed"):
        if measure(w[:-3]) > 0:
            setw("1b", "eed", "ee", w[:-3] + "ee")
    else:
        for suf in ("ed", "ing"):
            if w.endswith(suf) and has_vowel(w[:-len(suf)]):
                setw("1b", suf, "", w[:-len(suf)])
                cleanup = True
                break
    if cleanup:
        if w.endswith(("at", "bl", "iz")):
            setw("1b cleanup", "", "e", w + "e")
        elif ends_double_cons(w) and w[-1] not in "lsz":
            setw("1b cleanup", w[-2:], w[-1], w[:-1])
        elif measure(w) == 1 and ends_cvc(w):
            setw("1b cleanup", "", "e", w + "e")
    # 1c (final y becomes i when the stem is longer than one letter and ends in a consonant)
    if w.endswith("y"):
        stem = w[:-1]
        if len(stem) > 1 and is_cons(stem, len(stem) - 1):
            setw("1c", "y", "i", stem + "i")
    # steps 2, 3, 4: only the longest matching suffix is tried
    for step, table, need in (("2", STEP2, 0), ("3", STEP3, 0), ("4", STEP4, 1)):
        hits = [(s, r) for s, r in table if w.endswith(s)]
        if not hits:
            continue
        suf, rep = max(hits, key=lambda x: len(x[0]))
        stem = w[:-len(suf)]
        ion_ok = suf != "ion" or stem.endswith(("s", "t"))
        if measure(stem) > need and ion_ok:
            setw(step, suf, rep, stem + rep)
    # 5a, 5b
    if w.endswith("e"):
        stem = w[:-1]
        m = measure(stem)
        if m > 1 or (m == 1 and not ends_cvc(stem)):
            setw("5a", "e", "", stem)
    if measure(w) > 1 and ends_double_cons(w) and w.endswith("l"):
        setw("5b", "ll", "l", w[:-1])
    return {"word": raw, "stem": w, "trace": trace}


# ---- lexicon lemmatizer and rule tagger (data copied from the module, logic written here) ----

LEMMAS = {
    "n": {"cat", "dog", "animal", "study", "country", "mouse", "man", "woman", "child", "foot", "fish", "can", "run", "go",
          "bank", "month", "word", "report", "runner", "organization", "generalization", "relation", "bird", "book", "day",
          "city", "story", "party", "box", "bus", "church", "dish", "person"},
    "v": {"be", "have", "do", "go", "run", "study", "fly", "fish", "can", "sing", "walk", "play", "learn", "love", "jump",
          "stop", "try", "carry", "take", "give", "see", "make", "come", "write", "read", "trouble", "relate", "organize",
          "like", "use", "close", "need", "swim"},
    "a": {"good", "bad", "fast", "big", "small", "tall", "happy", "quick", "lazy", "long", "beautiful", "brown", "high", "other"},
}
EXCEPTIONS = {
    "n": {"mice": "mouse", "men": "man", "women": "woman", "children": "child", "feet": "foot", "geese": "goose",
          "teeth": "tooth", "people": "person"},
    "v": {"was": "be", "were": "be", "is": "be", "are": "be", "am": "be", "been": "be", "being": "be", "had": "have",
          "has": "have", "did": "do", "does": "do", "done": "do", "went": "go", "gone": "go", "ran": "run",
          "running": "run", "flew": "fly", "flown": "fly", "flied": "fly", "sang": "sing", "sung": "sing", "took": "take",
          "taken": "take", "gave": "give", "given": "give", "saw": "see", "seen": "see", "made": "make", "came": "come",
          "wrote": "write", "written": "write", "swimming": "swim"},
    "a": {"better": "good", "best": "good", "worse": "bad", "worst": "bad", "bigger": "big", "biggest": "big"},
}
DETACH = {
    "n": [("ses", "s"), ("xes", "x"), ("ches", "ch"), ("shes", "sh"), ("ies", "y"), ("es", ""), ("s", "")],
    "v": [("ies", "y"), ("es", ""), ("s", ""), ("ed", ""), ("ed", "e"), ("ing", ""), ("ing", "e")],
    "a": [("er", ""), ("est", ""), ("er", "e"), ("est", "e")],
}


def lemmatize(word, pos="n"):
    w = word.lower()
    if w in EXCEPTIONS.get(pos, {}):
        return {"lemma": EXCEPTIONS[pos][w], "how": "irregular form in the lexicon"}
    if w in LEMMAS.get(pos, set()):
        return {"lemma": w, "how": "already a lemma"}
    for suf, rep in DETACH.get(pos, []):
        if not w.endswith(suf):
            continue
        cand = w[:-len(suf)] + rep
        if cand in LEMMAS.get(pos, set()):
            return {"lemma": cand, "how": f"drop -{suf}" + (f", add -{rep}" if rep else "")}
    return {"lemma": w, "how": "not in lexicon: unchanged"}


TAG_LEXICON = {
    "the": "DT", "a": "DT", "an": "DT", "and": "CC", "or": "CC", "but": "CC", "in": "IN", "on": "IN", "of": "IN",
    "than": "IN", "over": "IN", "with": "IN", "for": "IN", "at": "IN", "i": "PRP", "you": "PRP", "he": "PRP",
    "she": "PRP", "it": "PRP", "we": "PRP", "they": "PRP", "will": "MD", "can": "MD", "could": "MD", "would": "MD",
    "to": "TO", "is": "VBZ", "am": "VBP", "are": "VBP", "was": "VBD", "were": "VBD", "be": "VB", "not": "RB",
    "very": "RB", "faster": "JJR", "better": "JJR", "other": "JJ",
}


def rule_tag(token, first=False):
    lower = token.lower()
    if lower in TAG_LEXICON:
        return {"tag": TAG_LEXICON[lower], "rule": "lexicon lookup"}
    if token and all(cat(c).startswith("N") for c in token):
        return {"tag": "CD", "rule": "all digits"}
    if not is_word(token):
        if token in (".", "!", "?"):
            return {"tag": ".", "rule": "punctuation"}
        if token == ",":
            return {"tag": ",", "rule": "punctuation"}
        return {"tag": "SYM", "rule": "punctuation"}
    if lower.endswith("ly"):
        return {"tag": "RB", "rule": "ends in -ly"}
    if lower.endswith("ing") and len(lower) > 4:
        return {"tag": "VBG", "rule": "ends in -ing"}
    if lower.endswith("ed") and len(lower) > 3:
        return {"tag": "VBD", "rule": "ends in -ed"}
    if not first and cat(token[0]) == "Lu":
        return {"tag": "NNP", "rule": "capitalised inside the sentence"}
    if lower.endswith("s") and not lower.endswith("ss"):
        return {"tag": "NNS", "rule": "ends in -s"}
    return {"tag": "NN", "rule": "default tag"}


def pos_of_tag(tag):
    if tag.startswith("VB"):
        return "v"
    if tag.startswith("JJ"):
        return "a"
    return "n"


def pipeline_run(text):
    tokens = rule_tokenize(text)
    rows = []
    for i, tok in enumerate(tokens):
        word = is_word(tok)
        tr = rule_tag(tok, i == 0)
        pos = pos_of_tag(tr["tag"])
        if word:
            st = porter(tok)
            lem = lemmatize(tok, pos)
        else:
            st = {"stem": tok, "trace": []}
            lem = {"lemma": tok, "how": "punctuation"}
        rows.append({"token": tok, "word": word, "tag": tr["tag"], "tagRule": tr["rule"], "pos": pos,
                     "stem": st["stem"], "stemRules": st["trace"], "lemma": lem["lemma"], "how": lem["how"]})
    words = [r for r in rows if r["word"]]
    return {"chars": len(text), "rows": rows, "tokens": len(tokens), "words": len(words),
            "types": len({r["token"].lower() for r in words})}


# ---- BPE (Sennrich-style training, first-occurrence tie rule) ----

def parse_corpus(text):
    counts = {}
    for raw in text.split():
        m = re.fullmatch(r"(.+)\*(-?\d+)", raw)
        word, count = (m.group(1), int(m.group(2))) if m else (raw, 1)
        if count <= 0:
            continue
        counts[word] = counts.get(word, 0) + count
    return [{"word": w, "count": c} for w, c in counts.items()]


def split_word(word, unit="char", end_marker=True):
    if unit == "byte":
        base = [f"{b:02x}" for b in utf8_bytes(word)]
    elif unit == "grapheme":
        base = grapheme_fallback(word)
    else:
        base = list(word)
    return base + [END] if end_marker else base


def init_words(corpus, opts):
    return [{"word": e["word"], "count": e["count"], "symbols": split_word(e["word"], **opts)} for e in corpus]


def pair_counts(words):
    table = {}
    for w in words:
        s = w["symbols"]
        for i in range(len(s) - 1):
            key = (s[i], s[i + 1])
            if key in table:
                table[key]["count"] += w["count"]
            else:
                table[key] = {"pair": [s[i], s[i + 1]], "count": w["count"]}
    return sorted(table.values(), key=lambda e: -e["count"])


def merge_symbols(symbols, pair):
    a, b = pair
    out = []
    i = 0
    while i < len(symbols):
        if i + 1 < len(symbols) and symbols[i] == a and symbols[i + 1] == b:
            out.append(a + b)
            i += 2
        else:
            out.append(symbols[i])
            i += 1
    return out


def bpe_train(words0, num_merges, min_count=1):
    words = [{"word": w["word"], "count": w["count"], "symbols": list(w["symbols"])} for w in words0]
    base = []
    for w in words:
        for s in w["symbols"]:
            if s not in base:
                base.append(s)
    merges, trace = [], []
    for step in range(1, num_merges + 1):
        counts = pair_counts(words)
        if not counts or counts[0]["count"] < min_count:
            break
        best = counts[0]
        words = [{"word": w["word"], "count": w["count"], "symbols": merge_symbols(w["symbols"], best["pair"])} for w in words]
        merges.append({"step": step, "pair": best["pair"], "symbol": best["pair"][0] + best["pair"][1], "count": best["count"]})
        trace.append({"step": step, "counts": counts, "best": best, "words": words})
    vocab = list(dict.fromkeys(base + [m["symbol"] for m in merges]))
    return {"merges": merges, "trace": trace, "base": base, "words": words, "vocab": vocab, "vocabSize": len(vocab)}


def bpe_encode(word, merges, opts):
    syms = split_word(word, **opts)
    for m in merges:
        syms = merge_symbols(syms, m["pair"])
    return syms


def train_from_case(c):
    unit = c.get("unit", "char")
    return bpe_train(init_words(parse_corpus(c["corpus"]), {"unit": unit, "end_marker": True}), c["numMerges"],
                     c.get("minCount", 1))


# ---- Viterbi, brute force, forward (hmm.js) ----

def obs_index(hmm, words):
    return [hmm["vocab"].index(w.lower()) if w.lower() in hmm["vocab"] else -1 for w in words]


def _emit(hmm, B, j, o):
    return 0.0 if o < 0 else float(B[j, o])


def joint_prob(hmm, obs, path):
    pi = np.array(hmm["pi"], float)
    A = np.array(hmm["A"], float)
    B = np.array(hmm["B"], float)
    p = pi[path[0]] * _emit(hmm, B, path[0], obs[0])
    for t in range(1, len(obs)):
        p *= A[path[t - 1], path[t]] * _emit(hmm, B, path[t], obs[t])
    return float(p)


def brute_paths(hmm, obs):
    N = len(hmm["states"])
    if not obs:
        return []
    paths = []
    for p in itertools.product(range(N), repeat=len(obs)):
        paths.append({"path": list(p), "tags": [hmm["states"][j] for j in p], "prob": joint_prob(hmm, obs, p)})
    return sorted(paths, key=lambda e: -e["prob"])  # Python sort is stable: enumeration order on ties


def viterbi_ref(hmm, obs, log=False):
    N = len(hmm["states"])
    T = len(obs)
    if T == 0:
        return {"delta": [], "psi": [], "cand": [], "path": [], "tags": [], "last": -1, "bestProb": 0,
                "bestLog": -math.inf}
    pi = np.array(hmm["pi"], float)
    A = np.array(hmm["A"], float)
    B = np.array(hmm["B"], float)
    with np.errstate(divide="ignore"):
        if log:
            pi, A, B = np.log(pi), np.log(A), np.log(B)
    combine = (lambda x, y: x + y) if log else (lambda x, y: x * y)
    delta = np.zeros((T, N))
    psi = [[None] * N for _ in range(T)]
    cand = [None] * T

    def e(j, o):
        if o < 0:
            return -math.inf if log else 0.0
        return B[j, o]

    for j in range(N):
        delta[0, j] = combine(pi[j], e(j, obs[0]))
    for t in range(1, T):
        C = np.zeros((N, N))
        for j in range(N):
            for i in range(N):
                C[j, i] = combine(delta[t - 1, i], A[i, j])
        cand[t] = C.tolist()
        for j in range(N):
            back = int(np.argmax(C[j]))
            psi[t][j] = back
            delta[t, j] = combine(C[j, back], e(j, obs[t]))
    last = int(np.argmax(delta[T - 1]))
    path = [0] * T
    path[T - 1] = last
    for t in range(T - 1, 0, -1):
        path[t - 1] = psi[t][path[t]]
    top = float(delta[T - 1, last])
    best_prob = math.exp(top) if log else top
    best_log = top if log else (math.log(top) if top > 0 else -math.inf)
    return {"delta": delta.tolist(), "psi": psi, "cand": cand, "path": path,
            "tags": [hmm["states"][j] for j in path], "last": last, "bestProb": best_prob, "bestLog": best_log}


def forward_ref(hmm, obs):
    if not obs:
        return 0.0
    N = len(hmm["states"])
    pi = np.array(hmm["pi"], float)
    A = np.array(hmm["A"], float)
    B = np.array(hmm["B"], float)
    alpha = np.array([pi[j] * _emit(hmm, B, j, obs[0]) for j in range(N)])
    for t in range(1, len(obs)):
        nxt = np.zeros(N)
        for j in range(N):
            nxt[j] = sum(alpha[i] * A[i, j] for i in range(N)) * _emit(hmm, B, j, obs[t])
        alpha = nxt
    return float(alpha.sum())


def hmm_of(spec):
    return DEFAULT_HMM if spec == "DEFAULT" else spec


# ---- self-checks: the reference must agree with brute force before it is trusted ----

def check_viterbi_against_brute(hmm, obs):
    ref = viterbi_ref(hmm, obs)
    brute = brute_paths(hmm, obs)
    if not obs:
        return
    assert ref["path"] == brute[0]["path"], ("viterbi path differs from brute force", ref["path"], brute[0]["path"])
    assert math.isclose(ref["bestProb"], brute[0]["prob"], rel_tol=1e-12, abs_tol=1e-300)
    assert math.isclose(forward_ref(hmm, obs), sum(p["prob"] for p in brute), rel_tol=1e-12, abs_tol=1e-300)


# ---- handlers ----

def h_is_virama(c):
    return is_virama(c["ch"])


def h_code_point_kind(c):
    return code_point_kind(c["ch"])


def h_viterbi(c):
    hmm = hmm_of(c["hmm"])
    obs = obs_index(hmm, c["words"])
    return viterbi_ref(hmm, obs, log=bool(c.get("log", False)))


def h_jointProb(c):
    hmm = hmm_of(c["hmm"])
    obs = obs_index(hmm, c["words"])
    path = [hmm["states"].index(t) for t in c["tags"]]
    return joint_prob(hmm, obs, path)


def h_allPaths(c):
    hmm = hmm_of(c["hmm"])
    return brute_paths(hmm, obs_index(hmm, c["words"]))


def h_forwardProb(c):
    hmm = hmm_of(c["hmm"])
    return forward_ref(hmm, obs_index(hmm, c["words"]))


def h_obsIndex(c):
    return obs_index(hmm_of(c["hmm"]), c["words"])


def h_porter(c):
    return porter(c["word"])


def h_bpe_train(c):
    return train_from_case(c)


HANDLERS = {
    "isVirama": h_is_virama,
    "codePointKind": h_code_point_kind,
    "utf8Length": lambda c: utf8_length(c["cp"]),
    "utf8Bytes": lambda c: utf8_bytes(c["text"]),
    "codePoints": lambda c: code_points(c["text"]),
    "graphemeFallback": lambda c: grapheme_fallback(c["text"]),
    "graphemeClusters": lambda c: grapheme_clusters(c["text"], c["segmenter"]),
    "textUnits": lambda c: text_units(c["text"], c["segmenter"]),
    "parseCorpus": lambda c: parse_corpus(c["text"]),
    "splitWord": lambda c: split_word(c["word"], **{k: v for k, v in _snake(c["opts"]).items()}),
    "initWords": lambda c: init_words(parse_corpus(c["text"]), _snake(c["opts"])),
    "pairCounts": lambda c: pair_counts(init_words(parse_corpus(c["text"]), _snake(c["opts"]))),
    "mergeSymbols": lambda c: merge_symbols(c["symbols"], c["pair"]),
    "bpeTrain": h_bpe_train,
    "bpeEncode": lambda c: bpe_encode(c["word"], train_from_case(c)["merges"],
                                      {"unit": c.get("unit", "char"), "end_marker": c.get("endMarker", True)}),
    "bpeTokens": lambda c: [bpe_encode(t, train_from_case(c)["merges"], {"unit": c.get("unit", "char"), "end_marker": True})
                            for t in c["tokens"]],
    "tokenCount": lambda c: sum(len(bpe_encode(t, train_from_case(c)["merges"], {"unit": c.get("unit", "char"), "end_marker": True}))
                                for t in c["tokens"]),
    "obsIndex": h_obsIndex,
    "viterbi": h_viterbi,
    "jointProb": h_jointProb,
    "allPaths": h_allPaths,
    "forwardProb": h_forwardProb,
    "rowSums": lambda c: [sum(r) for r in c["M"]],
    "isDistribution": lambda c: abs(sum(c["row"]) - 1) <= c.get("tol", 1e-9),
    "underflow": lambda c: {"direct": c["p"] ** c["n"], "log": c["n"] * math.log(c["p"])},
    "lnProb": lambda c: math.log(c["x"]) if c["x"] > 0 else -math.inf,
    "isWord": lambda c: is_word(c["token"]),
    "whitespaceTokenize": lambda c: whitespace_tokenize(c["text"]),
    "ruleTokenize": lambda c: rule_tokenize(c["text"]),
    "tokenStats": lambda c: token_stats(c["tokens"], **_snake(c["opts"])),
    "parseTagged": lambda c: parse_tagged(c["text"]),
    "extractByTag": lambda c: extract_by_tag(c["tagged"], c["prefix"]),
    "nounsVerbs": lambda c: noun_verb(c["tagged"]),
    "fertility": lambda c: fertility(c["tokens"], c["words"]),
    "ratio": lambda c: c["a"] / c["b"] if c["b"] else 0,
    "measure": lambda c: measure(c["stem"]),
    "porterStem": h_porter,
    "lemmatize": lambda c: lemmatize(c["word"], c["pos"]),
    "ruleTag": lambda c: rule_tag(c["token"], c["first"]),
    "posOfTag": lambda c: pos_of_tag(c["tag"]),
    "pipelineRun": lambda c: pipeline_run(c["text"]),
}


def _snake(opts):
    """Case options use the JS camelCase names; the Python helpers use snake_case."""
    mapping = {"endMarker": "end_marker", "dropPunct": "drop_punct", "lowercase": "lowercase", "unit": "unit"}
    return {mapping.get(k, k): v for k, v in opts.items()}


def constants():
    ccc9 = [cp for cp in range(0x0900, 0x0D80) if unicodedata.combining(chr(cp)) == 9]
    return {
        "viramaCombining": [unicodedata.combining(chr(cp)) for cp in VIRAMA_CPS],
        "ccc9InDevanagariToMalayalam": ccc9,
        "defaultHmm": DEFAULT_HMM,
        "porterStep2Count": len(STEP2),
    }


def main():
    missing = set(CASES) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {}
    for fn, cases in CASES.items():
        out[fn] = {}
        for c in cases:
            out[fn][c["id"]] = enc(HANDLERS[fn](c))
    # Cross-check the viterbi reference against brute force for every non-empty viterbi case.
    for c in CASES["viterbi"]:
        if c["words"] and not c.get("log"):
            hmm = hmm_of(c["hmm"])
            check_viterbi_against_brute(hmm, obs_index(hmm, c["words"]))
    out["constants"] = enc(constants())
    print(json.dumps(out, allow_nan=False, ensure_ascii=False))


if __name__ == "__main__":
    main()
