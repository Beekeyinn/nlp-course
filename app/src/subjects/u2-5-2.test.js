// 2.5.2 semantic similarity: binding values, content rules, exam checks and the typed-literal guard.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-5-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u2-5-2.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

// Plain-Math reference (not js/core), so the test does not copy the code under test.
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const norm = (a) => Math.sqrt(dot(a, a));
const euc = (a, b) => Math.sqrt(a.reduce((t, x, i) => t + (x - b[i]) ** 2, 0));
const cos = (a, b) => dot(a, b) / (norm(a) * norm(b));
const sub = (a, b) => a.map((x, i) => x - b[i]);
const add = (a, b) => a.map((x, i) => x + b[i]);
const sq = (v) => v.reduce((t, x) => t + x * x, 0);

const R = {
  man: [1, 7, 1], woman: [9, 7, 1], boy: [1, 2, 1], girl: [9, 2, 1],
  king: [1, 8, 8], queen: [9, 7, 8], prince: [1, 2, 8], princess: [9, 2, 8],
};
const P = { boy: [1, 2], child: [5, 2], infant: [5, 1], mean: [4.5, 4.625] };
const ALT = { a: [2, 6, 1], b: [5, 2, 3] };
const analogy = add(sub(R.king, R.man), R.woman);
const centre = (v) => sub(v, P.mean);

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const checkVals = (i) => (subject.check[i].compute ? { ...values, input: compute.input } : values);

