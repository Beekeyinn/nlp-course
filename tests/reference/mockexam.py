"""Reference for js/core/mockexam.js. Written from the paper rules and the seeded draw spec, not ported line by line.

Prints one JSON object: {export: {case id: result}, "mockProblems": {problem id: [part values]}}.
NaN and infinities are written as null. Seeded draws use mulberry32 (32-bit integer arithmetic).
"""
import json
import math
import re
from pathlib import Path

import numpy as np

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "mockexam.json").read_text())
FIX = CASES["fixtures"]
M32 = 0xFFFFFFFF
SAMPLE = [("attention", "exam-q1"), ("attention", "exam-q2"), ("attention", "exam-q3"),
          ("lstm", "exam-q4"), ("embeddings", "exam-q5"), ("heatmaps", "exam-q6")]
AUTO_ROW = re.compile(r"worked|numeric|calculat|comput", re.IGNORECASE)
ESSAY_OVERALL = "Overall (self-mark against the topic)"
# Paper rule: modules every random paper includes, taken before any weighted draw.
FORCED = ["attention", "lstm"]
AUTO_ROW_LABEL = "Numeric answers (auto-marked)"
AUTO_SHARE = 0.4  # synthetic numeric row gets 40% of the final rubric marks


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
        return None if not math.isfinite(f) else f
    return x


def nn(x, default):
    """JS ?? : only null and absent fall back."""
    return default if x is None else x


def is_num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


def resolve_weights(w):
    """Case weights may name a fixture ('syllabus', 'zeroSyllabus') instead of spelling out rows."""
    return FIX[w] if isinstance(w, str) else w


# ---- seeded RNG: mulberry32 ----

def _imul(a, b):
    return (a * b) & M32


def mulberry32(seed):
    state = [seed & M32]

    def rng():
        state[0] = (state[0] + 0x6D2B79F5) & M32
        t = state[0]
        t = _imul(t ^ (t >> 15), t | 1)
        t = t ^ ((t + _imul(t ^ (t >> 7), t | 61)) & M32)
        return ((t ^ (t >> 14)) & M32) / 4294967296.0

    return rng


# ---- weights, seeds, categories ----

def category_of(p):
    return "essay" if p.get("type") == "theory" or p.get("category") == "essay" else "compute"


def weight_map(weights):
    if isinstance(weights, list):
        return {r["module"]: nn(r.get("weight"), 0) * nn(r.get("problems_min"), 1) for r in weights}
    return dict(weights)


def syllabus_shares(weights):
    if isinstance(weights, list):
        return {r["module"]: nn(r.get("weight"), 0) for r in weights}
    return dict(weights)


def norm_seed(x):
    if x is None:
        return None
    if isinstance(x, str):
        s = x.strip()
        if s == "":
            return None
        try:
            n = float(s)
        except ValueError:
            return None
    else:
        n = float(x)
    if not math.isfinite(n):
        return None
    return int(math.floor(abs(n))) % 2**32


# ---- module draws ----

def draw_modules(eff, order, k, rng, capacity=None, forced=()):
    """Forced modules first, no rng draw; then weighted draws without replacement.
    Target u * total; first module whose running sum passes it wins."""
    eligible = [m for m in order if eff.get(m, 0) > 0]
    left = None if capacity is None else dict(capacity)
    picked, draws = [], []
    for f in [m for m in forced if m in eligible and (left is None or left.get(m, 0) > 0)][:k]:
        picked.append(f)
        draws.append({"u": None, "total": None, "candidates": [], "picked": f, "forced": True})
        if left is not None:
            left[f] -= 1
    bag = [m for m in eligible if m not in picked]
    while len(picked) < k and eligible:
        if left is not None:
            bag = [m for m in bag if left.get(m, 0) > 0]
        if not bag:
            bag = [m for m in eligible if left is None or left.get(m, 0) > 0]
        if not bag:
            break
        w = np.array([eff[m] for m in bag], dtype=float)
        total = float(w.sum())
        u = rng()
        cum = np.cumsum(w)
        idx = min(int(np.searchsorted(cum, u * total, side="right")), len(bag) - 1)
        pick = bag[idx]
        draws.append({
            "u": u,
            "total": total,
            "candidates": [{"module": m, "weight": eff[m], "p": eff[m] / total} for m in bag],
            "picked": pick,
        })
        picked.append(pick)
        if left is not None:
            left[pick] -= 1
        bag = [m for m in bag if m != pick]
    return {"picked": picked, "draws": draws}


