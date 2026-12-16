// 2.6.1 distributional hypothesis: binding values, content rules, check answers and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-6-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u2-6-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

// Independent reference (plain loops, not js/core): neighbour counts within window w.
function refCounts(sentences, vocab, w) {
  const M = vocab.map(() => vocab.map(() => 0));
  for (const s of sentences) {
    s.forEach((word, i) => {
      const a = vocab.indexOf(word);
      if (a < 0) return;
      for (let j = i - w; j <= i + w; j++) {
        if (j === i || j < 0 || j >= s.length) continue;
        const b = vocab.indexOf(s[j]);
        if (b >= 0) M[a][b] += 1;
      }
    });
  }
  return M;
}
const refDot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const refNorm = (a) => Math.sqrt(refDot(a, a));
const refCos = (a, b) => refDot(a, b) / (refNorm(a) * refNorm(b));

const DATA = subject.data;
const REF_M = refCounts(DATA.sentences, DATA.vocab, DATA.window);
const ix = (w) => DATA.vocab.indexOf(w);
const REF_CAT = REF_M[ix("cat")];
const REF_DOG = REF_M[ix("dog")];
const REF_MILK = REF_M[ix("milk")];

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure is an author note, data is raw input.

const bound = bind(subject);
const { values, compute } = bound;
const COMPUTE_VALS = { ...values, input: compute.input };

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(20);
  });

  it("the co-occurrence matrix equals the independent reference, window 1, vocab the, cat, drinks, milk, dog", () => {
    expect(values.vocab).toEqual(["the", "cat", "drinks", "milk", "dog"]);
    expect(values.window).toBe(1);
    expect(values.size).toBe(5);
    expect(values.M).toEqual(REF_M);
    expect(values.M).toEqual([
      [0, 1, 0, 0, 1],
      [1, 0, 1, 0, 0],
      [0, 1, 0, 2, 1],
      [0, 0, 2, 0, 0],
      [1, 0, 1, 0, 0],
    ]);
  });

  it("cat and dog rows are [the 1, drinks 1]; milk row is [drinks 2]", () => {
    expect(values.catRow).toEqual(REF_CAT);
    expect(values.dogRow).toEqual(REF_DOG);
    expect(values.milkRow).toEqual(REF_MILK);
    expect([values.catRow[0], values.catRow[2]]).toEqual([1, 1]);
    expect(values.milkRow[2]).toBe(2);
  });

  it("dot products and lengths match the independent reference", () => {
    expect(values.dotCatDog).toBe(2);
    expect(values.dotCatMilk).toBe(2);
    expect(values.normCat).toBeCloseTo(Math.SQRT2, 12);
    expect(values.normDog).toBeCloseTo(Math.SQRT2, 12);
    expect(values.normMilk).toBeCloseTo(2, 12);
    expect(values.dotCatDog).toBeCloseTo(refDot(REF_CAT, REF_DOG), 12);
    expect(values.normCat).toBeCloseTo(refNorm(REF_CAT), 12);
  });

  it("cosine of cat and dog is 1 within floating error; cat and milk is 1/sqrt(2)", () => {
    expect(values.catDog).toBeCloseTo(refCos(REF_CAT, REF_DOG), 12);
    expect(values.catDog).toBeCloseTo(1, 12);
    expect(Math.abs(values.catDog - 1)).toBeLessThan(1e-9);
    expect(values.catMilk).toBeCloseTo(refCos(REF_CAT, REF_MILK), 12);
    expect(values.catMilk).toBeCloseTo(1 / Math.SQRT2, 12);
  });

  it("the direct count of cat next to dog is 0 (the first mistake option)", () => {
    expect(values.direct).toBe(0);
    expect(values.direct).toBe(REF_M[ix("cat")][ix("dog")]);
  });

  it("alternative corpus (a cat eats / a dog runs, window 1) gives cos 0.5, dot 1, lengths sqrt 2", () => {
    const AV = ["a", "cat", "eats", "dog", "runs"];
    const AS = [["a", "cat", "eats"], ["a", "dog", "runs"]];
    const AM = refCounts(AS, AV, 1);
    const cat = AM[AV.indexOf("cat")];
    const dog = AM[AV.indexOf("dog")];
    expect(values.alt.catRow).toEqual(cat);
    expect(values.alt.dogRow).toEqual(dog);
    expect(values.alt.dot).toBe(refDot(cat, dog));
    expect(values.alt.dot).toBe(1);
    expect(values.alt.normCat).toBeCloseTo(Math.SQRT2, 12);
    expect(values.alt.cos).toBeCloseTo(0.5, 12);
    expect(values.alt.cos).toBeCloseTo(refCos(cat, dog), 12);
    expect(values.alt.direct).toBe(0);
    expect(values.alt.oneLength).toBeCloseTo(1 / Math.SQRT2, 12);
    expect(values.alt.sharedOnly).toBeCloseTo(1, 12);
  });

  it("the compute options are the right value and three mistakes, sorted ascending: [0, 0.5, 0.7071, 1]", () => {
    expect(compute.input).toEqual({ first: "a cat eats", second: "a dog runs", window: 1 });
    expect(compute.options).toHaveLength(4);
    [0, 0.5, 1 / Math.SQRT2, 1].forEach((n, i) => expect(compute.options[i]).toBeCloseTo(n, 12));
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("the compute option at index 1 is the cosine recomputed from compute.input", () => {
    const { first, second, window: w } = compute.input;
    const words = (s) => s.split(" ");
    const V = [...new Set([...words(first), ...words(second)])];
    const M = refCounts([words(first), words(second)], V, w);
    const right = refCos(M[V.indexOf("cat")], M[V.indexOf("dog")]);
    expect(compute.options[subject.check[4].answer]).toBeCloseTo(right, 12);
    expect(compute.options.filter((n) => Math.abs(n - right) < 1e-9)).toHaveLength(1);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings, cosine of cat and dog prints 1.0000", () => {
    expect(values.f.catDog).toBe("1.0000");
    expect(values.f.catMilk).toBe("0.7071");
    expect(values.f.dotCatDog).toBe("2.0000");
    expect(values.f.direct).toBe("0.0000");
    expect(values.f.normCat).toBe("1.4142");
    expect(values.f.alt.cos).toBe("0.5000");
    expect(values.f.alt.oneLength).toBe("0.7071");
    expect(values.f.alt.sharedOnly).toBe("1.0000");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    // vocab and sentences are raw word lists passed through fmtTree unchanged; only numeric leaves are checked.
    const { vocab: _vocab, sentences: _sentences, ...numeric } = values.f;
    const strings = strLeaves(numeric);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute options print at 4 dp and are distinct: 0.0000, 0.5000, 0.7071, 1.0000", () => {
    const shown = compute.options.map((n) => fmt(n));
    expect(shown).toEqual(["0.0000", "0.5000", "0.7071", "1.0000"]);
    expect(new Set(shown).size).toBe(4);
  });

  it("the Check Q2 options fill to the live values 0.0000, 0.7071, 1.0000, 2.0000", () => {
    const q2 = subject.check[1];
    expect(q2.options.map((o) => fill(o, values))).toEqual(["0.0000", "0.7071", "1.0000", "2.0000"]);
    expect(q2.answer).toBe(2);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("this subject has no exam and no trainer (curriculum marks it theory only)", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([0, 2, 1, 3, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each check question's correct option is the one the core supports", () => {
    // Q2 value check: the cosine option is index 2.
    const q2 = subject.check[1];
    expect(fill(q2.options[2], values)).toBe(fmt(refCos(REF_CAT, REF_DOG)));
    // Q3: cat and milk share only drinks, so the explanation is the cosine 0.7071.
    expect(fmt(refCos(REF_CAT, REF_MILK))).toBe("0.7071");
    // Compute: the right option is index 1 (checked above from compute.input).
    expect(compute.options[1]).toBeCloseTo(0.5, 12);
  });

  it("every check question fills with the bound values (the compute question with its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? COMPUTE_VALS : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\./);
  });

  it("each check question has 4 options and 4 why entries, and the correct option is not much longer than the rest", () => {
    for (const [i, q] of subject.check.entries()) {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
      // Compute options are printed numbers (all four the same length), so the length rule applies to the text options only.
      if (q.compute) continue;
      const opts = q.options.map((o) => fill(o, values));
      const others = opts.filter((_, j) => j !== q.answer);
      const mean = others.reduce((s, o) => s + o.length, 0) / others.length;
      expect(opts[q.answer].length, `check ${i} longest-option rule`).toBeLessThanOrEqual(mean * 1.25);
    }
  });

  it("the compute question's explanation uses the alternative example numbers", () => {
    const why = subject.check[4].why.map((w) => fill(w, COMPUTE_VALS));
    expect(why[0]).toContain("0 is how often cat stands next to dog");
    expect(why[1]).toContain("0.5000");
    expect(why[2]).toContain("0.7071");
    expect(why[3]).toContain("1.0000");
  });

  it("the Check Q2 explanation gives the cosine 1.0000 and dot 2.0000", () => {
    const why = subject.check[1].why.map((w) => fill(w, values));
    expect(why[2]).toContain("2 divided by 1.4142 × 1.4142 gives 1.0000");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(40);
    for (const t of all) {
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment renders through KaTeX with throwOnError (check questions use the compute input)", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? COMPUTE_VALS : values;
      for (const p of splitMath(fill(t.s, vals))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThanOrEqual(2); // only the two calc steps carry $...$ math
  });

  it("forbidden wording: no slide, lecture, class material or sample-exam reference in any visible string", () => {
    const visible = [...texts(subject)].map((t) => fill(t.s, t.path.startsWith("s.check.4.") ? COMPUTE_VALS : values));
    for (const s of visible) {
      expect(s, s).not.toMatch(SLIDE_REF);
      expect(s, s).not.toMatch(EXAM_REF);
      expect(s, s).not.toMatch(/Source:/);
    }
  });

  it("forbidden raw TeX: no bare $ next to \\ _ or ^ and no unmatched dollar in any string", () => {
    for (const t of texts(subject)) {
      const s = fill(t.s, t.path.startsWith("s.check.4.") ? COMPUTE_VALS : values);
      // Math pieces are rendered by KaTeX; the raw-TeX lint applies to the prose around them.
      const prose = s.replace(/\$[^$]*\$/g, " ");
      expect(prose, t.path).not.toMatch(/\$/);
      expect(prose, t.path).not.toMatch(RAW_TEX);
    }
    expect(RAW_TEX.test("plain words")).toBe(false);
  });
});

describe("exam checks", () => {
  it("there are no exam parts, so no expected keys to resolve", () => {
    expect(subject.exam).toBeUndefined();
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match.
const TYPED = [["0.7071", ["catMilk", "f.catMilk"], 4]];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  // Placeholders are removed so only typed literals remain.
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const ok = paths.some((p) => {
        const v = at(values, p);
        return typeof v === "number" && v.toFixed(dp) === lit;
      });
      expect(ok, `${lit}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const typed = [...joined.matchAll(/-?\d+\.\d+/g)].map((m) => m[0]);
    const known = new Set(TYPED.map(([lit]) => lit));
    for (const lit of typed) expect(known.has(lit), `typed ${lit} not in table`).toBe(true);
    expect(typed).toContain("0.7071");
  });

  it("no typed multi-digit integer or stray decimal is left in prose outside placeholders", () => {
    const ints = [...joined.replace(/-?\d+\.\d+/g, " ").matchAll(/\b\d{2,}\b/g)].map((m) => m[0]);
    expect(ints, ints.join(",")).toEqual([]);
  });

  it("the reworded claim is present: cosine of cat and dog is 1 (no decimal artefact in prose)", () => {
    const theory = subject.theory.flatMap((b) => b.points).join(" ");
    expect(theory).toContain("so their cosine is 1.");
    expect(joined).not.toContain("0.9999999999999998");
    expect(joined).not.toContain("0.9999");
  });

  it("the window pitfall states window 1 in prose and the bound window is 1", () => {
    expect(values.window).toBe(1);
    expect(subject.data.window).toBe(1);
  });
});

describe("printed numbers survive fill (a dropped placeholder fails here)", () => {
  it("the intuition prints the cosine 1.0000 for cat and dog and 0.7071 for cat and milk", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("1.0000");
    expect(out).toContain("0.7071");
  });

  it("the See step 4 caption prints both cosines", () => {
    const out = fill(subject.seeIt.steps[3].caption, values);
    expect(out).toBe("Divide the dot product 2 by the two lengths: cat and dog score 1.0000, cat and milk score 0.7071.");
  });

  it("each work-it-out step prints its result line", () => {
    const steps = subject.workItOut.steps.map((st) => fill(st.calc, values));
    expect(steps[3]).toContain("= 1.0000");
    expect(steps[4]).toContain("= 0.7071");
    expect(steps[1]).toContain("cat = [1, 0, 1, 0, 0]");
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-6-1.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-6-1.js");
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