describe("bind(subject): raw values match the independent reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("boy against girl and queen: distances 8 and 11.7473, cosines 0.6163 and 0.9086", () => {
    expect(values.dGirl).toBeCloseTo(euc(R.boy, R.girl), 12);
    expect(values.dQueen).toBeCloseTo(euc(R.boy, R.queen), 12);
    expect(values.dGirl).toBeCloseTo(8, 12);
    expect(values.dQueen).toBeCloseTo(11.7473, 4);
    expect(values.cosGirl).toBeCloseTo(cos(R.boy, R.girl), 12);
    expect(values.cosQueen).toBeCloseTo(cos(R.boy, R.queen), 12);
    expect(values.cosGirl).toBeCloseTo(0.6163, 4);
    expect(values.cosQueen).toBeCloseTo(0.9086, 4);
  });

  it("dot products, lengths and squared gaps for the worked example", () => {
    expect(values.dotGirl).toBe(dot(R.boy, R.girl));
    expect(values.dotQueen).toBe(dot(R.boy, R.queen));
    expect(values.dotGirl).toBe(14);
    expect(values.dotQueen).toBe(31);
    expect(values.normBoy).toBeCloseTo(norm(R.boy), 12);
    expect(values.normGirl).toBeCloseTo(norm(R.girl), 12);
    expect(values.normQueen).toBeCloseTo(norm(R.queen), 12);
    expect(values.diff.girl).toEqual(sub(R.boy, R.girl));
    expect(values.diff.queen).toEqual(sub(R.boy, R.queen));
    expect(values.sumSq).toEqual({ girl: sq(sub(R.boy, R.girl)), queen: sq(sub(R.boy, R.queen)) });
    expect(values.sumSq).toEqual({ girl: 64, queen: 138 });
  });

  it("cost beat: n = 300 gives 599 dot-product and 899 distance operations", () => {
    expect(values.n).toBe(300);
    expect(values.nMinus1).toBe(299);
    expect(values.dot300).toBe(2 * 300 - 1);
    expect(values.euclid300).toBe(3 * 300 - 1);
  });

  it("centring beat: raw and centred cosines and distances on the Gender-Age plane", () => {
    expect(values.cosChild).toBeCloseTo(cos(P.boy, P.child), 12);
    expect(values.cosInfant).toBeCloseTo(cos(P.boy, P.infant), 12);
    expect(values.cosChildCentred).toBeCloseTo(cos(centre(P.boy), centre(P.child)), 12);
    expect(values.cosInfantCentred).toBeCloseTo(cos(centre(P.boy), centre(P.infant)), 12);
    expect(values.cosChild).toBeCloseTo(0.7474, 4);
    expect(values.cosInfant).toBeCloseTo(0.6139, 4);
    expect(values.cosChildCentred).toBeCloseTo(0.4397, 4);
    expect(values.cosInfantCentred).toBeCloseTo(0.4851, 4);
    // Centring moves the origin, so distances must not change.
    expect(values.distChild).toBeCloseTo(euc(P.boy, P.child), 12);
    expect(values.distChildCentred).toBeCloseTo(euc(centre(P.boy), centre(P.child)), 12);
    expect(values.distInfantCentred).toBeCloseTo(values.distInfant, 12);
    expect(values.distChild).toBeCloseTo(4, 12);
    expect(values.distInfant).toBeCloseTo(4.1231, 4);
  });

  it("analogy beat: king - man + woman = [9, 8, 8], nearest queen at 1, princess at 6", () => {
    expect(values.analogy).toEqual(analogy);
    expect(values.analogy).toEqual([9, 8, 8]);
    expect(values.analogyQueen).toBeCloseTo(euc(analogy, R.queen), 12);
    expect(values.analogyPrincess).toBeCloseTo(euc(analogy, R.princess), 12);
    expect(values.analogyQueen).toBe(1);
    expect(values.analogyPrincess).toBe(6);
    expect(values.wrongSign).toEqual(sub(add(R.king, R.man), R.woman));
    expect(values.wrongSign).toEqual([-7, 8, 8]);
    expect(values.kingMinusMan).toEqual([0, 1, 7]);
  });

  it("exam keys: boyDists = [8, 11.7473]; analogyDists = [1, 6]; analogy gaps", () => {
    expect(values.boyDists).toHaveLength(2);
    expect(values.boyDists[0]).toBeCloseTo(euc(R.boy, R.girl), 12);
    expect(values.boyDists[1]).toBeCloseTo(euc(R.boy, R.queen), 12);
    expect(values.analogyDists[0]).toBeCloseTo(1, 12);
    expect(values.analogyDists[1]).toBeCloseTo(6, 12);
    expect(values.analogyGap.queen).toEqual(sub(analogy, R.queen));
    expect(values.analogyGap.princess).toEqual(sub(analogy, R.princess));
  });

  it("compute example a = [2, 6, 1], b = [5, 2, 3]: gaps, squares, distance, Manhattan and cosine", () => {
    expect(values.alt.diff).toEqual([-3, 4, -2]);
    expect(values.alt.sumSq).toBe(29);
    expect(values.alt.dist).toBeCloseTo(Math.sqrt(29), 12);
    expect(values.alt.dist).toBeCloseTo(5.3852, 4);
    expect(values.alt.manhattan).toBe(9);
    expect(values.alt.cos).toBeCloseTo(cos(ALT.a, ALT.b), 12);
    expect(values.alt.cos).toBeCloseTo(0.6334, 4);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the printed numbers, whole numbers plain", () => {
    expect(values.f.dGirl).toBe("8");
    expect(values.f.dQueen).toBe("11.7473");
    expect(values.f.cosGirl).toBe("0.6163");
    expect(values.f.cosQueen).toBe("0.9086");
    expect(values.f.normBoy).toBe("2.4495");
    expect(values.f.normGirl).toBe("9.2736");
    expect(values.f.normQueen).toBe("13.9284");
    expect(values.f.cosChildCentred).toBe("0.4397");
    expect(values.f.alt.dist).toBe("5.3852");
    expect(values.f.alt.cos).toBe("0.6334");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(30);
    for (const s of strings) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.s.words lists the eight words; it is a string array and skipped by the numeric tests", () => {
    expect(values.s.words).toEqual(Object.keys(R));
    expect(values.s.words).toHaveLength(8);
  });

  it("compute input is the alternative example and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ a: [2, 6, 1], b: [5, 2, 3] });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and three named mistakes, sorted ascending", () => {
    const expected = [values.alt.cos, Math.sqrt(29), 9, 29].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.6334", "5.3852", "9.0000", "29.0000"]);
  });

  it("compute options are distinct at 4 decimals and the correct distance is at the index the check names", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    const correct = fmt(Math.sqrt(sq(sub(ALT.a, ALT.b))));
    expect(correct).toBe("5.3852");
    expect(at4.filter((s) => s === correct)).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe(correct);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each check question has 4 options and 4 explanations, and the correct option is not an outlier", () => {
    subject.check.forEach((q, i) => {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
      const vals = checkVals(i);
      const len = q.options.map((o) => fill(o, vals).length);
      const others = len.filter((_, j) => j !== q.answer);
      const meanOther = others.reduce((a, b) => a + b, 0) / others.length;
      expect(len[q.answer], `check ${i} length`).toBeLessThanOrEqual(1.25 * meanOther);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = checkVals(i);
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.a\.0\}\}/);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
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
    expect(maths).toBe(7 + 4 + symbolCount(subject)); // 4 Work it out step formulas, then 3 formulas + 4 $...$ spans (workItOut step 1, check Q2)
  });

  it("no raw TeX survives outside maths and no visible string names the slides, lectures or sample exam", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const filled = fill(t.s, vals);
      const plain = splitMath(filled).filter((p) => !p.math).map((p) => p.text).join(" ");
      expect(plain, t.path).not.toMatch(RAW_TEX);
      expect(filled, t.path).not.toMatch(SLIDE_REF);
      expect(filled, t.path).not.toMatch(EXAM_REF);
    }
  });

  it("the intuition and see-it captions print the bound values in their filled places", () => {
    const intuition = fill(subject.intuition.text, values);
    expect(intuition).toContain("Take boy = [1, 2, 1]. Girl is 8 away and queen is 11.7473 away");
    expect(intuition).toContain("boy and queen score 0.9086, boy and girl only 0.6163");
    expect(fill(subject.seeIt.steps[0].caption, values)).toContain("the gaps are [-8, 0, 0], their squares add up to 64, so the distance is 8");
    expect(fill(subject.seeIt.steps[4].caption, values)).toContain("of these two words, distance picks girl (8 against 11.7473) and cosine picks queen (0.9086 against 0.6163)");
  });

  it("the centring claim uses the assumed-mean wording; the false 'with mean' wording is gone", () => {
    const theory = subject.theory[3].points.join(" ");
    expect(theory).toContain("an assumed mean of [4.5, 4.625]");
    expect(theory).not.toContain("with mean");
  });

  it("the exam has two problems of 5 marks each, split 2 + 3 in the analogy problem", () => {
    expect(subject.exam).toHaveLength(2);
    expect(subject.exam[0].parts.map((p) => p.marks)).toEqual([5]);
    expect(subject.exam[1].parts.map((p) => p.marks)).toEqual([2, 3]);
    expect(subject.exam[1].parts.reduce((n, p) => n + p.marks, 0)).toBe(5);
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const EXPECTED = [
    ["0.0", "boyDists"],
    ["1.0", "analogy"],
    ["1.1", "analogyDists"],
  ];

  it("the three numeric parts carry the expected keys; default tolerance applies", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(x.pt.check.tol).toBeUndefined();
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key holds finite numbers of the right count: 2, 3, 2", () => {
    expect(flat(values.boyDists)).toHaveLength(2);
    expect(flat(values.analogy)).toHaveLength(3);
    expect(flat(values.analogyDists)).toHaveLength(2);
    for (const x of checked) for (const n of flat(at(values, x.pt.check.expectedKey))) expect(Number.isFinite(n)).toBe(true);
  });

  it("each expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("typed answers at four decimals pass; the Euclidean distance to girl and queen is 8 and 11.7473", () => {
    expect(checkAnswer("8, 11.7473", flat(values.boyDists)).ok).toBe(true);
    expect(checkAnswer("8, 11.74", flat(values.boyDists)).ok).toBe(false);
    expect(checkAnswer("9, 8, 8", flat(values.analogy)).ok).toBe(true);
    expect(checkAnswer("1, 6", flat(values.analogyDists)).ok).toBe(true);
  });

  it("the analogy checker rejects the wrong-sign and no-add recipes", () => {
    expect(checkAnswer("-7, 8, 8", flat(values.analogy)).ok).toBe(false);
    expect(checkAnswer("0, 1, 7", flat(values.analogy)).ok).toBe(false);
  });

  it("a wrong count is named", () => {
    expect(checkAnswer("8", flat(values.boyDists))).toMatchObject({ ok: false, error: "Expected 2 numbers, got 1." });
  });
});

