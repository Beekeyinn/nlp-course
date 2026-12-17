// 8.1.2 binding, content, compute, exam, trainer, typed-literal guard (R38), data-driven inputs, registry wiring.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u8/text/u8-1-2.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u8-1-2.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n, t } = values;
const near = (a, b) => expect(a).toBeCloseTo(b, 12);
const clone = () => structuredClone(subject);

// Hand work, not read back from core. Brevity penalty and geometric mean.
const bp = (c, r) => (c >= r ? 1 : Math.exp(1 - r / c));
const geo = (ps) => ps.reduce((a, x) => a * x, 1) ** (1 / ps.length);

describe("registry wiring", () => {
  it("the registry loads this subject, binds it, and lazy-loads both figures", async () => {
    await expectRegistryWired("u8-1-2");
  });

  it("has a trainer and an exam", () => {
    expect(subject.trainer).toBeDefined();
    expect(subject.exam.length).toBeGreaterThan(0);
  });
});

describe("binding: the worked pair (I love beautiful Nepal against I really love beautiful Nepal)", () => {
  const w = values.wk;

  it("c 4, r 5; P1 4/4, P2 2/3", () => {
    expect([w.c, w.r]).toEqual([4, 5]);
    expect([w.p1.clipped, w.p1.total, w.p2.clipped, w.p2.total]).toEqual([4, 4, 2, 3]);
    near(w.p2.p, 2 / 3);
  });

  it("geometric mean 0.8165 against the plain mean 0.8333, BP 0.7788, BLEU-2 0.6359", () => {
    near(w.geo, geo([1, 2 / 3]));
    near(w.mean, (1 + 2 / 3) / 2);
    near(w.bp, bp(4, 5));
    near(w.bleu, bp(4, 5) * geo([1, 2 / 3]));
    expect(f.wk.bleu).toBe("0.6359");
    expect(f.wk.bp).toBe("0.7788");
    expect(w.geo).toBeLessThan(w.mean);
  });

  it("the word and n-gram lists are the typed words, and the matched bigrams skip I love", () => {
    expect(t.wk.cand).toBe("I love beautiful Nepal");
    expect(t.wk.ref).toBe("I really love beautiful Nepal");
    expect(t.wk.g1).toBe("I, love, beautiful, Nepal");
    expect(t.wk.g2).toBe("I love, love beautiful, beautiful Nepal");
    expect(t.wk.m2).toBe("love beautiful, beautiful Nepal");
    expect(t.wk.exp).toBe("-0.25");
  });
});

describe("binding: clipping, add-one, short, multiple references", () => {
  it("the six the: naive 6/6 = 1, cap 2, clipped 2, P1 1/3, BP 1, BLEU-1 1/3", () => {
    expect(values.clip).toMatchObject({ total: 6, cap: 2, clipped: 2, naive: 1, naiveMatches: 6, c: 6, r: 6, bp: 1 });
    near(values.clip.p1, 1 / 3);
    near(values.clip.bleu1, 1 / 3);
  });

  it("the lot pair: P1 to P4 are 3/5, 2/4, 1/3, 0, so unsmoothed BLEU-4 is 0", () => {
    expect(values.lot.orders.map((o) => [o.clipped, o.total])).toEqual([[3, 5], [2, 4], [1, 3], [0, 2]]);
    near(values.lot.orders[0].p, 0.6);
    near(values.lot.orders[2].p, 1 / 3);
    expect(values.lot.bleu4).toBe(0);
    expect(values.lot.bp).toBe(1);
  });

  it("add-one smoothing raises the numerator and denominator of P2 to P4 only: 0.6, 0.6, 0.5, 1/3 and BLEU-4 0.4949", () => {
    expect(values.lot.add1.num).toEqual([3, 3, 2, 1]);
    expect(values.lot.add1.den).toEqual([5, 5, 4, 3]);
    values.lot.add1.pUsed.forEach((p, i) => near(p, [0.6, 0.6, 0.5, 1 / 3][i]));
    near(values.lot.add1.prod, 0.06);
    near(values.lot.add1.bleu, 0.06 ** 0.25);
    expect(f.lot.add1.bleu).toBe("0.4949");
  });

  it("the short candidate: P1 5/5, P2 3/4, BP exp(1 - 6/5) = 0.8187, BLEU-2 0.709", () => {
    expect([values.sh.p1.clipped, values.sh.p1.total, values.sh.p2.clipped, values.sh.p2.total]).toEqual([5, 5, 3, 4]);
    near(values.sh.bp, bp(5, 6));
    near(values.sh.bleu, bp(5, 6) * Math.sqrt(0.75));
    expect(f.sh.bleu).toBe("0.7090");
  });

  it("two references of 5 and 4 words: r is 4, the one nearest c = 3, so BP is 0.7165 and BLEU-2 equals it", () => {
    expect(values.mu.refLens).toEqual([5, 4]);
    expect([values.mu.c, values.mu.r]).toEqual([3, 4]);
    near(values.mu.bp, bp(3, 4));
    near(values.mu.bleu, bp(3, 4));
  });
});

