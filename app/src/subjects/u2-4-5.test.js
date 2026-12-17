// 2.4.5 FastText bind: values re-derived from js/core (charNgrams, ngramOverlap) and a plain reference, content rules, check, forbidden wording, typed-literal guard.
// Exam restored: 5 marks, one numeric check (whereCount). No trainer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { charNgrams, cosine, fastTextVector, ngramOverlap, ngramVector } from "../../../js/core/embeddings.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-4-5.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { RAW_TEX, EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-4-5.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Plain reference: code points, boundary markers, windows; no core imports.
const cps = (s) => Array.from(s);
const refGrams = (w, n, boundary = true) => {
  const c = boundary ? ["<", ...cps(w), ">"] : cps(w);
  const out = [];
  for (let i = 0; i + n <= c.length; i++) out.push(c.slice(i, i + n).join(""));
  return out;
};
const refSet = (xs) => new Set(xs);

const bound = bind(subject);
const { values, compute } = bound;
const ALT_WORD = "walking";
const ALT_N = 4;

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

// Reference numbers, computed here (not copied from the writer's report).
const WORDS = ["playing", "played", "where"];
const N = 3;
const ref = (() => {
  const [w1, w2, w3] = WORDS;
  const m1 = refGrams(w1, N);
  const m2 = refGrams(w2, N);
  const m3 = refGrams(w3, N);
  const plain1 = refGrams(w1, N, false);
  const s1 = refSet(m1);
  const s2 = refSet(m2);
  const sharedSet = [...s1].filter((g) => s2.has(g));
  const unionSet = new Set([...s1, ...s2]);
  const n1 = refGrams("नेपाल", N);
  const n2 = refGrams("नेपालमा", N);
  const ns1 = refSet(n1);
  const ns2 = refSet(n2);
  const nShared = [...ns1].filter((g) => ns2.has(g));
  const nUnion = new Set([...ns1, ...ns2]);
  const known = refSet([...m1, ...m2, ...m3]);
  const fresh = refGrams("player", N);
  const altM = refGrams(ALT_WORD, ALT_N);
  return { m1, m2, m3, plain1, sharedSet, unionSet, nShared, nUnion, fresh, known, altM, s1, s2 };
})();