describe("check question facts (recomputed in the test)", () => {
  it("Q1 correct option: cosine ranks queen above girl while distance ranks girl above queen", () => {
    expect(euc(R.boy, R.girl)).toBeLessThan(euc(R.boy, R.queen));
    expect(cos(R.boy, R.queen)).toBeGreaterThan(cos(R.boy, R.girl));
  });

  it("Q2 correct option is the analogy vector, and the queen option is not the arithmetic result", () => {
    const opts = subject.check[1].options.map((o) => fill(o, values));
    expect(opts[0]).toBe("[9, 8, 8]");
    expect(opts[1]).toBe("[9, 7, 8]");
    expect(opts.filter((o) => o === "[9, 8, 8]")).toHaveLength(1);
  });

  it("Q3 correct option: distances unchanged, angles changed, the order flips", () => {
    expect(euc(centre(P.boy), centre(P.child))).toBeCloseTo(euc(P.boy, P.child), 12);
    expect(cos(centre(P.boy), centre(P.child))).toBeLessThan(cos(centre(P.boy), centre(P.infant)));
    expect(cos(P.boy, P.child)).toBeGreaterThan(cos(P.boy, P.infant));
  });

  it("Q4 correct option: 599 for the dot product and 899 for the distance", () => {
    expect(subject.check[3].options.map((o) => fill(o, values))[1]).toBe("599 for the dot product and 899 for the distance");
  });

  it("Q3 question calls [4.5, 4.625] an assumed mean; the true mean of the eight royal words is [5, 4.625]", () => {
    const trueMean = [0, 1].map((i) => Object.values(R).reduce((t, v) => t + v[i], 0) / 8);
    expect(trueMean).toEqual([5, 4.625]);
    const q = fill(subject.check[2].q, values);
    expect(q).not.toContain("the mean vector");
    expect(q).toContain("an assumed mean of [4.5, 4.625]");
  });

  it("Q3 explanation says both boy-child and boy-infant cosines fall after centring, child further", () => {
    const why = fill(subject.check[2].why[3], values);
    expect(why).not.toMatch(/rises/);
    expect(cos(centre(P.boy), centre(P.child))).toBeLessThan(cos(P.boy, P.child));
    expect(cos(centre(P.boy), centre(P.infant))).toBeLessThan(cos(P.boy, P.infant));
    expect(cos(P.boy, P.child) - cos(centre(P.boy), centre(P.child))).toBeGreaterThan(cos(P.boy, P.infant) - cos(centre(P.boy), centre(P.infant)));
    expect(why).toContain("Boy against child falls from 0.7474 to 0.4397");
    expect(why).toContain("boy against infant falls from 0.6139 to 0.4851");
    expect(why).toContain("child falls further");
  });

  it("pairwise claims say 'of these two words'; boy's nearest word overall is man by both measures", () => {
    const others = Object.keys(R).filter((w) => w !== "boy");
    const nearD = others.reduce((a, b) => (euc(R.boy, R[a]) <= euc(R.boy, R[b]) ? a : b));
    const nearC = others.reduce((a, b) => (cos(R.boy, R[a]) >= cos(R.boy, R[b]) ? a : b));
    expect([nearD, nearC]).toEqual(["man", "man"]);
    const intuition = fill(subject.intuition.text, values);
    expect(intuition).toContain("of these two words girl is closer by distance");
    expect(intuition).toContain("of these two queen is closer by cosine");
    expect(intuition).not.toMatch(/by (distance|cosine) (girl|queen) is closer/);
    expect(fill(subject.seeIt.steps[4].caption, values)).toContain("of these two words");
    expect(subject.theory[1].points.join(" ")).toContain("boy is closer to girl than to queen by distance");
    expect(subject.theory[1].points.join(" ")).toContain("By cosine boy is closer to queen than to girl");
    expect(subject.theory[1].pitfalls[0].text).toContain("boy's nearest word overall is man by both measures");
  });

  it("the exam answer prints the distance to girl as the plain whole number, like the compute question", () => {
    const a = fill(subject.exam[0].parts[0].answer, values);
    expect(a).toContain("the square root is 8");
    expect(a).toContain("the square root is 11.7473");
  });
});