describe("binding: the new problem and the Check numbers", () => {
  it("shuffled sentence: P1 1, P2 3/5, BP 1, BLEU-1 to BLEU-4 from hand products", () => {
    const e = values.ex;
    expect([e.p[0].clipped, e.p[0].total, e.p[1].clipped, e.p[1].total]).toEqual([6, 6, 3, 5]);
    expect(e.bp).toBe(1);
    near(e.b[0], 1);
    near(e.b[1], geo([1, 0.6]));
    near(e.b[2], geo([1, 0.6, 0.5]));
    near(e.b[3], geo([1, 0.6, 0.5, 1 / 3]));
    expect(e.b[0]).toBeGreaterThan(e.b[1]);
    expect(e.b[1]).toBeGreaterThan(e.b[2]);
    expect(e.b[2]).toBeGreaterThan(e.b[3]);
    expect(t.ex.m2).toBe("the capital, capital of, of Nepal");
    expect(t.ex.u2).toBe("Nepal is, is Kathmandu");
  });

  it("Q1: four copies of the, cap 2, clipped 2, P1 0.5; naive 1; quarter 0.25; the six-word value 1/3", () => {
    expect(values.q1).toMatchObject({ total: 4, cap: 2, clipped: 2, naive: 1, quarter: 0.25, p: 0.5 });
    near(values.q1.six, 1 / 3);
    expect(t.q1.cand).toBe("the the the the");
  });

  it("Q3: four words give 6 pairs, 2 and 3 bigrams (L - n + 1)", () => {
    expect(values.q3).toEqual({ words: 4, pairs: 6, short: 2, bigrams: 3 });
  });

  it("Q5: the paraphrase shares 2 of 4 words and scores 0.3894; the reversed copy shares 5 of 6 and scores 0.8333", () => {
    expect(values.lim).toMatchObject({ paraMatches: 2, paraTotal: 4, revMatches: 5, revTotal: 6 });
    near(values.lim.para, bp(4, 5) * 0.5);
    near(values.lim.rev, 5 / 6);
    expect(values.lim.para).toBeLessThan(values.lim.rev);
  });

  it("every raw number in the bound values is finite", () => {
    for (const x of rawLeaves(values)) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("binding: the Intuition rows", () => {
  const { copies, lens, ctl } = values;

  it("starts at six copies and four words; copies run 1 to 8", () => {
    expect(ctl).toEqual({ copies: 6, length: 4 });
    expect(copies.rows).toHaveLength(8);
    expect(copies.rows.map((r) => r.k)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("each copies row: naive 1, clipped min(k, 2) over k", () => {
    for (const r of copies.rows) {
      expect(r.naive).toBe(1);
      expect(r.clipped).toBe(Math.min(r.k, 2));
      expect(r.total).toBe(r.k);
      near(r.p, Math.min(r.k, 2) / r.k);
    }
    expect(copies.last.k).toBe(8);
  });

  it("the length rows are prefixes of the worked candidate, and the last row is the worked example", () => {
    expect(lens.map((l) => l.text)).toEqual(["I", "I love", "I love beautiful", "I love beautiful Nepal"]);
    expect(lens.map((l) => l.c)).toEqual([1, 2, 3, 4]);
    near(lens[3].bleu, values.wk.bleu);
  });

  it("three words: P1 1, P2 1/2, BP exp(1 - 5/3) = 0.5134, BLEU-2 0.3630", () => {
    const l = lens[2];
    near(l.p1.p, 1);
    near(l.p2.p, 0.5);
    near(l.bp, bp(3, 5));
    near(l.bleu, bp(3, 5) * Math.sqrt(0.5));
  });

  it("one word has no bigrams: total 0, score 0, and every number is finite", () => {
    expect(lens[0].p2.total).toBe(0);
    expect(lens[0].bleu).toBe(0);
    for (const x of rawLeaves(lens)) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("compute question (Check index 1)", () => {
  const cq = subject.check[1];

  it("is the one compute question, keyed at index 0", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(0);
  });

  it("the input is the alternative pair (the cat sat against the cat sat on the mat), not the worked one", () => {
    expect(compute.input).toEqual({ candidate: "the cat sat", reference: "the cat sat on the mat" });
    expect(compute.input.candidate).not.toBe(t.wk.cand);
  });

  it("the options are the key, no BP, the c/r ratio and e^(-r/c), in key order", () => {
    expect(compute.optionKeys).toEqual(["right", "noBp", "ratio", "dropped"]);
    near(compute.options[0], Math.exp(-1));
    near(compute.options[1], 1);
    near(compute.options[2], 0.5);
    near(compute.options[3], Math.exp(-2));
  });

  it("the options print distinct at 4 dp, the key is 0.3679, and its why prints it", () => {
    const shown = compute.options.map((x) => x.toFixed(4));
    expect(shown).toEqual(["0.3679", "1.0000", "0.5000", "0.1353"]);
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[0], { ...values, input: compute.input })).toContain("0.3679");
  });

  it("the option texts are four distinct formulas, so the letter cannot be guessed from the value alone", () => {
    expect(new Set(cq.options).size).toBe(4);
    expect(validateCompute(compute, "8.1.2")).toEqual([]);
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
  });

  it("a changed data.alt moves every option", () => {
    const d = clone();
    d.data.alt = { cand: "the cat", ref: "the cat sat on the mat" };
    const b = bind(d);
    near(b.compute.options[0], bp(2, 6));
    near(b.compute.options[2], 2 / 6);
    expect(b.compute.input.candidate).toBe("the cat");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, answers 2, 0, 3, 1, 2, four options and four whys, no all-of-the-above", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each Correct entry sits at the answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => expect(w, `check ${i} why ${j}`).toMatch(j === q.answer ? /^Correct:/ : /^Not correct:/));
    });
  });

  it("no keyed option is guessable by length: at most 1.25 times the others' mean and 10 percent over the longest", () => {
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    let checked = 0;
    subject.check.forEach((q, i) => {
      if (q.compute === true) return;
      checked += 1;
      const lens = q.options.map((o) => fill(o, values).length);
      const others = lens.filter((_, j) => j !== q.answer);
      expect(lens[q.answer] / mean(others), `Q${i + 1} ratio`).toBeLessThanOrEqual(1.25);
      expect(lens[q.answer] / Math.max(...others), `Q${i + 1} lead`).toBeLessThanOrEqual(1.1);
    });
    expect(checked).toBe(4);
  });

  it("every string fills against the bound values with no brace, undefined or NaN left", () => {
    for (const x of texts(subject).filter((y) => y.key !== "formula")) {
      const out = fill(x.s, valsForPath(x.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, x.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words, filled, and prints the two end readings", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).toContain("with 8 copies naive precision stays 1 while clipped precision falls to 0.25");
    expect(filled).toContain("cuts BP from 0.7788 to 0.5134");
  });

  it("workItOut is a calc with nine steps; seeIt has seven captions that end in a full stop", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(9);
    expect(subject.seeIt.steps).toHaveLength(7);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const x of texts(subject)) {
      const vals = valsForPath(x.path, subject, bound);
      if (x.key === "formula") {
        expect(() => render(fill(x.s, vals), true), x.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(x.s, vals))) if (p.math) expect(() => render(p.text, false), `${x.path}: ${p.text}`).not.toThrow();
    }
  });

  it("no source wording on any visible string or bound value", () => {
    for (const x of [subject, bound]) {
      expect(JSON.stringify(x)).not.toMatch(SLIDE_REF);
      expect(JSON.stringify(x)).not.toMatch(EXAM_REF);
    }
  });

  it("no raw TeX outside $...$ in any prose string", () => {
    for (const x of texts(subject)) {
      if (x.key === "formula") continue;
      const plain = x.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ");
      // plain text writes the penalty as e^(1 - r/c); no other power sign is allowed
      expect(plain.replace(/e\^\(/g, "e("), x.path).not.toMatch(/[\\^_]/);
      expect(plain, x.path).not.toMatch(/\$/);
    }
  });
});

describe("theory: symbols, Remember, reactOnly order, no table", () => {
  const formulas = subject.theory.filter((x) => x.formula !== undefined);

  it("eight old items, then three reactOnly items in order: BLEU-1 to BLEU-4, add-one smoothing, Remember", () => {
    expect(subject.theory).toHaveLength(11);
    expect(subject.theory.slice(0, 8).every((x) => !x.reactOnly)).toBe(true);
    expect(subject.theory.slice(8).every((x) => x.reactOnly === true)).toBe(true);
    expect(subject.theory.slice(8).map((x) => x.label)).toEqual(["BLEU-1 to BLEU-4", "Add-one smoothing", "Remember"]);
  });

  it("add-one smoothing prints the smoothed P4 and the BLEU-4 lift from the bound lot example", () => {
    const x = subject.theory[9];
    const text = fill(x.points.join(" "), values);
    expect(text).toContain(`P4 becomes ${values.lot.add1.num[3]}/${values.lot.add1.den[3]} = ${+values.lot.add1.pUsed[3].toFixed(4)}`);
    expect(text).toContain("BLEU-4 rises from 0 to 0.4949");
    expect(x.formula).toContain("+1");
  });

  it("six formulas, each with In words and symbols; every symbol's TeX is in its formula; means at most 20 words", () => {
    expect(formulas).toHaveLength(6);
    for (const x of formulas) {
      expect(x.inWords).toMatch(/\S/);
      expect(x.symbols.length).toBeGreaterThan(2);
      for (const s of x.symbols) {
        expect(s.sym).toMatch(/^\$.+\$$/);
        expect(x.formula.includes(s.sym.slice(1, -1).replace(/\\\\/g, "\\")), `${x.label}: ${s.sym}`).toBe(true);
        expect(s.means.trim().split(/\s+/).length).toBeLessThanOrEqual(20);
      }
    }
  });

  it("8.1.2 is not a table owner", () => {
    expect(subject.theory.some((x) => x.table !== undefined)).toBe(false);
  });

  it("Remember is last, six placeholder-free points, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(6);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((x) => x.label === "Remember")).toHaveLength(1);
  });

  it("the BLEU-1 to BLEU-4 item prints the four scores from data.exam2", () => {
    const text = fill(subject.theory[8].points.join(" "), values);
    expect(text).toContain("Reference Kathmandu is the capital of Nepal and candidate the capital of Nepal is Kathmandu");
    expect(text).toContain("BLEU-1 is 1, BLEU-2 0.7746, BLEU-3 0.6694 and BLEU-4 0.5623.");
    expect(text).toContain("BP is 1 each time.");
  });

  it("every Theory point is at most 60 words once filled", () => {
    for (const x of subject.theory) for (const p of x.points ?? []) expect(fill(p, values).replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length, p).toBeLessThanOrEqual(60);
  });
});

describe("exam: five old problems mark by mark, two reactOnly problems appended", () => {
  const old = subject.exam.filter((p) => !p.reactOnly);
  const added = subject.exam.filter((p) => p.reactOnly);
  const mark = (p) => (p.answer.match(/(?:^|\s)1 mark:/g) ?? []).length;

  it("old problems first with their marks, then two reactOnly problems of 10 marks", () => {
    expect(subject.exam).toHaveLength(7);
    expect(old).toHaveLength(5);
    expect(subject.exam.slice(5).every((p) => p.reactOnly === true)).toBe(true);
    expect(subject.exam.map((p) => p.parts.reduce((a, x) => a + x.marks, 0))).toEqual([10, 10, 5, 10, 5, 10, 10]);
    expect(subject.exam.map((p) => p.parts.map((x) => x.marks))).toEqual([[3, 2, 3, 2], [4, 2, 2, 2], [3, 2], [4, 3, 3], [3, 2], [2, 5, 3], [2, 3, 3, 2]]);
  });

  it("every answer starts '1 mark:' and has exactly one '1 mark:' per mark", () => {
    for (const p of subject.exam) {
      for (const part of p.parts) {
        expect(part.answer.startsWith("1 mark:"), part.ask).toBe(true);
        expect(mark(part), part.ask).toBe(part.marks);
      }
    }
  });

  it("old prompts and asks, and the old answers the old page does not override, are placeholder-free", () => {
    for (const p of old) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const part of p.parts) expect(part.ask).not.toMatch(/\{\{/);
    }
    for (const [i, j] of [[0, 3], [1, 3]]) expect(old[i].parts[j].answer, `${i}.${j}`).not.toMatch(/\{\{/);
  });

  it("the checkers in order, and the expected values equal the hand numbers", () => {
    const keys = subject.exam.map((p) => p.parts.map((x) => x.check?.expectedKey));
    expect(keys).toEqual([["e1P", "e1Bp", "e1Bleu", undefined], ["e2P", "e2Bleu4", "e2Add1", undefined], ["e3Naive", "e3Bleu1"], ["e4P", "e4Bp", "e4Bleu"], ["e5RBp", "e5Bleu"], [undefined, "e6All", undefined], [undefined, undefined, undefined, undefined]]);
    near(values.e1P[0], 1);
    near(values.e1P[1], 2 / 3);
    near(values.e1Bp, bp(4, 5));
    near(values.e1Bleu, bp(4, 5) * geo([1, 2 / 3]));
    expect(values.e2P.map((x) => +x.toFixed(4))).toEqual([0.6, 0.5, 0.3333, 0]);
    expect(values.e2Bleu4).toBe(0);
    near(values.e2Add1, 0.06 ** 0.25);
    near(values.e3Naive[0], 1);
    near(values.e3Naive[1], 1 / 3);
    near(values.e3Bleu1, 1 / 3);
    near(values.e4P[0], 1);
    near(values.e4P[1], 0.75);
    near(values.e4Bp, bp(5, 6));
    near(values.e4Bleu, bp(5, 6) * Math.sqrt(0.75));
    expect(values.e5RBp[0]).toBe(4);
    near(values.e5RBp[1], bp(3, 4));
    near(values.e5Bleu, bp(3, 4));
    near(values.e6All[0], 1);
    near(values.e6All[1], 0.6);
    near(values.e6All[2], 1);
    near(values.e6All[3], Math.sqrt(0.6));
  });

  it("every check resolves to finite numbers, a plain label, and steps that fill", () => {
    for (const part of subject.exam.flatMap((p) => p.parts).filter((x) => x.check)) {
      const exp = values[part.check.expectedKey];
      expect((Array.isArray(exp) ? exp : [exp]).every(Number.isFinite), part.check.expectedKey).toBe(true);
      expect(part.check.label).not.toMatch(/\{\{|\\/);
      for (const s of part.check.steps) expect(fill(s, values)).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("the new problems say 'Word order and BLEU' and 'BLEU for machine translation', and the first fills to its sentence", () => {
    expect(added.map((p) => p.title)).toEqual(["Word order and BLEU", "BLEU for machine translation"]);
    expect(fill(added[0].prompt, values)).toContain("Reference Kathmandu is the capital of Nepal; candidate the capital of Nepal is Kathmandu.");
    expect(fill(added[0].parts[1].answer, values)).toContain("BLEU-2 = 1 × 0.7746 = 0.7746");
    expect(fill(added[0].parts[2].answer, values)).toContain("BLEU-3 falls to 0.6694 and BLEU-4 to 0.5623");
    expect(fill(added[0].parts[0].answer, values)).toContain("the capital, capital of, of Nepal");
  });

  it("a changed data.exam2 moves the checker, the Theory item and the prompt", () => {
    const d = clone();
    d.data.exam2 = { ref: "I love Nepal very much", cand: "very much I love Nepal" };
    const b = bind(d).values;
    expect(b.e6All[1]).not.toBeCloseTo(0.6, 4);
    expect(fill(d.theory[8].points[1], b)).toContain("very much I love Nepal");
  });

  it("the second old problem's answers print the lot pair's numbers", () => {
    expect(fill(old[1].parts[0].answer, values)).toContain("P4 = 0/2 = 0 (no four-gram matches)");
    expect(fill(old[1].parts[2].answer, values)).toContain("P2 = 3/5 = 0.6, P3 = 2/4 = 0.5, P4 = 1/3 = 0.3333");
    expect(fill(old[1].parts[2].answer, values)).toContain("so BLEU-4 = 0.4949");
  });
});

describe("trainer (Practise)", () => {
  const T = subject.trainer;

  it("part marks add up to 10 and every part has earn text", () => {
    expect(T.marks).toBe(10);
    expect(T.parts.reduce((a, p) => a + p.marks, 0)).toBe(10);
    for (const p of T.parts) {
      expect(p.earn, p.name).toMatch(/\S/);
      expect(p.answer, p.name).toMatch(/\S/);
    }
  });

  it("the trainer is placeholder-free and its worked numbers agree with the binding", () => {
    expect(JSON.stringify(T)).not.toMatch(/\{\{/);
    const worked = T.parts.find((p) => p.name === "Worked numeric").answer;
    expect(worked).toContain("BP = exp(1 - 5/4) = 0.7788. BLEU-2 = 0.7788 × 0.8165 = 0.6359");
    expect(f.wk.bleu).toBe("0.6359");
    expect(f.wk.geo).toBe("0.8165");
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const old = subject.theory.filter((x) => !x.reactOnly);
  const oldText = [
    ...old.flatMap((x) => [x.inWords ?? "", ...(x.points ?? []), ...(x.pitfalls ?? []).flatMap((p) => [p.lead, p.text])]),
    ...subject.exam.filter((p) => !p.reactOnly).flatMap((p) => [p.prompt, ...p.parts.flatMap((x) => [x.ask, x.answer])]),
    subject.trainer.question,
    ...subject.trainer.parts.flatMap((p) => [p.answer, p.earn]),
    ...subject.trainer.mistakes,
  ].join("\n");
  const found = [...oldText.replace(/\{\{[^}]*\}\}/g, "#").matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);

  // The "worked" example of the theory (I love Nepal very much against I love India very much): P1 4/5, P2 2/4.
  const P1 = 4 / 5;
  const P2 = 2 / 4;
  const four = (x) => +x.toFixed(4);
  const DECIMALS = [
    ["0.3333", four(values.clip.p1)],
    ["0.8", P1],
    ["0.5", P2],
    ["0.4", P1 * P2],
    ["0.6325", four(geo([P1, P2]))],
    ["0.65", (P1 + P2) / 2],
    ["0.6", values.lot.orders[0].p],
    ["0.4949", four(values.lot.add1.bleu)],
    ["0.7165", four(bp(3, subject.data.bpTable.r))],
    ["0.3679", four(bp(2, subject.data.bpTable.r))],
    ["0.0498", four(bp(1, subject.data.bpTable.r))],
    ["0.8165", four(values.wk.geo)],
    ["0.7788", four(values.wk.bp)],
    ["0.6359", four(values.wk.bleu)],
    ["0.6667", four(values.wk.p2.p)],
  ];
  const STRUCTURAL = ["0.001"]; // the answer tolerance
  const COUNTS = [
    ["6", values.clip.total],
    ["2", values.clip.cap],
    ["4", subject.data.bpTable.r],
    ["5", subject.data.examples.find((e) => e.id === "worked").cand.split(" ").length],
  ];

  it("every typed decimal equals its core or data value at the digits typed", () => {
    for (const [lit, v] of DECIMALS) {
      expect(Math.abs(v - Number(lit)), lit).toBeLessThan(1e-9);
      expect(found.includes(lit), `${lit} is listed but not in the old prose`).toBe(true);
    }
  });

  it("the data behind the 'worked' prose example gives P1 4/5 and P2 2/4 through the same core path", async () => {
    const { bleuRun } = await import("./u8-shared.js");
    const r = bleuRun(subject.data.examples.find((e) => e.id === "worked"));
    near(r.orders[0].p, P1);
    near(r.orders[1].p, P2);
    near(r.geoMean, geo([P1, P2]));
  });

  it("0.632, which the pitfall names as a careless write-up, is the 0.6325 value cut short and is called a rounding slip", () => {
    expect(found).toContain("0.632");
    expect(Math.abs(0.6325 - 0.632)).toBeLessThan(0.0006);
    expect(oldText).toContain("The exact value is 0.6325");
  });

  it("the typed whole numbers that carry a fact are data fields or computed counts", () => {
    for (const [lit, v] of COUNTS) {
      expect(v, lit).toBe(Number(lit));
      expect(found.includes(lit), lit).toBe(true);
    }
    expect(oldText).toContain(`${values.clip.clipped}/${values.clip.total}`);
  });

  it("no other decimal appears in the old prose", () => {
    const known = new Set([...DECIMALS.map((r) => r[0]), "0.632", ...STRUCTURAL]);
    expect(found.filter((x) => x.includes(".") && !known.has(x))).toEqual([]);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed example pair moves the worked precisions, BP and BLEU", () => {
    const d = clone();
    d.data.examples.find((e) => e.id === "worked2").cand = "I love Nepal";
    expect(() => bind(d)).toThrow();
  });

  it("a changed clip candidate moves the clip numbers and the copies rows keep the word", () => {
    const d = clone();
    d.data.examples.find((e) => e.id === "clip").refs = ["the cat is on the mat and the dog"];
    const b = bind(d).values;
    expect(b.clip.cap).toBe(3);
    near(b.clip.p1, 0.5);
  });

  it("a changed Intuition word or range moves the rows", () => {
    const d = clone();
    d.data.intuition = { word: "cat", start: 2, max: 3, lengthStart: 2 };
    const b = bind(d).values;
    expect(b.copies.rows).toHaveLength(3);
    expect(b.copies.word).toBe("cat");
    expect(b.copies.rows[2].clipped).toBe(1);
    expect(b.ctl).toEqual({ copies: 2, length: 2 });
  });

  it("an Intuition start outside its range throws", () => {
    const d = clone();
    d.data.intuition.start = 99;
    expect(() => bind(d)).toThrow(/out of range/);
  });

  it("an Intuition start equal to its maximum is allowed", () => {
    const d = clone();
    d.data.intuition.start = d.data.intuition.max;
    expect(bind(d).values.ctl.copies).toBe(8);
  });

  it("a sentence with punctuation throws, so drawn words equal scored tokens", () => {
    const d = clone();
    d.data.examples.find((e) => e.id === "worked2").cand = "I love beautiful Nepal.";
    expect(() => bind(d)).toThrow(/punctuation/);
  });

  it("a changed checkClip.copies moves Q1", () => {
    const d = clone();
    d.data.checkClip.copies = 5;
    const b = bind(d).values;
    expect(b.q1.total).toBe(5);
    near(b.q1.p, 0.4);
  });

  it("a changed limits sentence moves Q5", () => {
    const d = clone();
    d.data.limits.reversed = "the car is very fast";
    near(bind(d).values.lim.rev, 1);
  });
});

describe("Work it out wording fixes", () => {
  const { values } = bound;
  const filled = (x) => fill(x, values);
  it("the smoothing step takes the product of the smoothed precisions and says order 1 stays raw", () => {
    const st = subject.workItOut.steps[8];
    expect(st.formula).toContain("\\left(\\prod_{n=1}^{N}P_n^{+}\\right)^{1/N}");
    expect(st.inWords).toContain("keeping order 1 raw");
  });

  it("the Part 2 calc writes |cand| and r as plain text, as the brevity step does", () => {
    expect(subject.workItOut.steps[8].calc).toMatch(/^\|cand\| = /);
    expect(subject.workItOut.steps[6].calc).toMatch(/^\|cand\| = /);
  });
});