describe("bind(subject): raw values re-derived from the core", () => {
  it("calling bind with no subject throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(30);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("the worked word: n 3, 7 letters, 9 marked characters, 7 marked pieces, 5 without markers", () => {
    expect(values.n).toBe(N);
    expect(values.len).toBe(7);
    expect(values.markedLen).toBe(9);
    expect(values.count).toBe(ref.m1.length);
    expect(values.count).toBe(7);
    expect(values.plainCount).toBe(ref.plain1.length);
    expect(values.plainCount).toBe(5);
    expect(values.count).toBe(values.markedLen - N + 1);
  });

  it("where: 5 letters, 7 marked characters, 5 pieces, 3 plain, 6 one-sided characters, 4 one-sided pieces", () => {
    expect(values.wh).toEqual({ letters: 5, chars: 7, count: 5, plain: 3, oneSidedChars: 6, oneSided: 4 });
    expect(values.wh.count).toBe(refGrams("where", N).length);
    expect(values.wh.plain).toBe(refGrams("where", N, false).length);
    expect(values.wh.oneSided).toBe(refGrams("<where", N, false).length);
  });

  it("playing and played: 3 shared, 10 distinct, Jaccard 0.3, piece counts 7 and 6, sum 13", () => {
    expect(values.en.shared).toBe(ref.sharedSet.length);
    expect(values.en.union).toBe(ref.unionSet.size);
    expect(values.en).toMatchObject({ shared: 3, union: 10, a: 7, b: 6, pairSum: 13 });
    expect(values.en.jaccard).toBeCloseTo(3 / 10, 12);
    expect(values.en.jaccard).toBeCloseTo(ref.sharedSet.length / ref.unionSet.size, 12);
  });

  it("Nepali code-point pair: 4 shared, 8 distinct, Jaccard 0.5", () => {
    expect(values.ne.shared).toBe(ref.nShared.length);
    expect(values.ne.union).toBe(ref.nUnion.size);
    expect(values.ne).toMatchObject({ shared: 4, union: 8 });
    expect(values.ne.jaccard).toBeCloseTo(0.5, 12);
  });

  it("the three Jaccard distractors: longer 3/7, shorter 3/6, sum 3/13", () => {
    expect(values.jac.longer).toBeCloseTo(3 / 7, 12);
    expect(values.jac.shorter).toBeCloseTo(3 / 6, 12);
    expect(values.jac.sum).toBeCloseTo(3 / 13, 12);
  });

  it("the unseen word player: 6 pieces, 4 already seen in the three data words", () => {
    expect(values.fresh.count).toBe(ref.fresh.length);
    expect(values.fresh.count).toBe(6);
    expect(values.fresh.known).toBe(ref.fresh.filter((g) => ref.known.has(g)).length);
    expect(values.fresh.known).toBe(4);
  });

  it("compute example walking, n 4: 7 letters, 9 characters, 6 right, 4 plain, 8 one-sided chars, 5 one-sided, 7 per letter", () => {
    expect(values.alt).toEqual({ letters: 7, chars: 9, right: 6, plain: 4, oneSidedChars: 8, oneSided: 5, perLetter: 7 });
    expect(values.alt.right).toBe(refGrams(ALT_WORD, ALT_N).length);
    expect(values.alt.plain).toBe(refGrams(ALT_WORD, ALT_N, false).length);
    expect(values.alt.oneSided).toBe(refGrams(`<${ALT_WORD}`, ALT_N, false).length);
  });

  it("the core overlap agrees with the plain reference on the English pair", () => {
    const o = ngramOverlap("playing", "played", 3, 3, { boundary: true });
    expect(o.shared.length).toBe(ref.sharedSet.length);
    expect(o.union).toBe(ref.unionSet.size);
    expect(charNgrams("playing", 3, 3, { boundary: true })).toEqual(ref.m1);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the three overlap fractions", () => {
    expect(values.f.en.jaccard).toBe("0.3000");
    expect(values.f.ne.jaccard).toBe("0.5000");
    expect(values.f.jac).toEqual({ longer: "0.4286", shorter: "0.5000", sum: "0.2308" });
    expect(fmt(3 / 10)).toBe(values.f.en.jaccard);
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBe(10); // en, ne, three jac fractions, word vector (2), new-word vector (2) and its cosine
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|Infinity/);
  });

  it("piece strings: marked, pieces, plain, shared, where and the first and last edge pieces", () => {
    expect(values.s.word).toBe("playing");
    expect(values.s.word2).toBe("played");
    expect(values.s.word3).toBe("where");
    expect(values.s.marked).toBe("<playing>");
    expect(values.s.pieces).toBe("<pl, pla, lay, ayi, yin, ing, ng>");
    expect(values.s.plain).toBe("pla, lay, ayi, yin, ing");
    expect(values.s.pieces2).toBe("<pl, pla, lay, aye, yed, ed>");
    expect(values.s.shared).toBe("<pl, pla, lay");
    expect(values.s.whereMarked).toBe("<wh, whe, her, ere, re>");
    expect(values.s.first).toBe("<pl");
    expect(values.s.last).toBe("ng>");
  });

  it("unseen-word strings: player, its pieces, the seen and unseen split", () => {
    expect(values.s.fresh).toBe("player");
    expect(values.s.freshPieces).toBe("<pl, pla, lay, aye, yer, er>");
    expect(values.s.freshKnown).toBe("<pl, pla, lay, aye");
    expect(values.s.freshNew).toBe("yer, er>");
  });

  it("Nepali strings are the two data words as given", () => {
    expect(values.s.ne0).toBe("नेपाल");
    expect(values.s.ne1).toBe("नेपालमा");
  });
});

