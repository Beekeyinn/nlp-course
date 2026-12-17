// 7.2.3 Devanagari tokenisation: bind values, content rules, exam checks, typed-literal guard, mutation kills.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { codePoints, textUnits } from "../../../js/core/preprocessing.js";
import { subject } from "../../../js/units/u7/text/u7-2-3.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u7-2-3.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";

const src = (rel) => readFileSync(join(process.cwd(), rel), "utf8");

// Closed forms, typed here, never read back from core or bind.
// "नेपाल सुन्दर देश हो": 4 words; 16 Devanagari code points + 3 spaces = 19; 9 clusters + 3 = 12; 48 + 3 bytes = 51.
const WORDS = 4;
const SPACES = 3;
const CP = 19;
const CL = 12;
const BYTES = 51;
const DEV_CP = 16;
const DEV_CL = 9;
const DEV_BYTES = 48;
const BPC = 3;
// [code points, clusters, bytes] for नेपाल, सुन्दर, नेपालको, देश, हो.
const PICK = [
  [5, 3, 15],
  [6, 3, 18],
  [7, 4, 21],
  [3, 2, 9],
  [2, 1, 6],
];
const NE_EN = 48;
const NE_BOTH = 4;
const EN_WORDS = 5;
const FERT_NE_EN = 12;
// Both-corpus sweep at merges 0, 10, 20, 30, 40, 50, 60.
const SWEEP_NE = [48, 22, 20, 12, 12, 4, 4];
const SWEEP_EN = [24, 22, 15, 15, 5, 5, 5];
// "मेरो देश नेपाल": 3 words, 14 code points, 2 spaces; 12 Devanagari code points = 36 bytes; + 2 spaces = 38.
const ALT = { words: 3, codePoints: 14, spaces: 2, devCodePoints: 12, devBytes: 36, bytes: 38, allThree: 42 };
// 3 stems, 2 suffixes: word-level 3 * (1 + 2) = 9; subword 3 + 2 = 5.
const VOCAB_WORD = 9;
const VOCAB_SUBWORD = 5;
const EX_COUNT = [4, 19, 12, 51];
const EX_WORDS = [6, 3, 18, 7, 4, 21];

const bound = bind(subject);
const { values, compute } = bound;
const { s: _s, f: _f, n: _n, ...raw } = values;

// Predicates shared by the content tests and the in-memory mutants.
const correctAtAnswer = (q) => q.why.every((w, j) => (j === q.answer ? /^Correct:/.test(w) : /^Not correct:/.test(w)));
const remember = (subj) => subj.theory.at(-1)?.label === "Remember";
const symbolsInFormula = (subj) =>
  subj.theory.filter((t) => t.formula).every((t) => t.symbols?.length > 0 && t.symbols.every((s) => t.formula.includes(s.sym.slice(1, -1))));
