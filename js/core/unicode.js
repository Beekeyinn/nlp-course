// Unicode helpers, module 6 (preprocessing). Pure, DOM-free, no imports.
// Code point = one Unicode scalar; surrogate pairs stay whole.

// EXPORTS. VIRAMAS: Set<number>; Devanagari U+094D, Bengali 09CD, Gurmukhi 0A4D, Gujarati 0ACD, Odia 0B4D, Tamil 0BCD, Telugu 0C4D, Kannada 0CCD, Malayalam 0D4D.
// isVirama(ch) -> boolean; ch = one code point string; "" gives false.

// codePointKind(ch) -> "virama"|"mark"|"letter"|"digit"|"space"|"punct"|"other".
// Test order: VIRAMAS, \p{M}, \p{L}, \p{Nd}, \s, [\p{P}\p{S}], else other.

// utf8Length(cp) -> 1|2|3|4; UTF-8 byte length of code point number cp. Lone surrogate counts as U+FFFD (3).
// utf8Bytes(text) -> number[] of bytes 0..255; manual encoder, no TextEncoder. "न" (U+0928) -> [224, 164, 168].

// codePoints(text) -> [{ char, cp, hex, kind, bytes }], one per code point.
// hex = "U+" + upper-case hex, at least 4 digits; bytes = utf8Length(cp).

// graphemeFallback(text) -> string[]; rule-only grapheme clusters, teaching subset of UAX #29, not the full standard.
// Code point joins previous cluster if any holds: (1) \p{M}; (2) ZWJ U+200D or ZWNJ U+200C.

// (3) \p{L} after a virama (conjunct, Unicode 15.1 GB9c), or after ZWJ/ZWNJ that follows a virama.
// (4) \p{Extended_Pictographic} after ZWJ; (5) "\n" after "\r". Else new cluster; flags not joined.

// "नेपाल" -> ["ने","पा","ल"] (3). "सुन्दर" -> ["सु","न्द","र"] (3, conjunct kept whole).

// graphemeClusters(text, segmenter = null) -> string[]; segmenter = object with segment(text) iterable of { segment }
// (Intl.Segmenter, granularity "grapheme"), else graphemeFallback. Older engines split conjuncts (सुन्दर -> 4), so counts may differ.

// textUnits(text, segmenter = null) -> { words, codePoints, graphemes, graphemesRules, bytes }.
// words = whitespace-separated pieces; other counts span the whole string, spaces included; graphemes uses segmenter, graphemesRules always the fallback.

export const VIRAMAS = new Set([0x094d, 0x09cd, 0x0a4d, 0x0acd, 0x0b4d, 0x0bcd, 0x0c4d, 0x0ccd, 0x0d4d]);

const RE_MARK = /^\p{M}$/u;
const RE_LETTER = /^\p{L}$/u;
const RE_DIGIT = /^\p{Nd}$/u;
const RE_SPACE = /^\s$/u;
const RE_PUNCT = /^[\p{P}\p{S}]$/u;
const RE_PICT = /^\p{Extended_Pictographic}$/u;
const ZW = (ch) => ch === "‍" || ch === "‌";

export const isVirama = (ch) => Boolean(ch) && VIRAMAS.has(ch.codePointAt(0));

export function codePointKind(ch) {
  if (isVirama(ch)) return "virama";
  if (RE_MARK.test(ch)) return "mark";
  if (RE_LETTER.test(ch)) return "letter";
  if (RE_DIGIT.test(ch)) return "digit";
  if (RE_SPACE.test(ch)) return "space";
  if (RE_PUNCT.test(ch)) return "punct";
  return "other";
}

const fixCp = (cp) => (cp >= 0xd800 && cp <= 0xdfff ? 0xfffd : cp);

export function utf8Length(cp) {
  const c = fixCp(cp);
  return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
}

export function utf8Bytes(text) {
  const out = [];
  for (const ch of String(text)) {
    const c = fixCp(ch.codePointAt(0));
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return out;
}

export function codePoints(text) {
  return Array.from(String(text), (char) => {
    const cp = char.codePointAt(0);
    return { char, cp, hex: `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`, kind: codePointKind(char), bytes: utf8Length(cp) };
  });
}

export function graphemeFallback(text) {
  const out = [];
  let p1 = "";
  let p2 = "";
  for (const ch of String(text)) {
    const mark = RE_MARK.test(ch) || ZW(ch);
    const conjunct = RE_LETTER.test(ch) && (isVirama(p1) || (ZW(p1) && isVirama(p2)));
    const emoji = p1 === "‍" && RE_PICT.test(ch);
    const crlf = p1 === "\r" && ch === "\n";
    if (out.length && (mark || conjunct || emoji || crlf)) out[out.length - 1] += ch;
    else out.push(ch);
    p2 = p1;
    p1 = ch;
  }
  return out;
}

export function graphemeClusters(text, segmenter = null) {
  if (segmenter && typeof segmenter.segment === "function") return Array.from(segmenter.segment(String(text)), (s) => s.segment);
  return graphemeFallback(text);
}

export function textUnits(text, segmenter = null) {
  const t = String(text);
  return {
    words: t.split(/\s+/).filter(Boolean).length,
    codePoints: Array.from(t).length,
    graphemes: graphemeClusters(t, segmenter).length,
    graphemesRules: graphemeFallback(t).length,
    bytes: utf8Bytes(t).length,
  };
}
