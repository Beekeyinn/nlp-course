// 2.4.5 bind: raw ints/decimals top level, values.f 4-dp strings, values.s display text (tests skip strings).
// Core: embeddings.js charNgrams, ngramOverlap.
import { charNgrams, cosine, fastTextVector, ngramOverlap, ngramVector } from "../../../js/core/embeddings.js";
import { fmt } from "../../../js/ui/format.js";

// Unseen word, last See-it step. Copied from old ftFacts (DOM-tied, not importable).
const FRESH = "player";

// Piece vectors in the See-it have this many numbers (core hashes each piece to a fixed random vector).
const DIM = 2;

// Compute input: not the worked word.
const ALT = { word: "walking", n: 4 };

// Code points: core's cut unit.
const letters = (w) => Array.from(w).length;
const join = (xs) => xs.join(", ");

export function bind(subject) {
  const { words, n, nepali } = subject.data;
  const [word, word2, word3] = words;
  const cut = (w, size = n, boundary = true) => charNgrams(w, size, size, { boundary });

  const marked = cut(word);
  const plain = cut(word, n, false);
  const pieces2 = cut(word2);
  const whereMarked = cut(word3);
  const over = ngramOverlap(word, word2, n, n, { boundary: true });
  const overNe = ngramOverlap(nepali[0], nepali[1], n, n, { boundary: true });

  // Jaccard distractors divide by these.
  const a = new Set(marked).size;
  const b = new Set(pieces2).size;
  const shared = over.shared.length;

  // Piece "seen" = inside one of the data words.
  const known = new Set(words.flatMap((w) => cut(w)));
  const fresh = cut(FRESH);

  // See-it vectors: one per piece (core ngramVector), word vector = their sum (core fastTextVector).
  const vecOf = (w) => fastTextVector(w, DIM, { nMin: n, nMax: n, boundary: true });
  const freshVec = vecOf(FRESH);
  const ft = {
    dim: DIM,
    grams: marked,
    pieces: marked.map((g) => ngramVector(g, DIM)),
    vec: vecOf(word),
    vec2: vecOf(word2),
    fresh: { vec: freshVec, cos: cosine(freshVec, vecOf(word2)) },
  };

  const altLetters = letters(ALT.word);
  const alt = {
    letters: altLetters,
    chars: altLetters + 2,
    right: cut(ALT.word, ALT.n).length,
    plain: cut(ALT.word, ALT.n, false).length,
    oneSidedChars: altLetters + 1,
    oneSided: charNgrams(`<${ALT.word}`, ALT.n, ALT.n).length, // mistake: only the start marker
    perLetter: altLetters, // mistake: a window of one character
  };

  const raw = {
    n,
    len: letters(word),
    markedLen: letters(word) + 2,
    count: marked.length,
    plainCount: plain.length,
    wh: {
      letters: letters(word3),
      chars: letters(word3) + 2,
      count: whereMarked.length,
      plain: cut(word3, n, false).length,
      oneSidedChars: letters(word3) + 1,
      oneSided: charNgrams(`<${word3}`, n, n).length, // mistake: only the start marker
    },
    en: { shared, union: over.union, jaccard: over.jaccard, a, b, pairSum: a + b },
    ne: { shared: overNe.shared.length, union: overNe.union, jaccard: overNe.jaccard },
    jac: { longer: shared / Math.max(a, b), shorter: shared / Math.min(a, b), sum: shared / (a + b) },
    fresh: { count: fresh.length, known: fresh.filter((g) => known.has(g)).length },
    ft,
    alt,
    // Exam checker key: n-gram count of the third data word, markers on.
    whereCount: whereMarked.length,
  };

  // Non-integers only; integers print raw.
  const f = {
    en: { jaccard: fmt(raw.en.jaccard) },
    ne: { jaccard: fmt(raw.ne.jaccard) },
    jac: { longer: fmt(raw.jac.longer), shorter: fmt(raw.jac.shorter), sum: fmt(raw.jac.sum) },
    ft: { vec: ft.vec.map((x) => fmt(x)), fresh: { vec: ft.fresh.vec.map((x) => fmt(x)), cos: fmt(ft.fresh.cos) } },
  };

  const s = {
    word,
    word2,
    word3,
    marked: `<${word}>`,
    pieces: join(marked),
    plain: join(plain),
    pieces2: join(pieces2),
    shared: join(over.shared),
    whereMarked: join(whereMarked),
    whereWrapped: `<${word3}>`,
    first: marked[0],
    last: marked[marked.length - 1],
    fresh: FRESH,
    freshPieces: join(fresh),
    freshKnown: join(fresh.filter((g) => known.has(g))),
    freshNew: join(fresh.filter((g) => !known.has(g))),
    ne0: nepali[0],
    ne1: nepali[1],
  };

  // Ascending = why[] order: no markers, start only, both (right), per letter.
  const options = [alt.plain, alt.oneSided, alt.right, alt.perLetter];
  return { values: { ...raw, f, s }, compute: { input: { ...ALT }, labels: { word: "word", n: "piece size" }, options } };
}