const marksAdd = (subj) =>
  subj.exam.every((p) => p.parts.reduce((n, x) => n + x.marks, 0) === Number(p.prompt.match(/\((\d+) marks\)/)?.[1]));

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("the sentence counts: 4 words, 19 code points, 12 clusters, 51 bytes, 3 spaces, 16 Devanagari code points", () => {
    expect(values.sent.words).toBe(WORDS);
    expect(values.sent.codePoints).toBe(CP);
    expect(values.sent.clusters).toBe(CL);
    expect(values.sent.bytes).toBe(BYTES);
    expect(values.spaces).toBe(SPACES);
    expect(values.devCodePoints).toBe(DEV_CP);
    expect(values.devClusters).toBe(DEV_CL);
    expect(values.devBytes).toBe(DEV_BYTES);
    expect(values.bytesPer).toBe(BPC);
  });

  it("each picker word counts as its closed form: नेपाल 5/3/15, सुन्दर 6/3/18, नेपालको 7/4/21, देश 3/2/9, हो 2/1/6", () => {
    expect(values.w.map((u) => [u.codePoints, u.clusters, u.bytes])).toEqual(PICK);
  });

  it("the picker cards agree with the counts: one card group per cluster, one card per code point", () => {
    values.w.forEach((u, i) => {
      expect(values.cards[i], u.text).toHaveLength(u.clusters);
      expect(values.cards[i].flat(), u.text).toHaveLength(u.codePoints);
    });
  });

  it("tokens: English-only 48 and 5, both-trained 4 and 5; the English sentence has 5 words", () => {
    expect(values.tok.neEn).toBe(NE_EN);
    expect(values.tok.neBoth).toBe(NE_BOTH);
    expect(values.tok.enEn).toBe(5);
    expect(values.tok.enBoth).toBe(5);
    expect(values.enWords).toBe(EN_WORDS);
  });

  it("the English-only tokenizer keeps every Devanagari byte as a token: 51 bytes minus 3 spaces is 48", () => {
    expect(values.sent.bytes - values.spaces).toBe(NE_EN);
    expect(values.tok.neEn).toBe(values.sent.bytes - values.spaces);
  });

  it("fertility: 48 / 4 = 12 for Nepali English-only, 4 / 4 = 1 both-trained, 5 / 5 = 1 for English", () => {
    expect(values.fert.neEn).toBeCloseTo(FERT_NE_EN, 12);
    expect(values.fert.neBoth).toBeCloseTo(1, 12);
    expect(values.fert.enEn).toBeCloseTo(1, 12);
    expect(values.fert.enBoth).toBeCloseTo(1, 12);
  });

  it("the both-corpus sweep matches the closed points, and ends on the worked counts", () => {
    const at = [0, 10, 20, 30, 40, 50, 60];
    expect(values.sweep.both.filter((r) => at.includes(r.merges)).map((r) => r.nepali)).toEqual(SWEEP_NE);
    expect(values.sweep.both.filter((r) => at.includes(r.merges)).map((r) => r.english)).toEqual(SWEEP_EN);
    expect(values.sweep.both).toHaveLength(61);
    expect(values.sweep.both[60].nepali).toBe(NE_BOTH);
  });

  it("English-only merges leave the Nepali sentence at 48 tokens at every merge count", () => {
    expect(values.sweep.en).toHaveLength(61);
    expect(values.sweep.en.every((r) => r.nepali === NE_EN)).toBe(true);
  });

  it("the slider bar maximum is 48", () => {
    expect(values.sweepMax).toBe(NE_EN);
  });

  it("the suffix vocabulary: 9 word-level forms against 5 subword entries; the forms start नेपाल, नेपालको, नेपालमा", () => {
    expect(values.vocab).toEqual({ stems: 3, suffixes: 2, word: VOCAB_WORD, subword: VOCAB_SUBWORD });
    expect(values.s.forms).toHaveLength(VOCAB_WORD);
    expect(values.s.forms.slice(0, 3)).toEqual(["नेपाल", "नेपालको", "नेपालमा"]);
  });

  it("the compute alternative: 3 words, 14 code points, 2 spaces, 12 Devanagari code points, 36 bytes, 38 bytes, 42 if spaces were 3 bytes", () => {
    expect(values.alt).toEqual({
      words: ALT.words,
      spaces: ALT.spaces,
      codePoints: ALT.codePoints,
      devCodePoints: ALT.devCodePoints,
      devBytes: ALT.devBytes,
      bytes: ALT.bytes,
      allThree: ALT.allThree,
    });
  });

  it("the NFC pair: U+0958 normalises to U+0915 then U+093C, as the bound sequence and as String.normalize", () => {
    expect(values.s.nfc.pre).toBe("क़");
    expect(values.s.nfc.preHex).toBe("U+0958");
    expect(values.s.nfc.hex).toEqual(["U+0915", "U+093C"]);
    expect(codePoints("क़".normalize("NFC")).map((c) => c.hex)).toEqual(values.s.nfc.hex);
  });

  it("the exam checker keys: [4, 19, 12, 51] and [6, 3, 18, 7, 4, 21]", () => {
    expect(values.exCount).toEqual(EX_COUNT);
    expect(values.exWords).toEqual(EX_WORDS);
  });

  it("every raw number is finite before any formatting (s, f and n hold strings)", () => {
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(100);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("the illustrative inputs come from data: a changed stem list changes the bound vocabulary", () => {
    const changed = structuredClone(subject);
    changed.data.stems = ["नेपाल", "देश"];
    const v = bind(changed).values;
    expect(v.vocab.stems).toBe(2);
    expect(v.vocab.word).toBe(2 * (1 + 2));
    expect(v.vocab.word).not.toBe(VOCAB_WORD);
  });
});

