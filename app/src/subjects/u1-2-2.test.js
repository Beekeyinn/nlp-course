// 1.2.2 byte-pair encoding: binding values re-derived by a plain reference BPE (not js/core), content rules, exam checks and the typed-literal guard.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { DEFAULT_EN, DEFAULT_NE, EN_TRAIN, NE_TRAIN } from "../../../js/shared/preprocessing-data.js";
import { subject } from "../../../js/units/u1/text/u1-2-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u1-2-2.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

// ---- Reference BPE: plain JS, first-occurrence tie rule, no js/core import. ----
const CORPUS = "low*5 lower*2 newest*6 widest*3";
const NEW_WORD = "lowest";
const ALT_CORPUS = "hug*10 pug*5 pun*12 bun*4 hugs*5";
const TOY_MERGES = 30;
const END = "</w>";

const parse = (text) =>
  text
    .trim()
    .split(/\s+/)
    .map((t) => {
      const [word, c] = t.split("*");
      return { word, count: Number(c) };
    });
// Repeated whitespace tokens merge into one entry, first-appearance order (for the toy corpus).
const tokenCounts = (text) => {
  const m = new Map();
  for (const t of text.trim().split(/\s+/)) m.set(t, (m.get(t) ?? 0) + 1);
  return [...m].map(([word, count]) => ({ word, count }));
};
const charWords = (list) => list.map(({ word, count }) => ({ word, count, symbols: [...word, END] }));
const bytesOfWord = (w) => [...new TextEncoder().encode(w)].map((b) => b.toString(16).padStart(2, "0"));

const pk = (a, b) => `${a}\u0001${b}`;
function refPairs(ws) {
  const order = [];
  const cnt = new Map();
  for (const w of ws) {
    for (let i = 0; i + 1 < w.symbols.length; i += 1) {
      const k = pk(w.symbols[i], w.symbols[i + 1]);
      if (!cnt.has(k)) {
        cnt.set(k, 0);
        order.push([w.symbols[i], w.symbols[i + 1]]);
      }
      cnt.set(k, cnt.get(k) + w.count);
    }
  }
  return order.map((pair) => ({ pair, count: cnt.get(pk(pair[0], pair[1])) }));
}
// Array.sort is stable: equal counts keep first-occurrence order.
const ranked = (ws) => refPairs(ws).sort((x, y) => y.count - x.count);
function refMerge(symbols, [a, b]) {
  const out = [];
  for (let i = 0; i < symbols.length; i += 1) {
    if (i + 1 < symbols.length && symbols[i] === a && symbols[i + 1] === b) {
      out.push(a + b);
      i += 1;
    } else out.push(symbols[i]);
  }
  return out;
}
// Returns the merges in order and the corpus after each merge (index 0 = after merge 1).
function refTrain(ws, n) {
  let cur = ws.map((w) => ({ ...w, symbols: [...w.symbols] }));
  const merges = [];
  const after = [];
  for (let s = 0; s < n; s += 1) {
    const ps = ranked(cur);
    if (!ps.length) break;
    const best = ps[0];
    cur = cur.map((w) => ({ ...w, symbols: refMerge(w.symbols, best.pair) }));
    merges.push({ pair: best.pair, count: best.count, symbol: best.pair[0] + best.pair[1] });
    after.push(cur);
  }
  return { merges, after, final: cur };
}
// Char-level encoding of a new word: split with the end marker, then replay the merges in order.
const encode = (word, merges) => merges.reduce((syms, m) => refMerge(syms, m.pair), [...word, END]);
// Byte-level encoding for the toy tokenizer (no end marker).
const toyEncode = (word, merges) => merges.reduce((syms, m) => refMerge(syms, m.pair), bytesOfWord(word));
const symbolsIn = (ws) => ws.reduce((t, w) => t + w.count * w.symbols.length, 0);
const nameOf = (pair) => pair.join("+");
const rowOf = (w) => w.symbols.join(" ");

// Plain-JS expectations for every bound value below.
const start = charWords(parse(CORPUS));
const startWords = parse(CORPUS);
const pairsStart = ranked(start);
const tieTop = pairsStart[0].count;
const tied = pairsStart.filter((p) => p.count === tieTop);
const run = refTrain(start, 5);
const full = refTrain(start, 500);
const enToy = refTrain(tokenCounts(EN_TRAIN.join(" ")).map(({ word, count }) => ({ count, symbols: bytesOfWord(word) })), TOY_MERGES);
const bothWords = tokenCounts([...EN_TRAIN, ...NE_TRAIN].join(" ")).map(({ word, count }) => ({ count, symbols: bytesOfWord(word) }));
const bothToy = refTrain(bothWords, TOY_MERGES);
const toyCount = (text, merges) =>
  text
    .trim()
    .split(/\s+/)
    .reduce((n, w) => n + toyEncode(w, merges).length, 0);