def shuffle_in_place(arr, rng):
    """Fisher-Yates from the last index down; r = floor(rng * (j + 1))."""
    for j in range(len(arr) - 1, 0, -1):
        r = math.floor(rng() * (j + 1))
        arr[j], arr[r] = arr[r], arr[j]
    return arr


def count_by(ids):
    out = {}
    for m in ids:
        out[m] = out.get(m, 0) + 1
    return out


def build_paper(pools, weights, seed, opts):
    k = opts.get("questions", 6)
    compute_target = opts.get("computeCount", 3)
    marks_each = opts.get("marksEach", 10)
    mode = opts.get("mode", "random")
    s = norm_seed(seed)
    if s is None:
        s = 1
    rng = mulberry32(s)
    order = [m for m in pools if len(pools[m]) > 0]
    w = weight_map(weights)
    eff = {m: max(0, nn(w.get(m), 0)) for m in order}
    if not any(eff[m] > 0 for m in order):
        eff = {m: 1 for m in order}
    capacity = {m: len(pools[m]) for m in order}
    forced = opts.get("forced", FORCED)
    drawn = draw_modules(eff, order, k, rng, capacity, forced)
    picked = drawn["picked"]

    used = set()

    def items(m, c):
        return [p for p in pools[m] if category_of(p) == c and f"{m}/{p['id']}" not in used]

    cat = [None] * len(picked)
    flex = []
    forced = 0
    for i, m in enumerate(picked):
        has_c = len(items(m, "compute")) > 0
        has_e = len(items(m, "essay")) > 0
        if has_c and not has_e:
            cat[i] = "compute"
            forced += 1
        elif has_e and not has_c:
            cat[i] = "essay"
        else:
            flex.append(i)
    shuffle_in_place(flex, rng)
    need = max(0, min(compute_target - forced, len(flex)))
    for j, i in enumerate(flex):
        cat[i] = "compute" if j < need else "essay"

    chosen = []
    for i, m in enumerate(picked):
        c = cat[i]
        lst = items(m, c)
        if not lst:
            c = "essay" if c == "compute" else "compute"
            lst = items(m, c)
        if not lst:
            continue
        preferred = [p for p in lst if p.get("marks") == marks_each]
        frm = preferred if preferred else lst
        p = frm[math.floor(rng() * len(frm))]
        used.add(f"{m}/{p['id']}")
        src = nn(p.get("marks"), marks_each)
        chosen.append({
            "moduleId": m,
            "problemId": p["id"],
            "category": c,
            "marks": marks_each,
            "sourceMarks": src,
            "scale": marks_each / (p.get("marks") or marks_each),
            "drawIndex": i,
        })
    chosen.sort(key=lambda q: (0 if q["category"] == "compute" else 1, q["drawIndex"]))
    questions = [dict(n=i + 1, **q) for i, q in enumerate(chosen)]
    return {
        "mode": mode,
        "seed": s,
        "questions": questions,
        "draws": drawn["draws"],
        "eff": eff,
        "coverage": count_by([q["moduleId"] for q in questions]),
    }


def retry_paper(pools, weights, module_ids, seed, opts):
    only = {}
    for m in dict.fromkeys(module_ids):
        if m in pools and len(pools[m]) > 0:
            only[m] = pools[m]
    return build_paper(only, weights, seed, {**opts, "mode": "retry", "forced": []})


def sample_paper(pools):
    questions, missing = [], []
    for n, (m, pid) in enumerate(SAMPLE, start=1):
        p = next((x for x in pools.get(m, []) if x["id"] == pid), None)
        if p is None:
            missing.append({"n": n, "moduleId": m, "problemId": pid})
            continue
        idx = len(questions)
        questions.append({
            "n": idx + 1,
            "moduleId": m,
            "problemId": pid,
            "category": category_of(p),
            "marks": 10,
            "sourceMarks": nn(p.get("marks"), 10),
            "scale": 10 / (p.get("marks") or 10),
            "drawIndex": idx,
        })
    return {
        "mode": "sample",
        "seed": None,
        "questions": questions,
        "draws": [],
        "eff": {},
        "missing": missing,
        "coverage": count_by([q["moduleId"] for q in questions]),
    }


def coverage_rows(paper, weights, module_ids=None):
    sh = syllabus_shares(weights)
    ids = list(sh) if module_ids is None else module_ids
    n = len(paper["questions"]) or 1
    rows = []
    for m in ids:
        count = paper.get("coverage", {}).get(m, 0)
        rows.append({
            "moduleId": m,
            "weight": nn(sh.get(m), 0),
            "expected": nn(sh.get(m), 0) * n,
            "count": count,
            "share": count / n,
        })
    return rows