describe("bind(subject): display strings", () => {
  it("the printed integers are plain; fertility prints 12 and 1, and 5.5 at 10 merges", () => {
    expect(values.f.sent.words).toBe("4");
    expect(values.f.sent.bytes).toBe("51");
    expect(values.n.fert.neEn).toBe("12");
    expect(values.n.fert.neBoth).toBe("1");
    expect(values.n.sweep.both[10].fertNepali).toBe("5.5");
  });

  it("the printed strings hold no NaN, undefined, dash or infinity", () => {
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
    expect(JSON.stringify(values.n)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the sentence and the picker words are the authored strings", () => {
    expect(values.s.sentence).toBe("नेपाल सुन्दर देश हो");
    expect(values.s.words).toBe("नेपाल, सुन्दर, देश, हो");
    expect(values.s.picker).toEqual(["नेपाल", "सुन्दर", "नेपालको", "देश", "हो"]);
  });

  it("compute input is the alternative sentence; the four options are the keyed results in ascending order", () => {
    expect(compute.input).toEqual({ text: "मेरो देश नेपाल" });
    expect(compute.optionKeys).toEqual(["codePoints", "noSpaces", "right", "allThree"]);
    expect(compute.options).toEqual([14, 36, 38, 42]);
    expect(new Set(compute.options).size).toBe(4);
  });

  it("the correct compute option (38) appears once, at index 2, which is check[2].answer", () => {
    expect(compute.options.filter((n) => n === 38)).toHaveLength(1);
    expect(compute.options[subject.check[2].answer]).toBe(38);
    expect(subject.check[2].answer).toBe(2);
  });

  it("validateCompute reports no problems for the bound compute block", () => {
    expect(validateCompute(compute, subject.id)).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the registry loads { subject, bind } for u7-2-3 and wires its lazy figures", async () => {
    await expectRegistryWired("u7-2-3");
  });

  it("the check has five questions, one compute question at index 2, and the expected answers B D C A B", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, true, false, false]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 2, 0, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each question's Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => expect(correctAtAnswer(q), `check ${i}`).toBe(true));
  });

  it("the correct option is never more than 25% longer than the mean of the other three (length rule)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(lens[q.answer] / mean, `check ${i}: ${lens.join(",")}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question fills with the bound values; the compute question also needs its input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value/);
  });

  it("workItOut is a calc with eight steps, each with a label, a calc and a why", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(8);
    for (const st of subject.workItOut.steps) {
      expect(st.label, st.label).toMatch(/\S/);
      expect(st.calc, st.label).toMatch(/\S/);
      expect(st.why, st.label).toMatch(/\S/);
    }
  });

  it("seeIt has six captions, each a full sentence ending in a full stop", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the intuition text is at most 80 words, fills with no braces, and names the worked word's three counts", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("नेपाल has 5 code points, 3 clusters and 15 UTF-8 bytes.");
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex" || t.key === "sym") continue; // TeX braces, not placeholders
      expect(fill(t.s, valsForPath(t.path, subject, bound)), t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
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
    expect(maths).toBe(30); // two Theory formulas with their 16 + 4 symbols, and the eight step formulas; the prose has no inline maths
  });

  it("no raw TeX leaks into prose: outside $...$ no backslash, caret or underscore is left", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const plain = splitMath(fill(t.s, valsForPath(t.path, subject, bound)))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(/[\\^_]/);
      expect(t.s, t.path).not.toMatch(/\$\$/);
    }
  });

  it("no class-material, slide, lecture or exam wording appears anywhere in the subject", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("two theory items have a formula; the first one's only digits are the 3 of the byte count (twice) and the 1 of s = w - 1, and each has an In words line", () => {
    const formulas = subject.theory.filter((t) => t.formula);
    expect(formulas.map((t) => t.label)).toEqual(["Letters are several code points", "Suffixes and case markers"]);
    for (const f of formulas) expect(f.inWords).toMatch(/\S/);
    expect(formulas[0].formula.match(/\d/g)).toEqual(["3", "1", "3"]);
    expect(formulas[1].formula.match(/\d/g)).toEqual(["1"]); // the plus one of the bare stem
  });

  it("every formula has symbols; each symbol's TeX appears in its formula, and every symbol has a meaning", () => {
    expect(symbolsInFormula(subject)).toBe(true);
    for (const t of subject.theory.filter((x) => x.formula)) {
      for (const s of t.symbols) {
        expect(s.sym, t.label).toMatch(/^\$.+\$$/);
        expect(s.means, t.label).toMatch(/\S/);
      }
    }
  });

  it("the table shape: this subject owns no comparison table, so no theory item has a table field", () => {
    expect(subject.theory.every((t) => t.table === undefined)).toBe(true);
  });

  it("the last theory group is Remember, with five placeholder-free points, and it is the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(remember(subject)).toBe(true);
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{|\}\}/);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });
});

