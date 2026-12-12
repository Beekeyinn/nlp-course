"""Reference for js/core/answers.js, written from its contract (not a port). Prints {export: {case id: result}}; NaN -> null."""
import json
import math
import re
from pathlib import Path

CASES = json.loads((Path(__file__).resolve().parent.parent / "cases" / "answers.json").read_text(encoding="utf-8"))

# ASCII digits only ([0-9], not \d, so Unicode digits do not count).
# Whole token with thousands commas: first group 1-3 digits, each later group exactly 3, optional decimals, %, sentence period.
THOUSANDS = re.compile(r"-?[0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]+)?%?\.?")
FRACTION = re.compile(r"(-?[0-9]*\.?[0-9]+)/(-?[0-9]*\.?[0-9]+)")
DECIMAL = re.compile(r"-?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)")


def raw_tokens(text):
    s = "" if text is None else str(text)
    s = s.replace("−", "-").replace("–", "-")  # unicode minus and en dash become ASCII minus
    for ch in "[](){}":
        s = s.replace(ch, " ")
    return [t for t in re.split(r"[\s;]+", s) if t]


def to_number(tok):
    t = tok[:-1] if tok.endswith(".") else tok  # one trailing sentence period
    t = t[:-1] if t.endswith("%") else t  # trailing percent sign is dropped, the number is kept as written
    f = FRACTION.fullmatch(t)
    if f:
        return float(f.group(1)) / float(f.group(2))
    return float(t) if DECIMAL.fullmatch(t) else math.nan


def read(tokens, join):
    out = []
    for tok in tokens:
        parts = [tok.replace(",", "")] if join and THOUSANDS.fullmatch(tok) else tok.split(",")
        for p in parts:
            if p and p not in ("%", "."):
                out.append(to_number(p))
    return out


def parse_numbers(text):
    return read(raw_tokens(text), True)


def parse_numbers_all(text):
    tokens = raw_tokens(text)
    joined = read(tokens, True)
    if not any(THOUSANDS.fullmatch(t) for t in tokens):
        return [joined]
    return [joined, read(tokens, False)]


HANDLERS = {"parseNumbers": parse_numbers, "parseNumbersAll": parse_numbers_all}


def enc(x):
    if isinstance(x, dict):
        return {k: enc(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [enc(v) for v in x]
    if isinstance(x, float) and math.isnan(x):
        return None
    return x


def main():
    missing = set(CASES) - set(HANDLERS)
    if missing:
        raise SystemExit(f"no reference handler for: {sorted(missing)}")
    out = {fn: {c["id"]: enc(HANDLERS[fn](c["text"])) for c in CASES[fn]} for fn in CASES}
    print(json.dumps(out, allow_nan=False))


if __name__ == "__main__":
    main()