# ---- display of given data ----

def tidy(v):
    """Integers as integers; other numbers to 6 decimals with trailing zeros dropped."""
    if float(v).is_integer():
        return str(int(v))
    x = float(f"{v:.6f}")
    if x == int(x):
        return str(int(x))
    return repr(x)


def one_line(v):
    if isinstance(v, list):
        return "[" + ", ".join(one_line(x) for x in v) + "]"
    if isinstance(v, dict):
        return "{" + ", ".join(f"{k}: {one_line(x)}" for k, x in v.items()) + "}"
    return show_value(v)[0]


def show_value(v):
    if isinstance(v, bool):
        return ("yes" if v else "no", False)
    if is_num(v):
        return (tidy(v), False)
    if isinstance(v, str):
        return (f'"{v}"', len(v) > 60 or "\n" in v)
    if v is None:
        return ("not defined", False)
    if isinstance(v, list):
        if all(is_num(x) for x in v):
            return ("[" + ", ".join(tidy(x) for x in v) + "]", False)
        if all(isinstance(r, list) and all(is_num(x) for x in r) for r in v):
            return ("\n".join("[" + ", ".join(tidy(x) for x in r) + "]" for r in v), True)
        return ("\n".join(one_line(x) for x in v), True)
    return ("\n".join(f"{k} = {one_line(x)}" for k, x in v.items()), True)


def given_rows(given):
    given = {} if given is None else given
    rows = []
    for name, v in given.items():
        text, multiline = show_value(v)
        rows.append({"name": name, "text": text, "multiline": multiline})
    return rows


# ---- problems ----

def flat(v):
    if isinstance(v, list):
        out = []
        for x in v:
            out += flat(x)
        return out
    if isinstance(v, bool):
        return [1 if v else 0]
    return [v]


def normalize_problem(p, module_id):
    given = nn(p.get("given"), {})
    own = p["parts"] if isinstance(p.get("parts"), list) else []
    has_answer_fn = "answerValue" in p
    if own or not has_answer_fn or p.get("type") == "theory":
        parts = own
    else:
        parts = [{"label": "Answer", "value": p["answerValue"]}]
    has_rubric = isinstance(p.get("modelAnswer"), list) and len(p["modelAnswer"]) > 0
    if has_rubric:
        mode = "mixed" if parts else "essay"
    else:
        mode = "numeric" if parts else "essay"
    marks = nn(p.get("marks"), 10)
    if has_rubric:
        rubric = [{"part": r.get("part"), "marks": r.get("marks")} for r in p["modelAnswer"]]
    elif mode == "essay":
        rubric = [{"part": ESSAY_OVERALL, "marks": marks}]
    else:
        rubric = None
    auto_row = -1
    if mode == "mixed":
        for i, r in enumerate(rubric):
            if AUTO_ROW.search(r["part"] or ""):
                auto_row = i
                break
        if auto_row < 0:
            # No matching row: append a synthetic numeric row worth 40% of the final rubric marks.
            total = sum(r["marks"] for r in rubric)
            synth = math.floor(total * AUTO_SHARE / (1 - AUTO_SHARE) * 100 + 0.5) / 100
            rubric.append({"part": AUTO_ROW_LABEL, "marks": synth})
            auto_row = len(rubric) - 1
    expected = [[] if part.get("throws") else flat(part["value"]) for part in parts]
    return {
        "mode": mode,
        "category": category_of(p),
        "marks": marks,
        "autoRow": auto_row,
        "rubricIsFallback": (not has_rubric) and mode == "essay",
        "parts": [part["label"] for part in parts],
        "expected": expected,
        "given": given_rows(given),
        "rubric": rubric,
        "title": nn(p.get("title"), p["id"]),
        "tag": nn(p.get("tag"), ""),
    }


# ---- text parsing and marking ----

def parse_numbers(text):
    t = "" if text is None else str(text)
    t = t.replace("−", "-").replace("–", "-")
    t = re.sub(r"[\[\](){}]", " ", t)
    out = []
    for tok in [x for x in re.split(r"[\s,;]+", t) if x and x != "%"]:
        frac = re.fullmatch(r"(-?\d*\.?\d+)/(-?\d*\.?\d+)", tok, flags=re.ASCII)
        if frac:
            out.append(float(frac.group(1)) / float(frac.group(2)))
            continue
        try:
            out.append(float(re.sub(r"%$", "", tok)))
        except ValueError:
            out.append(float("nan"))
    return out