describe("exam shape and checks (7.2.3 only)", () => {
  it("exam is two problems; there is no trainer block (no Practise in this subject)", () => {
    expect(subject.exam).toHaveLength(2);
    expect(subject.trainer).toBeUndefined();
  });

  it("part marks add to the prompt's marks: 4 + 3 + 3 = 10, and 3 + 2 = 5", () => {
    expect(marksAdd(subject)).toBe(true);
    expect(subject.exam[0].parts.map((x) => x.marks)).toEqual([4, 3, 3]);
    expect(subject.exam[1].parts.map((x) => x.marks)).toEqual([3, 2]);
  });

  it("every part answer starts '1 mark:', carries one '1 mark:' per mark, and fills with no leftover braces", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        expect(pt.answer, pt.ask).toMatch(/^1 mark:/);
        expect((pt.answer.match(/1 mark:/g) ?? []).length, pt.ask).toBe(pt.marks);
        expect(fill(pt.answer, values)).not.toMatch(/\{\{|\}\}|undefined|NaN/);
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      }
    }
  });

  it("no exam answer keeps a 'Marks:' tail", () => {
    for (const p of subject.exam) for (const pt of p.parts) expect(pt.answer).not.toMatch(/Marks:/);
  });

  it("exactly two parts carry a checker: [0][0] expects exCount and [1][0] expects exWords", () => {
    const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: [i, j], pt })).filter((x) => x.pt.check));
    expect(checked.map((x) => x.at)).toEqual([
      [0, 0],
      [1, 0],
    ]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["exCount", "exWords"]);
    expect(checked[0].pt.check.steps.length).toBeGreaterThan(0);
    expect(fill(checked[1].pt.check.label, values)).toBe("सुन्दर: code points, clusters, bytes; then नेपालको: code points, clusters, bytes (6 numbers)");
  });

  it("the checkers accept the typed counts, reject one number off by one, and reject a swapped pair", () => {
    expect(checkAnswer("4, 19, 12, 51", values.exCount).ok).toBe(true);
    expect(checkAnswer("4, 19, 12, 50", values.exCount).ok).toBe(false);
    expect(checkAnswer("3, 4, 12, 51", values.exCount).ok).toBe(false);
    expect(checkAnswer("6, 3, 18, 7, 4, 21", values.exWords).ok).toBe(true);
    expect(checkAnswer("6, 3, 18, 7, 4, 22", values.exWords).ok).toBe(false);
  });

  it("the checker names the number that is off", () => {
    const r = checkAnswer("4, 19, 12, 50", values.exCount);
    expect(r.results.map((x) => x.ok)).toEqual([true, true, true, false]);
  });
});

describe("typed-literal guard (research section 9)", () => {
  // Each literal the prose prints, with the bound value it stands for.
  const LITERALS = [
    ["3", BPC],
    ["5", values.w[0].codePoints],
    ["15", values.w[0].bytes],
    ["6", values.w[1].codePoints],
    ["18", values.w[1].bytes],
    ["7", values.w[2].codePoints],
    ["21", values.w[2].bytes],
    ["4", values.w[2].clusters],
    ["48", NE_EN],
    ["12", FERT_NE_EN],
    ["60", values.merges.bothMerges],
    ["5", EN_WORDS],
    ["1", values.fert.enEn],
    ["1", (values.sent.bytes - values.devBytes) / values.spaces], // a space is one byte
  ];

  // Prose with placeholders, maths, U+ code labels, exam marks and "1 mark:" leads removed.
  const PROSE = texts(subject)
    .filter((t) => t.path !== "s.id" && t.key !== "formula" && t.key !== "tex")
    .map((t) =>
      t.s
        .replace(/\{\{[^}]*\}\}/g, "#")
        .replace(/\$[^$]*\$/g, " ")
        .replace(/U\+[0-9A-F]{4}/g, " ")
        .replace(/UTF-8/g, "UTF")
        .replace(/\(\d+ marks\)/g, " ")
        .replace(/1 mark:/g, " "),
    )
    .join("\n");

  it("every typed literal equals its bound value at the digits it prints", () => {
    for (const [lit, bound] of LITERALS) {
      expect(String(bound), lit).toBe(lit);
      expect(PROSE.includes(lit), `${lit} is listed but not in the prose`).toBe(true);
    }
  });

  it("every number in the cleaned prose is a listed literal (no unknown or stale number)", () => {
    const found = [...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);
    const known = new Set(LITERALS.map((r) => r[0]));
    expect([...new Set(found)].filter((x) => !known.has(x)), "unknown literals").toEqual([]);
  });

  it("the Unicode code points the prose names are the ones codePoints reports", () => {
    for (const [ch, hex] of [
      ["्", "U+094D"], // virama
      ["।", "U+0964"], // danda
      ["०", "U+0966"], // Devanagari zero
      ["९", "U+096F"], // Devanagari nine
      ["़", "U+093C"], // nukta
    ]) {
      expect(codePoints(ch)[0].hex).toBe(hex);
    }
    // The code labels stay in the authored text (the prose filter above strips them).
    const authored = JSON.stringify(subject);
    for (const hex of ["U+094D", "U+0958", "U+0964", "U+0966", "U+096F", "U+093C"]) expect(authored, hex).toContain(hex);
  });

  it("the sentence counts agree with the text module's own counter on the same sentence", () => {
    const u = textUnits(subject.data.sentence);
    expect([u.words, u.codePoints, u.graphemesRules, u.bytes]).toEqual([WORDS, CP, CL, BYTES]);
  });
});

