// Student answer parser. Pure, no DOM.
// parseNumbers(text) -> number[]; parseNumbersAll(text) -> number[][] (one reading, or joined + split when a comma is ambiguous).

// Whole token is one number with thousands commas: 65,536 / 16,777,216 / -1,234.5. First group 1-3 digits, rest exactly 3.
const THOUSANDS = /^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?%?\.?$/;

// Decimal or scientific only (4.2e22 ok; Infinity, 0x1F, empty -> NaN).
const DEC = /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

/** One cleaned token -> number. Trailing period then % stripped; a/b fraction; bad token or x/0 gives NaN. */
function toNumber(tok) {
  const t = tok.replace(/\.$/, "").replace(/%$/, "");
  const f = /^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/.exec(t);
  if (f) {
    const q = Number(f[1]) / Number(f[2]);
    return Number.isFinite(q) ? q : NaN;
  }
  return DEC.test(t) ? Number(t) : NaN;
}

/** Whitespace/;-split tokens (brackets and unicode minus normalised). */
function rawTokens(text) {
  return String(text ?? "")
    .replace(/[−–]/g, "-")
    .replace(/[[\](){}]/g, " ")
    .split(/[\s;]+/)
    .filter(Boolean);
}

/** Read tokens; join: true merges thousands runs, false splits every comma. */
function read(tokens, join) {
  const out = [];
  for (const tok of tokens) {
    const parts = join && THOUSANDS.test(tok) ? [tok.replace(/,/g, "")] : tok.split(",");
    for (const p of parts) if (p && p !== "%" && p !== ".") out.push(toNumber(p));
  }
  return out;
}

/** All plausible readings, joined first. One reading when no token has a thousands-style comma. */
export function parseNumbersAll(text) {
  const tokens = rawTokens(text);
  const joined = read(tokens, true);
  if (!tokens.some((t) => THOUSANDS.test(t))) return [joined];
  return [joined, read(tokens, false)];
}

/** Free text -> numbers. Unicode minus, brackets, , ; space lists, a/b fractions, trailing % (kept as written) and sentence period. Thousands commas join (65,536); 0.6698,0.3302 stays two. Bad token gives NaN. */
export function parseNumbers(text) {
  return read(rawTokens(text), true);
}