def match_part(text, want, tol=1e-3):
    total = len(want)
    text = "" if text is None else str(text)
    if any(isinstance(x, str) for x in want):
        got = [x.strip().lower() for x in re.split(r"[,;\n]+", text)]
        got = [x for x in got if x]
        per = [i < len(got) and got[i] == str(w).strip().lower() for i, w in enumerate(want)]
    else:
        got = parse_numbers(text)
        per = [i < len(got) and math.isfinite(got[i]) and abs(got[i] - w) <= max(tol, 1e-6 * abs(w))
               for i, w in enumerate(want)]
    hits = sum(per)
    return {"hits": hits, "total": total, "ok": total > 0 and hits == total and len(got) == total,
            "got": got, "want": want, "perValue": per}


def round_half(x):
    return math.floor(x * 2 + 0.5) / 2


def mark_numeric(expected, response, mx, tol):
    resp_parts = nn(response.get("parts"), [])
    parts = []
    for i, want in enumerate(expected):
        text = resp_parts[i] if i < len(resp_parts) else None
        parts.append(match_part(nn(text, ""), want, tol))
    hits = sum(p["hits"] for p in parts)
    total = sum(p["total"] for p in parts)
    fraction = hits / total if total else 0
    return {"hits": hits, "total": total, "fraction": fraction, "parts": parts,
            "earned": round_half(mx * fraction)}


def mark_rubric(rows, auto_row, response, numeric, mx):
    total_marks = sum(r["marks"] for r in rows) or 1
    scale = mx / total_marks
    ticks = nn(response.get("ticks"), [])
    out = []
    for i, r in enumerate(rows):
        full = r["marks"] * scale
        if i == auto_row and numeric is not None:
            out.append({"earned": round_half(full * numeric["fraction"]), "max": full, "auto": True})
        else:
            on = bool(ticks[i]) if i < len(ticks) else False
            out.append({"earned": full if on else 0, "max": full, "auto": False})
    earned = round_half(min(mx, sum(o["earned"] for o in out)))
    return {"rows": out, "earned": earned}


def mark_question(spec, response, mx=10, tol=1e-3):
    if response.get("skipped"):
        return {"earned": 0, "max": mx, "numeric": None, "rubric": None}
    numeric = mark_numeric(spec["expected"], response, mx, tol) if spec["parts"] else None
    if spec["mode"] == "numeric":
        return {"earned": numeric["earned"], "max": mx, "numeric": numeric, "rubric": None}
    rubric = mark_rubric(spec["rubric"], spec.get("autoRow", -1), response, numeric, mx)
    return {"earned": rubric["earned"], "max": mx, "numeric": numeric, "rubric": rubric}


def score_paper(paper, awards, attempt=5):
    qs = paper["questions"]
    aw = []
    for i in range(len(qs)):
        a = awards[i] if i < len(awards) else None
        aw.append(a if a is not None else {"skipped": False, "earned": 0})
    attempted = [i for i in range(len(qs)) if not aw[i].get("skipped")]
    attempted.sort(key=lambda i: (-aw[i]["earned"], qs[i]["n"]))
    counted = set(attempted[:attempt])
    per = []
    for i, q in enumerate(qs):
        a = aw[i]
        skipped = bool(a.get("skipped"))
        status = "skipped" if skipped else ("counted" if i in counted else "not-counted")
        per.append({
            "n": q["n"],
            "moduleId": q["moduleId"],
            "max": q["marks"],
            "earned": 0 if skipped else a["earned"],
            "status": status,
            "lost": (q["marks"] - a["earned"]) if status == "counted" else 0,
        })
    total = sum(p["earned"] for p in per if p["status"] == "counted")
    mx = min(attempt, len(qs)) * (qs[0]["marks"] if qs else 10)
    return {
        "perQuestion": per,
        "total": total,
        "max": mx,
        "counted": [p["n"] for p in per if p["status"] == "counted"],
        "notCounted": [p["n"] for p in per if p["status"] == "not-counted"],
        "skipped": [p["n"] for p in per if p["status"] == "skipped"],
    }


def weak_topics(scored, weights):
    sh = syllabus_shares(weights)
    by = {}
    for p in scored["perQuestion"]:
        if p["status"] != "counted" or not p["lost"] > 0:
            continue
        t = by.setdefault(p["moduleId"], {"moduleId": p["moduleId"], "lost": 0, "questions": []})
        t["lost"] += p["lost"]
        t["questions"].append(p["n"])
    out = []
    for t in by.values():
        wgt = nn(sh.get(t["moduleId"]), 0)
        out.append({**t, "weight": wgt, "priority": t["lost"] * wgt})
    out.sort(key=lambda t: (-t["priority"], -t["lost"], t["moduleId"]))
    return out