describe("illustrative data and wiring", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u7-2-3.js")).not.toMatch(/units\/u7\/text/);
  });
});

// Mutants: applied in memory to a copy of the subject or the bind inputs. Each must trip a named guard.
// Product files are not edited.
describe("mutation kills (in-memory)", () => {
  it("M1 bytes per code point 3 -> 4: bind rejects the sentence, because its bytes no longer rebuild the UTF-8 count", () => {
    const m = structuredClone(subject);
    m.data.bytesPerCodePoint = 4;
    expect(() => bind(m)).toThrow(/rebuild the sentence counts/);
  });

  it("M2 both-trained merges 60 -> 30: the bound both-trained count leaves 4", () => {
    const m = structuredClone(subject);
    m.data.toyBpe.bothMerges = 30;
    expect(bind(m).values.tok.neBoth).not.toBe(NE_BOTH);
  });

  it("M3 picker reordered so सुन्दर is not word 1: bind rejects it as not the exam words", () => {
    const m = structuredClone(subject);
    m.data.picker = ["नेपाल", "देश", "नेपालको", "सुन्दर", "हो"];
    expect(() => bind(m)).toThrow(/picker words 1 and 2/);
  });

  it("M4 stems cut to two: the bound word-level and subword counts change from 9 and 5", () => {
    const m = structuredClone(subject);
    m.data.stems = ["नेपाल", "देश"];
    const v = bind(m).values;
    expect(v.vocab.word).not.toBe(VOCAB_WORD);
    expect(v.vocab.subword).not.toBe(VOCAB_SUBWORD);
  });

  it("M5 sentence cut to three words: bind rejects it, because the word counts no longer rebuild the sentence", () => {
    const m = structuredClone(subject);
    m.data.sentence = "नेपाल सुन्दर देश";
    expect(() => bind(m)).toThrow(/rebuild the sentence counts/);
  });

  it("M6 correct check answer moved off its Correct entry: the Correct-at-answer rule fails", () => {
    const q = structuredClone(subject.check[2]);
    q.answer = 1;
    expect(correctAtAnswer(q)).toBe(false);
  });

  it("M7 Remember moved to the front: the last-group rule fails", () => {
    const m = structuredClone(subject);
    const [rem] = m.theory.splice(m.theory.length - 1, 1);
    m.theory.unshift(rem);
    expect(remember(m)).toBe(false);
  });

  it("M8 a formula symbol's TeX dropped from its formula: the symbol-in-formula rule fails", () => {
    const m = structuredClone(subject);
    m.theory[0].formula = m.theory[0].formula.replace("\\#\\text{words}", "\\text{words}");
    expect(symbolsInFormula(m)).toBe(false);
  });

  it("M9 exam part marks changed so they stop adding to the prompt's 5: the marks-add rule fails", () => {
    const m = structuredClone(subject);
    m.exam[1].parts[1].marks = 3;
    expect(marksAdd(m)).toBe(false);
  });
});