const neCodePoints = [...DEFAULT_NE.replace(/\s+/g, "")];
const neBytes = new TextEncoder().encode(DEFAULT_NE.replace(/\s+/g, "")).length;
const enBytes = new TextEncoder().encode(DEFAULT_EN.replace(/\s+/g, "")).length;
const altWords = charWords(parse(ALT_CORPUS));
const altRanked = ranked(altWords);
const altTop = altRanked[0];
const altHolding = altWords.filter((w) => w.symbols.some((s, i) => s === altTop.pair[0] && w.symbols[i + 1] === altTop.pair[1]));
const altLetter = altTop.pair[0];
const altLetterTotal = altWords.reduce((t, w) => t + w.count * w.symbols.filter((s) => s === altLetter).length, 0);

const { values, compute } = bind(subject);
const ALT = { corpus: ALT_CORPUS };

describe("bind(subject): values re-derived by the reference BPE", () => {
  it("corpus counts, distinct words and word tokens", () => {
    expect(values.wordCounts).toEqual(startWords.map((w) => w.count));
    expect(values.wordCounts).toEqual([5, 2, 6, 3]);
    expect(values.distinctWords).toBe(4);
    expect(values.wordTokens).toBe(16);
  });

  it("symbols: 11 base symbols (end marker included), 95 in the corpus, 86 after one merge, 54 after five", () => {
    const base = new Set(start.flatMap((w) => w.symbols)).size;
    expect(values.baseSymbols).toBe(base);
    expect(values.baseSymbols).toBe(11);
    expect(values.symbolsStart).toBe(symbolsIn(start));
    expect(values.symbolsStart).toBe(95);
    expect(values.symbolsAfter1).toBe(symbolsIn(run.after[0]));
    expect(values.symbolsAfter1).toBe(86);
    expect(values.symbolsEnd).toBe(symbolsIn(run.final));
    expect(values.symbolsEnd).toBe(54);
  });

  it("pair table: 14 pair types, top five counts 9, 9, 9, 8, 7, and the tie is 3 pairs at 9", () => {
    expect(values.pairTypes).toBe(refPairs(start).length);
    expect(values.pairTypes).toBe(14);
    expect(values.top).toEqual(pairsStart.slice(0, 5).map((p) => p.count));
    expect(values.top).toEqual([9, 9, 9, 8, 7]);
    expect(values.tieTop).toBe(tieTop);
    expect(values.tieCount).toBe(tied.length);
    expect(values.tieCount).toBe(3);
    expect(values.tieTop).toBe(9);
  });

  it("merges: five merges with counts 9, 9, 9, 7, 7; vocabulary 11 + 5 = 16; encoded lowest has 2 tokens", () => {
    expect(values.mergeCount).toBe(run.merges.length);
    expect(values.mergeCount).toBe(5);
    expect(values.mergeCounts).toEqual(run.merges.map((m) => m.count));
    expect(values.mergeCounts).toEqual([9, 9, 9, 7, 7]);
    expect(values.vocab1).toBe(values.baseSymbols + 1);
    expect(values.vocab).toBe(values.baseSymbols + run.merges.length);
    expect(values.vocab).toBe(16);
    expect(values.encodedCount).toBe(encode(NEW_WORD, run.merges).length);
    expect(values.encodedCount).toBe(2);
  });

  it("the full run on this corpus has 15 merges (the Intuition slider maximum), and no pair is left after it", () => {
    expect(full.merges).toHaveLength(15);
    expect(ranked(full.final)).toEqual([]);
  });

  it("xyz is four symbols: three letters and the end marker", () => {
    expect(values.xyzSymbols).toBe([...["x", "y", "z"], END].length);
    expect(values.xyzSymbols).toBe(4);
  });

  it("exam checker keys: first three merge counts and the vocabulary plus the encoded token count", () => {
    expect(values.bpeCounts3).toEqual(run.merges.slice(0, 3).map((m) => m.count));
    expect(values.bpeCounts3).toEqual([9, 9, 9]);
    expect(values.bpeVocabTokens).toEqual([16, 2]);
  });

  it("Nepali numbers: 3 bytes per Devanagari code point, 48 bytes, 24 for the English twin", () => {
    const perCp = neCodePoints.map((c) => new TextEncoder().encode(c).length);
    expect(new Set(perCp)).toEqual(new Set([3]));
    expect(values.bytesPer).toBe(3);
    expect(values.neBytes).toBe(neBytes);
    expect(values.neBytes).toBe(48);
    expect(values.enBytes).toBe(enBytes);
    expect(values.enBytes).toBe(24);
  });

  it("toy byte-level tokenizer: 30 merges from 6 sentences; 48 / 5 / 12 tokens; 48 equals the byte count (no Devanagari merges)", () => {
    expect(values.toyMerges).toBe(TOY_MERGES);
    expect(values.toySentences).toBe(EN_TRAIN.length);
    expect(values.toySentences).toBe(6);
    expect(enToy.merges).toHaveLength(TOY_MERGES);
    expect(values.neToy).toBe(toyCount(DEFAULT_NE, enToy.merges));
    expect(values.enToy).toBe(toyCount(DEFAULT_EN, enToy.merges));
    expect(values.neMixed).toBe(toyCount(DEFAULT_NE, bothToy.merges));
    expect([values.neToy, values.enToy, values.neMixed]).toEqual([48, 5, 12]);
    expect(values.neToy).toBe(neBytes);
  });

  it("compute example: top pair 20, runner-up 17, unweighted 3, letter total 36, parts 10 + 5 + 5", () => {
    expect(values.alt.top).toBe(altTop.count);
    expect(values.alt.second).toBe(altRanked[1].count);
    expect(values.alt.unweighted).toBe(altHolding.length);
    expect(values.alt.letter).toBe(altLetterTotal);
    expect(values.alt.parts).toEqual(altHolding.map((w) => w.count));
    expect([values.alt.top, values.alt.second, values.alt.unweighted, values.alt.letter]).toEqual([20, 17, 3, 36]);
    expect(values.alt.parts).toEqual([10, 5, 5]);
  });

  it("every raw leaf is finite; the only strings live under values.s and values.alt is numeric", () => {
    const nums = rawLeaves(values);
    expect(nums.length).toBeGreaterThan(40);
    for (const n of nums) expect(Number.isFinite(n)).toBe(true);
    expect(values.f).toBeUndefined(); // every number here is an integer: no formatted namespace
    expect(strLeaves(values.s).length).toBeGreaterThan(20);
  });
});