# ---- time ----

def clock(ms):
    t = math.ceil(max(0, ms) / 1000)
    return f"{t // 60:02d}:{t % 60:02d}"


def pacing(elapsed, answered, opts):
    minutes = opts.get("minutes", 90)
    slot_min = opts.get("slotMinutes", 18)
    total = minutes * 60000
    slot_ms = slot_min * 60000
    slots = round(minutes / slot_min)
    e = max(0, elapsed)
    time_up = e >= total
    done = math.floor(e / slot_ms)
    slot = min(slots, done + 1)
    expected_done = min(slots, done)
    if time_up:
        status = "time up"
    elif answered > expected_done:
        status = "ahead"
    elif answered == expected_done:
        status = "on pace"
    else:
        status = "behind"
    return {
        "elapsedMs": e,
        "remainingMs": max(0, total - e),
        "timeUp": time_up,
        "slot": slot,
        "slotStartMin": (slot - 1) * slot_min,
        "slotEndMin": slot * slot_min,
        "slotLeftMs": max(0, slot * slot_ms - e),
        "expectedDone": expected_done,
        "status": status,
        "fraction": min(1, e / total),
    }


# ---- mock-exam problem answers (computed here from the stated givens) ----

def mock_problems():
    sel = {"w": [0.1636, 0.1364, 0.2636], "n": [5, 4, 8]}
    eff = [w * n for w, n in zip(sel["w"], sel["n"])]
    total = sum(eff)
    score_earned = [8, 6.5, 9, 7, 5.5, 9.5]
    lost = [4, 2.5, 1]
    weights = [0.1364, 0.2636, 0.0682]
    priority = [l * w for l, w in zip(lost, weights)]
    return {
        "mock-selection-1": [eff, [e / total for e in eff]],
        "mock-score-1": [[sum(score_earned) - min(score_earned)], [score_earned.index(min(score_earned)) + 1]],
        "mock-weak-1": [priority, [priority.index(max(priority)) + 1]],
    }


# ---- dispatch ----

def _pools(c):
    p = c.get("pools", FIX["pools"])
    return FIX[p] if isinstance(p, str) else p


def _weights(c):
    return resolve_weights(c.get("weights", FIX["syllabus"]))


HANDLERS = {
    "categoryOf": lambda c: category_of(c["p"]),
    "weightMap": lambda c: weight_map(_weights(c)),
    "syllabusShares": lambda c: syllabus_shares(_weights(c)),
    "normalizeSeed": lambda c: norm_seed(c["x"]),
    "drawModules": lambda c: draw_modules(c["eff"], c["order"], c["k"], mulberry32(c["seed"]), c.get("capacity"), c.get("forced", [])),
    "buildPaper": lambda c: build_paper(_pools(c), _weights(c), c["seed"], c.get("opts", {})),
    "retryPaper": lambda c: retry_paper(_pools(c), _weights(c), c["moduleIds"], c["seed"], c.get("opts", {})),
    "samplePaper": lambda c: sample_paper(_pools(c)),
    "coverageRows": lambda c: coverage_rows(c["paper"], _weights(c), c.get("moduleIds")),
    "givenRows": lambda c: given_rows(c.get("given")),
    "normalizeProblem": lambda c: normalize_problem(c["p"], c["moduleId"]),
    "parseNumbers": lambda c: parse_numbers(c["text"]),
    "matchPart": lambda c: match_part(c["text"], c["want"], c.get("tol", 1e-3)),
    "roundHalf": lambda c: round_half(c["x"]),
    "markQuestion": lambda c: mark_question(c["spec"], c["response"], c.get("max", 10), c.get("tol", 1e-3)),
    "scorePaper": lambda c: score_paper(c["paper"], c["awards"], c.get("attempt", 5)),
    "weakTopics": lambda c: weak_topics(c["scored"], _weights(c)),
    "clock": lambda c: clock(c["ms"]),
    "pacing": lambda c: pacing(c["elapsedMs"], c["answered"], c.get("opts", {})),
}


def main():
    groups = [k for k in CASES if k != "fixtures"]
    missing = set(groups) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c)) for c in CASES[fn]} for fn in groups}
    out["mockProblems"] = enc(mock_problems())
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