// Every number typed in the prose with two or more digits or a decimal. Each must match a bound value or a known count.
const TYPED = new Set(["11.7473", "0.9086", "0.6163", "0.7474", "0.6139", "0.4397", "0.4851", "4.5", "4.625", "300", "599", "899", "299", "4.1231", "5.3852", "0.6334", "29", "13.9284"]);
describe("typed-literal guard", () => {
  it("every typed multi-digit or decimal number in the prose is one the bind module produces", () => {
    const prose = texts(subject).filter((t) => t.key !== "figure" && !t.path.startsWith("s.check"));
    const found = new Set();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+(\.\d+)?(?![\w])/g)) {
        if (m[0].replace("-", "").length >= 2 || m[0].includes(".")) found.add(m[0]);
      }
    }
    const unknown = [...found].filter((x) => !TYPED.has(x));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("each typed decimal equals the bound value at its printed digits", () => {
    expect(fmt(values.cosQueen)).toBe("0.9086");
    expect(fmt(values.cosGirl)).toBe("0.6163");
    expect(fmt(values.dQueen)).toBe("11.7473");
    expect(fmt(values.cosChild)).toBe("0.7474");
    expect(fmt(values.cosInfant)).toBe("0.6139");
    expect(fmt(values.cosChildCentred)).toBe("0.4397");
    expect(fmt(values.cosInfantCentred)).toBe("0.4851");
    expect(fmt(values.distInfant)).toBe("4.1231");
    expect(fmt(values.alt.dist)).toBe("5.3852");
    expect(values.dot300).toBe(599);
    expect(values.euclid300).toBe(899);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-5-2.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-5-2.js");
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