describe("compute question", () => {
  it("compute input is walking, n 4; options are four finite numbers, distinct at 4 dp", () => {
    expect(compute.input).toEqual({ word: ALT_WORD, n: ALT_N });
    expect(compute.options).toHaveLength(4);
    for (const x of compute.options) expect(Number.isFinite(x)).toBe(true);
    expect(new Set(compute.options.map((x) => fmt(x))).size).toBe(4);
  });

  it("options are 4, 5, 6, 7 (no markers, start only, both, one per letter) and the correct 6 is at index 2", () => {
    expect(compute.options).toEqual([4, 5, 6, 7]);
    const correct = refGrams(ALT_WORD, ALT_N).length;
    expect(correct).toBe(6);
    expect(compute.options.filter((x) => x === correct)).toHaveLength(1);
    expect(compute.options.indexOf(correct)).toBe(2);
    expect(subject.check[4].answer).toBe(compute.options.indexOf(correct));
  });

  it("the compute question's why text fills with the walking numbers", () => {
    const vals = { ...values, input: compute.input };
    const why = subject.check[4].why.map((w) => fill(w, vals));
    expect(why[0]).toContain("7 - 4 + 1 = 4");
    expect(why[1]).toContain("8 - 4 + 1 = 5");
    expect(why[2]).toContain("9 - 4 + 1 = 6");
    expect(why[3]).toContain("7 is one piece per letter");
    expect(why[3]).toContain("not 4");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("exam is restored (one problem, 5 marks) and no trainer part is written", () => {
    expect(subject.exam).toHaveLength(1);
    expect(subject.trainer).toBeUndefined();
  });

  it("workItOut calc lines fill to the real piece strings and counts", () => {
    const st = subject.workItOut.steps;
    expect(fill(st[2].calc, values)).toBe("marked length 9, window size $n$ = 3\n$9 - 3 + 1 = 7$ pieces");
    expect(fill(st[3].calc, values)).toBe("windows of 3 characters along <playing>:\n<pl, pla, lay, ayi, yin, ing, ng>");
    expect(fill(st[4].calc, values)).toBe("word length 7, window size $n$ = 3\n$7 - 3 + 1 = 5$ pieces: pla, lay, ayi, yin, ing");
    expect(fill(st[6].calc, values)).toBe("playing has 7 pieces, played has 6, shared 3\ndistinct in both: $7 + 6 - 3 = 10$\n$3 \\div 10 = 0.3000$");
  });

  it("seeIt has seven captions and workItOut has seven steps of kind calc", () => {
    expect(subject.seeIt.steps).toHaveLength(7);
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(7);
  });

  it("the check has five questions, one compute question at index 4, and the expected answers 2, 3, 0, 1, 2", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 3, 0, 1, 2]);
  });

  it("each check question has 4 options and 4 why entries; none says all of the above", () => {
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("option-length rule (R39): the correct text option is at most 1.25 times the mean of the other three", () => {
    subject.check.forEach((q, i) => {
      if (q.compute) return; // compute options are printed as bare numbers, checked below
      const others = q.options.filter((_, j) => j !== q.answer).map((o) => o.length);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(q.options[q.answer].length, `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("compute options print as four bare integers of the same width (no option is a longest outlier)", () => {
    const shown = compute.options.map((x) => String(x));
    expect(shown.map((s) => s.length)).toEqual([1, 1, 1, 1]);
  });

  it("every string field fills against the bound values, with no leftover braces or NaN", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(40);
    for (const t of all) {
      if (t.key === "formula") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every check string fills (compute question with its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const strs = [q.q, ...q.why, ...(q.compute ? [] : q.options)];
      for (const s of strs) {
        const out = fill(s, vals);
        expect(out, `check ${i}`).not.toMatch(/\{\{|undefined|NaN/);
      }
    });
  });

  it("every $...$ segment and the formula render through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      if (t.key === "formula") {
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
    expect(maths).toBeGreaterThanOrEqual(5); // formula plus the inline maths of calc and why text
  });
});

describe("forbidden wording (SLIDE_REF, EXAM_REF, RAW_TEX)", () => {
  // Every visible string: prose, figure-facing text, filled check and workItOut, bind display strings.
  const visible = () => {
    const out = [];
    for (const t of texts(subject)) out.push(fill(t.s, t.path.startsWith("s.check.4.") ? { ...values, input: compute.input } : values));
    for (const v of strLeaves(values.s)) out.push(v);
    return out;
  };

  it("no visible string matches the slide or sample-exam reference patterns", () => {
    const hits = visible().filter((s) => SLIDE_REF.test(s) || EXAM_REF.test(s));
    expect(hits).toEqual([]);
  });

  it("no unmatched raw TeX left in prose outside the maths", () => {
    const bad = visible().filter((s) => RAW_TEX.test(s.replace(/\$[^$]*\$/g, "")));
    expect(bad).toEqual([]);
  });

  it("the figure source has no slide or lecture wording in its caption text", () => {
    const body = src("app/src/figures/u2/u2-4-5-see.jsx") + src("app/src/figures/u2/u2-4-5-intuition.jsx");
    expect(body).not.toMatch(SLIDE_REF);
  });
});

// Typed literals (2+ digit runs or decimals) in visible prose, outside placeholders and maths, with their bound values.
const TYPED = [
  ["7", "count", 0],
  ["0.3", "en.jaccard", 1],
  ["0.5", "ne.jaccard", 1],
  ["10", "en.union", 0],
  ["0.3000", "f.en.jaccard", 4],
];

describe("typed-literal guard (R38)", () => {
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
  const prose = texts(subject).map((t) => bare(t.s)).join("\n");

  it("each decimal or 2+ digit literal in prose equals the bound value it stands for", () => {
    const found = new Set();
    for (const m of prose.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)) if (m[0].length > 1 || m[0].includes(".")) found.add(m[0]);
    const allowed = new Set(["0.3", "0.5", "10", "0.2", "0.4"]);
    const unknown = [...found].filter((x) => !allowed.has(x));
    expect(unknown, `unknown literals: ${unknown.join(", ")}`).toEqual([]);
    expect(values.en.jaccard.toFixed(1)).toBe("0.3");
    expect(values.ne.jaccard.toFixed(1)).toBe("0.5");
    expect(values.en.union).toBe(10);
  });

  it("the theory sentences state the bound numbers in plain words", () => {
    const pts = subject.theory.flatMap((t) => t.points);
    const fillPts = pts.map((p) => fill(p, values));
    expect(fillPts.some((p) => p.includes("With n = 3, “playing” gives 7 pieces"))).toBe(true);
    expect(fillPts.some((p) => p.includes("“where” gives 5"))).toBe(true);
    expect(fillPts.some((p) => p.includes("3 of 10 distinct pieces, a Jaccard overlap of 0.3"))).toBe(true);
    expect(fillPts.some((p) => p.includes("share 4 of 8 trigrams, 0.5"))).toBe(true);
  });

  it("the pitfall states 5 trigrams without markers and 7 with", () => {
    const pit = subject.theory[1].pitfalls[0].text;
    expect(pit).toContain(`${values.plainCount} trigrams without markers`);
    expect(pit).toContain(`${values.count} with`);
  });

  it("the formula beat says real fastText adds a whole-word vector and uses several n (3 to 6), this page one n", () => {
    const note = subject.theory[1].pitfalls.find((p) => /simplified/.test(p.lead)).text;
    expect(note).toContain("also adds one vector for the whole word");
    expect(note).toContain("several n at once, from 3 to 6");
    expect(note).toContain("this page shows one n at a time");
  });

  it("no sentence claims a tolerance or a rounding gap", () => {
    for (const t of texts(subject)) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
    }
  });

  it("the formula's piece count (marked length minus n plus 1) matches bind", () => {
    expect(values.markedLen - values.n + 1).toBe(values.count);
  });
});

describe("registry and wiring", () => {
  it("registry loads { subject, bind } for u2-4-5 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-4-5");
  });

  it("the bind module does not import the text module", () => {
    expect(src("app/src/subjects/u2-4-5.js")).not.toMatch(/units\/u2\/text/);
  });
});

// Exam (restored): 5 marks, one numeric check. Expected count recomputed from js/core and by plain arithmetic, not from bind.
describe("exam (restored): FastText n-grams", () => {
  const exam = subject.exam;
  const parts = exam[0].parts;
  const checked = parts.filter((p) => p.check);
  const examTexts = () => texts(subject).filter((t) => t.path.startsWith("s.exam"));
  const typedDigits = (s) =>
    s
      .replace(/\{\{[^}]*\}\}/g, " ")
      .replace(/\$[^$]*\$/g, " ")
      .replace(/\(\d+ marks?\)/g, " ")
      .replace(/\(\d+ numbers?\)/g, " ");
  const refWrapped = "<where>";
  const refCount = refWrapped.length - 3 + 1; // plain: wrapped length minus n plus 1

  it("marks: prompt says 5 and the one part carries 5 (the old total)", () => {
    expect(exam[0].prompt).toMatch(/\(5 marks\)/);
    expect(parts.map((p) => p.marks)).toEqual([5]);
  });

  it("every exam string fills with bind values: no throw, no NaN, undefined or leftover braces", () => {
    const all = examTexts();
    expect(all.length).toBeGreaterThan(4);
    for (const t of all) {
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/NaN|undefined|\{\{/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("independent recompute: 7 characters with markers, 5 trigrams of 'where' (core charNgrams and plain arithmetic agree)", () => {
    expect(refCount).toBe(5);
    const core = charNgrams("where", 3, 3, { boundary: true });
    expect(core).toHaveLength(refCount);
    expect(core).toEqual(["<wh", "whe", "her", "ere", "re>"]);
  });

  it("the check expectedKey whereCount is finite, equals 5, and checkAnswer accepts 5 and rejects 4 or a count of two", () => {
    expect(checked.map((p) => p.check.expectedKey)).toEqual(["whereCount"]);
    expect(values.whereCount).toBe(refCount);
    expect(checkAnswer(String(refCount), [refCount]).ok).toBe(true);
    expect(checkAnswer("4", [refCount]).ok).toBe(false);
    expect(checkAnswer("5, 5", [refCount]).ok).toBe(false);
  });

  it("typed-literal guard: filled answer quotes the wrapped word, the pieces and the count sum", () => {
    const a = fill(parts[0].answer, values);
    expect(a).toContain("the word reads <where>, which has 7 characters.");
    expect(a).toContain("The n-grams are <wh, whe, her, ere, re>.");
    expect(a).toContain("Count: 7 - 3 + 1 = 5.");
    expect(fill(parts[0].check.steps[0], values)).toContain("<where> has 7 characters.");
    expect(fill(parts[0].ask, values)).toContain("length 3, after wrapping it in the markers < and >. List the n-grams of where and count them.");
  });

  it("typed digits are placeholders; the only literal digit left is the 1 of the count formula", () => {
    const hits = [];
    for (const t of examTexts()) for (const m of typedDigits(t.s).matchAll(/\d+(?:\.\d+)?/g)) hits.push(`${t.path}: ${m[0]}`);
    expect(hits.filter((h) => !/: 1$/.test(h))).toEqual([]);
  });

  it("part label and check steps are plain words, and no exam text matches SLIDE_REF or EXAM_REF", () => {
    for (const p of checked) {
      expect(p.check.label).not.toMatch(/[{}$\\_^]/);
      for (const st of p.check.steps) expect(fill(st, values)).not.toMatch(/\{\{|NaN|undefined/);
    }
    const hits = examTexts().filter((t) => SLIDE_REF.test(fill(t.s, values)) || EXAM_REF.test(fill(t.s, values)));
    expect(hits.map((t) => t.path)).toEqual([]);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-4-5.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-4-5.js");
    const { computeLabelErrors, labelOf } = await import("../../../js/shared/compute-labels.js");
    const { compute: c } = bindLabels(subj);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    expect(computeLabelErrors(c)).toEqual([]);
    for (const k of Object.keys(c.input)) {
      expect(labelOf(c, k)).toBe(c.labels[k]);
      expect(c.labels[k]).toMatch(/^[A-Za-z0-9, -]+$/);
    }
  });
});

describe("bind(subject): piece vectors (See-it)", () => {
  const ft = values.ft;

  it("one 2-number vector per marked piece, the word vector is their sum and equals the core fastTextVector", () => {
    expect(ft.dim).toBe(2);
    expect(ft.grams).toHaveLength(values.count);
    expect(ft.pieces).toHaveLength(values.count);
    const sum = [0, 1].map((d) => ft.pieces.reduce((t, v) => t + v[d], 0));
    expect(ft.vec[0]).toBeCloseTo(sum[0], 12);
    expect(ft.vec[1]).toBeCloseTo(sum[1], 12);
    expect(fastTextVector("playing", 2, { nMin: 3, nMax: 3, boundary: true })).toEqual(ft.vec);
  });

  it("the same piece gets the same vector in two words: the shared pieces of playing and played match", () => {
    const played = charNgrams("played", 3, 3, { boundary: true });
    for (const g of ["<pl", "pla", "lay"]) {
      expect(played).toContain(g);
      expect(ngramVector(g, 2)).toEqual(ft.pieces[ft.grams.indexOf(g)]);
    }
  });

  it("the cosine of the new word with the known word is finite and lies in -1..1; its display string is 4 dp", () => {
    expect(Number.isFinite(ft.fresh.cos)).toBe(true);
    expect(Math.abs(ft.fresh.cos)).toBeLessThanOrEqual(1);
    expect(values.f.ft.fresh.cos).toMatch(/^-?\d\.\d{4}$/);
    expect(ft.fresh.cos).toBeCloseTo(cosine(ft.fresh.vec, ft.vec2), 12);
  });
});