describe("bind(subject): display strings", () => {
  it("pair names, tie list, merge names and symbols, merge list", () => {
    expect(values.s.corpus).toBe(CORPUS);
    expect(values.s.newWord).toBe(NEW_WORD);
    expect(values.s.split).toEqual(start.map(rowOf));
    expect(values.s.split).toEqual(["l o w </w>", "l o w e r </w>", "n e w e s t </w>", "w i d e s t </w>"]);
    expect(values.s.pair).toEqual(pairsStart.slice(0, 5).map((p) => nameOf(p.pair)));
    expect(values.s.pair).toEqual(["e+s", "s+t", "t+</w>", "w+e", "l+o"]);
    expect(values.s.tied).toBe("e+s, s+t, t+</w>");
    expect(values.s.tied).toBe(tied.map((p) => nameOf(p.pair)).join(", "));
    expect(values.s.merge).toEqual(run.merges.map((m) => nameOf(m.pair)));
    expect(values.s.merge).toEqual(["e+s", "es+t", "est+</w>", "l+o", "lo+w"]);
    expect(values.s.mergeSymbol).toEqual(run.merges.map((m) => m.symbol));
    expect(values.s.mergeSymbol).toEqual(["es", "est", "est</w>", "lo", "low"]);
    expect(values.s.mergeList).toBe("e+s (9), es+t (9), est+</w> (9), l+o (7), lo+w (7)");
    expect(values.s.after1).toEqual(run.after[0].map(rowOf));
    expect(values.s.after1[2]).toBe("n e w es t </w>");
  });

  it("replay: six stages of lowest, from the split letters to the final encoding", () => {
    const stages = Array.from({ length: run.merges.length + 1 }, (_, j) => encode(NEW_WORD, run.merges.slice(0, j)).join(" "));
    expect(values.s.replay).toEqual(stages);
    expect(values.s.replay[0]).toBe("l o w e s t </w>");
    expect(values.s.replay[5]).toBe("low est</w>");
    expect(values.s.encoded).toBe("low est</w>");
  });

  it("compute strings: pair names, runner-up pair, the words holding the top pair, and the letter", () => {
    expect(values.s.alt).toEqual({ pair: "u+g", secondPair: "p+u", words: "hug, pug, hugs", letter: "u" });
    expect(values.s.alt.pair).toBe(nameOf(altTop.pair));
    expect(values.s.alt.secondPair).toBe(nameOf(altRanked[1].pair));
    expect(values.s.alt.words).toBe(altHolding.map((w) => w.word).join(", "));
    expect(values.s.alt.words).toBe("hug, pug, hugs");
  });

  it("the compute input is the alternative corpus, and the four options are the right count and three slips, ascending", () => {
    expect(compute.input).toEqual(ALT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const expected = [altHolding.length, altRanked[1].count, altTop.count, altLetterTotal].sort((a, b) => a - b);
    expect(compute.options).toEqual(expected);
    expect(compute.options).toEqual([3, 17, 20, 36]);
  });

  it("compute options are distinct, the right value appears once and sits at check[4].answer", () => {
    const want = altTop.count;
    expect(new Set(compute.options).size).toBe(4);
    expect(compute.options.filter((n) => n === want)).toHaveLength(1);
    expect(compute.options.indexOf(want)).toBe(subject.check[4].answer);
    expect(subject.check[4].answer).toBe(2);
  });
});

describe("content rules", () => {
  it("validateSubject reports no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
  });

  it("validateLegacy reports no problems for the theory beats", () => {
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([3, 2, 0, 1, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      for (const o of q.options) expect(String(o)).not.toMatch(/all of the above/i);
    }
  });

  it("non-compute options: the correct one is never the strictly longest by more than 25% over the longest distractor", () => {
    subject.check.forEach((q, i) => {
      if (q.compute) return;
      const len = q.options.map((o, j) => fill(o, values).length);
      const others = len.filter((_, j) => j !== q.answer);
      expect(len[q.answer], `check ${i}: ${len.join("/")}`).toBeLessThanOrEqual(1.25 * Math.max(...others));
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.corpus\}\}/);
  });

  it("the compute explanation uses the alternative corpus numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[0], vals)).toContain("3 counts the words hug, pug, hugs once each");
    expect(fill(subject.check[4].why[1], vals)).toContain("17 is the count of the runner-up pair p+u");
    expect(fill(subject.check[4].why[2], vals)).toContain("u+g sits in hug, pug, hugs, so 10 + 5 + 5 = 20");
    expect(fill(subject.check[4].why[3], vals)).toContain("the letter u occurs 36 times");
  });

  it("check question 4: the correct option (index 1) names the end-marker merge, which the reference produces", () => {
    expect(subject.check[3].answer).toBe(1);
    expect(fill(subject.check[3].why[1], values)).toContain("est</w>");
    expect(run.merges[2].symbol).toBe("est</w>");
    expect(run.merges[2].pair).toEqual(["est", "</w>"]);
  });

  it("seeIt has ten captions, workItOut has five steps and the calc kind", () => {
    expect(subject.seeIt.steps).toHaveLength(10);
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("the exam has one item with four parts marked 3 + 2 + 3 + 2 = 10, and the two numeric parts carry checks", () => {
    const item = subject.exam[0];
    expect(item.parts.map((p) => p.marks)).toEqual([3, 2, 3, 2]);
    expect(item.parts.reduce((t, p) => t + p.marks, 0)).toBe(10);
    expect(item.parts[2].check.expectedKey).toBe("bpeCounts3");
    expect(item.parts[3].check.expectedKey).toBe("bpeVocabTokens");
    expect(item.parts[0].check).toBeUndefined();
    expect(item.parts[1].check).toBeUndefined();
  });

  it("the trainer has five parts marked 2 + 2 + 3 + 2 + 1 = 10 and four mistakes", () => {
    expect(subject.trainer.parts.map((p) => p.marks)).toEqual([2, 2, 3, 2, 1]);
    expect(subject.trainer.parts.reduce((t, p) => t + p.marks, 0)).toBe(subject.trainer.marks);
    expect(subject.trainer.marks).toBe(10);
    expect(subject.trainer.mistakes).toHaveLength(4);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThanOrEqual(80); // 80 filled strings outside check (text, steps, captions, exam, trainer)
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      if (t.key === "formula" || t.key === "tex") {
        expect(() => render(fill(t.s, vals), true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBe(5 + symbolCount(subject)); // theory formula and trainer TeX, plus three step formulas; the prose carries no inline $...$ in this subject
  });

  it("forbidden wording: no slide, class-material or sample-exam reference, and no raw TeX outside rendered maths, in any visible string", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
      expect(out.replace(/\$[^$]*\$/g, " M "), t.path).not.toMatch(RAW_TEX);
    }
  });
});

describe("exam checks", () => {
  // Expected keys per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["2", "bpeCounts3"],
    ["3", "bpeVocabTokens"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the two numeric parts carry the expected keys, default tolerance", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => `0.${at}`));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed answers pass: 9, 9, 9 and 16, 2; a wrong count and a swapped order fail", () => {
    expect(checkAnswer("9, 9, 9", flat(values.bpeCounts3)).ok).toBe(true);
    expect(checkAnswer("16, 2", flat(values.bpeVocabTokens)).ok).toBe(true);
    expect(checkAnswer("9, 9, 7", flat(values.bpeCounts3)).ok).toBe(false);
    expect(checkAnswer("2, 16", flat(values.bpeVocabTokens)).ok).toBe(false);
    expect(checkAnswer("9, 9", flat(values.bpeCounts3))).toMatchObject({ ok: false, error: "Expected 3 numbers, got 2." });
  });

  it("the check steps fill with the real numbers", () => {
    const steps = subject.exam[0].parts[3].check.steps;
    expect(fill(steps[0], values)).toBe("The vocabulary is the starting symbols plus one new symbol per merge: 11 + 5.");
    expect(fill(steps[1], values)).toBe("Replay the merges on the letters of lowest in learned order, then count the pieces left.");
  });
});

// Every typed multi-digit or decimal number in the prose, with the bound value it must match. Single digits named below.
const TYPED = [
  ["9", ["tieTop"]],
  ["3", ["tieCount"]],
  ["4", ["xyzSymbols"]],
];
const PROSE_MARKS = 10; // "(10 marks)" in the exam prompt and "10 marks" in the trainer: the parts total, checked below

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for", () => {
    for (const [lit, paths] of TYPED) {
      const ok = paths.some((p) => String(at(values, p)) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p)).join("/")}`).toBe(true);
    }
  });

  it("theory pitfall 0 keeps its typed tie claim: 3 pairs tie at 9, named as e+s, s+t, t+</w>", () => {
    const pitfall = subject.theory[0].pitfalls[0].text;
    expect(pitfall).toContain("3 pairs tie at 9 (e+s, s+t, t+</w>)");
    expect(String(values.tieCount)).toBe("3");
    expect(String(values.tieTop)).toBe("9");
  });

  it("theory pitfall 1 keeps its typed claim: xyz is 4 separate symbols", () => {
    expect(subject.theory[1].pitfalls[0].text).toContain("xyz is 4 separate symbols");
    expect(String(values.xyzSymbols)).toBe("4");
  });

  it("every multi-digit or decimal number typed in the prose is in the table, or is the marks total", () => {
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.-])\d{2,}(?:\.\d+)?|(?<![\w.-])\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const known = new Set([String(PROSE_MARKS)]);
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
    expect(found.has("10")).toBe(true);
  });

  it("the marks total in prose equals the exam and trainer marks", () => {
    expect(subject.exam[0].prompt).toContain("(10 marks)");
    expect(subject.exam[0].parts.reduce((t, p) => t + p.marks, 0)).toBe(PROSE_MARKS);
    expect(subject.trainer.marks).toBe(PROSE_MARKS);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("no sentence claims a tolerance or a rounding gap (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });

  it("the Nepali sentence and its English twin appear as values, not typed digits: 48 and 24 bytes come from placeholders", () => {
    const exam = subject.exam[0].parts[1].answer;
    expect(exam).toContain("{{neBytes}}");
    expect(exam).toContain("{{enBytes}}");
    expect(exam).toContain("{{bytesPer}}");
    expect(joined).not.toMatch(/\b48\b|\b24\b/);
  });
});

describe("wiring rules", () => {
  it("the text module is plain data with no imports", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "js/units/u1/text/u1-2-2.js"), "utf8");
    expect(body).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u1-2-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u1-2-2");
  });
});

describe("compute strip labels", () => {
  it("labels cover every compute input key with short plain words", () => {
    const { compute: c } = bind(subject);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    for (const v of Object.values(c.labels)) {
      expect(v).toMatch(/^[a-z]+( [a-z]+){0,3}$/i);
      expect(v).toBe(v.trim());
    }
  });
});
