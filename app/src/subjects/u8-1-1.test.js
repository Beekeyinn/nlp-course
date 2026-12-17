// 8.1.1 binding, content, compute, exam, trainer, typed-literal guard (R38), data-driven inputs, registry wiring.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u8/text/u8-1-1.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u8-1-1.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n } = values;
const near = (a, b) => expect(a).toBeCloseTo(b, 12);
const clone = () => structuredClone(subject);

// Hand work, not read back from core. Tagger: 8 returned, 6 right, 4 missed, so TP 6, FP 2, FN 4.
const F1 = (tp, fp, fn) => (2 * tp) / (2 * tp + fp + fn);
const M = [[9, 1, 0], [3, 4, 1], [1, 3, 2]]; 
// per class: TP on the diagonal, FP the rest of the column, FN the rest of the row
const CLS = [{ tp: 9, fp: 4, fn: 1 }, { tp: 4, fp: 4, fn: 4 }, { tp: 2, fp: 1, fn: 4 }];
// Spam filter: ten scored messages. A message is flagged when its score reaches the threshold.
const SCORES = [[0.92, 1], [0.86, 1], [0.78, 0], [0.71, 1], [0.64, 1], [0.52, 0], [0.43, 0], [0.37, 1], [0.24, 0], [0.11, 0]];
const cut = (t) => {
  const c = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const [s, spam] of SCORES) c[s >= t ? (spam ? "tp" : "fp") : spam ? "fn" : "tn"] += 1;
  return c;
};

describe("registry wiring", () => {
  it("the registry loads this subject, binds it, and lazy-loads both figures", async () => {
    await expectRegistryWired("u8-1-1");
  });

  it("is not a Practise-less subject: it has a trainer and an exam", () => {
    expect(subject.trainer).toBeDefined();
    expect(subject.exam.length).toBeGreaterThan(0);
  });
});

describe("binding: the worked tagger", () => {
  it("TP 6, FP 2, FN 4; 8 returned, 10 real", () => {
    expect([values.ent.tp, values.ent.fp, values.ent.fn, values.ent.returned, values.ent.real]).toEqual([6, 2, 4, 8, 10]);
  });

  it("precision 0.75, recall 0.6, F1 0.6667 and the two parts of the F1 fraction", () => {
    near(values.ent.precision, 0.75);
    near(values.ent.recall, 0.6);
    near(values.ent.f, F1(6, 2, 4));
    near(values.ent.twoPR, 2 * 0.75 * 0.6);
    near(values.ent.sumPR, 0.75 + 0.6);
    expect(f.ent.f).toBe("0.6667");
    expect(n.ent.precision).toBe("0.75");
    expect(n.ent.twoPR).toBe("0.9");
    expect(n.ent.sumPR).toBe("1.35");
  });

  it("the filter that flags nothing: accuracy 0.95, spam recall 0", () => {
    expect(values.imb).toMatchObject({ n: 100, positives: 5, tn: 95, recall: 0 });
    near(values.imb.accuracy, 0.95);
    expect(n.imb.accuracy).toBe("0.95");
    expect(n.imb.recall).toBe("0");
  });

  it("harmonic against plain mean: P 1 and R 0.01 give 0.0198 against 0.505", () => {
    near(values.harmonic.f, (2 * 1 * 0.01) / 1.01);
    near(values.harmonic.mean, 0.505);
    expect(f.harmonic.f).toBe("0.0198");
    expect(n.harmonic.mean).toBe("0.505");
  });
});

describe("binding: the three-class matrix", () => {
  it("the matrix, total 24, trace 15, accuracy 0.625 and micro F1 equal to it", () => {
    expect(values.conf.matrix).toEqual(M);
    expect([values.conf.total, values.conf.trace, values.conf.k]).toEqual([24, 15, 3]);
    near(values.conf.accuracy, 15 / 24);
    near(values.conf.micro.f, 15 / 24);
  });

  it("each class's counts and F1 equal the column and row sums", () => {
    values.conf.cls.forEach((c, i) => {
      expect([c.tp, c.fp, c.fn], c.name).toEqual([CLS[i].tp, CLS[i].fp, CLS[i].fn]);
      near(c.f, F1(CLS[i].tp, CLS[i].fp, CLS[i].fn));
      expect(c.predicted).toBe(c.tp + c.fp);
      expect(c.support).toBe(c.tp + c.fn);
    });
    near(values.conf.cls[0].precision, 9 / 13);
    near(values.conf.cls[0].recall, 0.9);
  });

  it("macro F1 is the plain mean of the class F1 scores and sits below the accuracy; class C is the weakest", () => {
    near(values.conf.macro.f, (F1(9, 4, 1) + F1(4, 4, 4) + F1(2, 1, 4)) / 3);
    expect(f.conf.macro.f).toBe("0.5757");
    expect(values.conf.macro.f).toBeLessThan(values.conf.accuracy);
    expect(values.conf.weak).toBe("C");
    near(values.conf.weakF, 4 / 9);
    near(values.conf.gap, 15 / 24 - values.conf.macro.f);
  });

  it("the strings: matrix, diagonal sum, FP and FN sums of class A, F1 list", () => {
    expect(values.t.conf.matrix).toBe("[[9, 1, 0], [3, 4, 1], [1, 3, 2]]");
    expect(values.t.conf.diag).toBe("9 + 4 + 2");
    expect(values.t.conf.fpA).toBe("3 + 1");
    expect(values.t.conf.fnA).toBe("1 + 0");
    // the same sums for every class, in class order: B (col 1, row 1) and C (col 2, row 2)
    expect(values.t.conf.fps).toEqual(["3 + 1", "1 + 3", "0 + 1"]);
    expect(values.t.conf.fns).toEqual(["1 + 0", "3 + 1", "1 + 3"]);
    values.conf.cls.forEach((c, i) => {
      expect(values.t.conf.fps[i].split(" + ").reduce((x, y) => x + +y, 0)).toBe(c.fp);
      expect(values.t.conf.fns[i].split(" + ").reduce((x, y) => x + +y, 0)).toBe(c.fn);
    });
    expect(values.t.conf.f1s).toBe("0.7826 (A), 0.5 (B), 0.4444 (C)");
  });
});

describe("binding: the threshold slider", () => {
  const { thr } = values;

  it("eleven rows, from 0 to 1 in steps of 0.1, starting at 0.5", () => {
    expect(thr.rows.map((r) => r.t)).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
    expect(thr.rows[thr.start].t).toBe(0.5);
  });

  it("every row's counts equal a direct count over the ten scores, and the four add to ten", () => {
    for (const r of thr.rows) {
      expect({ tp: r.tp, fp: r.fp, fn: r.fn, tn: r.tn }, `t=${r.t}`).toEqual(cut(r.t));
      expect(r.tp + r.fp + r.fn + r.tn).toBe(10);
      expect(r.flagged).toBe(r.tp + r.fp);
    }
  });

  it("at 0.5: precision 2/3, recall 0.8, F1 0.7273, accuracy 0.7; the outcome words follow the cells", () => {
    const r = thr.rows[thr.start];
    near(r.precision, 4 / 6);
    near(r.recall, 0.8);
    near(r.f, F1(4, 2, 1));
    near(r.accuracy, 0.7);
    expect(r.outcomes).toEqual(["TP", "TP", "FP", "TP", "TP", "FP", "TN", "FN", "TN", "TN"]);
  });

  it("the two prose thresholds: 0.3 gives recall 1 at precision 0.625, 0.8 gives precision 1 at recall 0.4", () => {
    expect([thr.lo.t, thr.hi.t]).toEqual([0.3, 0.8]);
    near(thr.lo.recall, 1);
    near(thr.lo.precision, 5 / 8);
    near(thr.hi.precision, 1);
    near(thr.hi.recall, 0.4);
    expect(n.thr.lo.precision).toBe("0.625");
  });

  it("nothing flagged gives precision 0, not NaN", () => {
    const top = thr.rows.at(-1);
    expect(top.flagged).toBe(0);
    expect(top.precision).toBe(0);
    expect(top.f).toBe(0);
  });

  it("recall never rises with the threshold, and the best F1 is 0.8 at 0.6", () => {
    for (let i = 1; i < thr.rows.length; i += 1) expect(thr.rows[i].recall).toBeLessThanOrEqual(thr.rows[i - 1].recall);
    expect(thr.best.t).toBe(0.6);
    near(thr.best.f, 0.8);
    expect(thr.rows.every((r) => r.f <= thr.best.f)).toBe(true);
  });

  it("precision is not monotone: it falls between two neighbouring thresholds at least once", () => {
    const p = thr.rows.map((r) => r.precision);
    expect(p.some((x, i) => i > 0 && x < p[i - 1])).toBe(true);
  });

  it("every raw number in the bound values is finite", () => {
    for (const x of rawLeaves(values)) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, keyed at index 2", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(2);
  });

  it("the input is the alternative tagger (10 returned, 8 correct, 4 missed), not the worked one", () => {
    expect(compute.input).toEqual({ returned: 10, correct: 8, missed: 4 });
    expect(compute.input).not.toEqual({ returned: values.entity.found, correct: values.entity.correct, missed: values.entity.missed });
  });

  it("the options are the plain mean, TP over TP+FP+FN, the key and precision, in key order", () => {
    expect(compute.optionKeys).toEqual(["mean", "jaccard", "right", "precision"]);
    const p = 8 / 10;
    const r = 8 / 12;
    near(compute.options[0], (p + r) / 2);
    near(compute.options[1], 8 / 14);
    near(compute.options[2], F1(8, 2, 4));
    near(compute.options[3], p);
  });

  it("the options print distinct at 4 dp, the key is 0.7273, and the why for the key prints it", () => {
    const shown = compute.options.map((x) => x.toFixed(4));
    expect(shown).toEqual(["0.7333", "0.5714", "0.7273", "0.8000"]);
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[2], { ...values, input: compute.input })).toContain("0.7273");
  });

  it("the alternative tagger counts: TP 8, FP 2, FN 4, so TP over TP + FP + FN is 8 / 14, printed in the second why", () => {
    expect([values.alt.tp, values.alt.fp, values.alt.fn]).toEqual([8, 2, 4]);
    near(values.alt.p, 0.8);
    near(values.alt.r, 8 / 12);
    expect(fill(cq.why[1], { ...values, input: compute.input })).toContain("8 / (8 + 2 + 4) = 0.5714");
  });

  it("labels are plain words over the input keys and validateCompute is clean", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "8.1.1")).toEqual([]);
  });

  it("a changed data.alt moves every option", () => {
    const d = clone();
    d.data.alt = { returned: 6, correct: 3, missed: 3 };
    const b = bind(d);
    near(b.compute.options[2], F1(3, 3, 3));
    near(b.compute.options[1], 3 / 9);
    expect(b.compute.input.returned).toBe(6);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, answers 3, 1, 2, 0, 2, four options and four whys, no all-of-the-above", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([3, 1, 2, 0, 2]);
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
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words, filled, and names the two thresholds", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("At 0.3 recall is 1 but precision only 0.625");
    expect(filled).toContain("at 0.8 precision is 1 but recall only 0.4");
  });

  it("workItOut is a calc with eight steps; seeIt has eight captions that end in a full stop", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(8);
    expect(subject.seeIt.steps).toHaveLength(8);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(fill(t.s, vals), true), t.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) if (p.math) expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
    }
  });

  it("no source wording on any visible string or bound value", () => {
    for (const x of [subject, bound]) {
      expect(JSON.stringify(x)).not.toMatch(SLIDE_REF);
      expect(JSON.stringify(x)).not.toMatch(EXAM_REF);
    }
  });

  it("no raw TeX outside $...$ in any prose string", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula") continue;
      const plain = t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ");
      expect(plain, t.path).not.toMatch(/[\\^_]/);
      expect(plain, t.path).not.toMatch(/\$/);
    }
  });
});

describe("theory: symbols, table, Remember, reactOnly order", () => {
  const formulas = subject.theory.filter((t) => t.formula !== undefined);

  it("six old items, then three reactOnly items in order: threshold, table, Remember", () => {
    expect(subject.theory).toHaveLength(9);
    expect(subject.theory.slice(0, 6).every((t) => !t.reactOnly)).toBe(true);
    expect(subject.theory.slice(6).every((t) => t.reactOnly === true)).toBe(true);
    expect(subject.theory.slice(6).map((t) => t.label)).toEqual(["Moving the threshold", "Metrics by task", "Remember"]);
  });

  it("four formulas, each with In words and symbols; every symbol's TeX is in its formula; means at most 20 words", () => {
    expect(formulas).toHaveLength(4);
    for (const t of formulas) {
      expect(t.inWords).toMatch(/\S/);
      expect(t.symbols.length).toBeGreaterThan(3);
      for (const s of t.symbols) {
        expect(s.sym).toMatch(/^\$.+\$$/);
        expect(t.formula.includes(s.sym.slice(1, -1).replace(/\\\\/g, "\\")), `${t.label}: ${s.sym}`).toBe(true);
        expect(s.means.trim().split(/\s+/).length).toBeLessThanOrEqual(20);
      }
    }
  });

  it("the F1 item gives the count form and defines TP, FP and FN", () => {
    const f1 = formulas.find((t) => t.label === "F1: one honest number");
    expect(f1.formula).toContain("\\dfrac{2\\,TP}{2\\,TP+FP+FN}");
    expect(f1.symbols.map((x) => x.sym)).toEqual(expect.arrayContaining(["$TP$", "$FP$", "$FN$"]));
    expect(f1.inWords.trim().split(/\s+/).length).toBeLessThanOrEqual(25);
  });

  it("the F1 formula speaks beta without a backslash", () => {
    for (const t of formulas) expect(speakTex(t.formula)).not.toMatch(/\\/);
  });

  it("the table: one owner, five columns, five rows, no digits in the cells but the F1 name", () => {
    const owners = subject.theory.filter((t) => t.table !== undefined);
    expect(owners.map((t) => t.label)).toEqual(["Metrics by task"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(5);
    expect(rows).toHaveLength(5);
    for (const r of rows) {
      expect(r).toHaveLength(cols.length);
      expect(r.join(" ").replace(/F1/g, "")).not.toMatch(/\d|\{\{/);
    }
    expect(rows.map((r) => r[1])).toEqual(["Precision, recall, F1", "Perplexity", "BLEU", "ROUGE", "Recall@K, Precision@K"]);
  });

  it("Remember is last, six placeholder-free points, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(6);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("the threshold item prints live recall, precision and the F1 peak", () => {
    const text = fill(subject.theory[6].points.join(" "), values);
    expect(text).toContain("a threshold of 0.3 gives recall 1 at precision 0.625");
    expect(text).toContain("0.8 gives precision 1 at recall 0.4");
    expect(text).toContain("F1 peaks between them: 0.8 at 0.6.");
  });

  it("every Theory point is at most 60 words once filled", () => {
    for (const t of subject.theory) for (const p of t.points ?? []) expect(fill(p, values).replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length, p).toBeLessThanOrEqual(60);
  });
});

describe("exam: two old problems, mark by mark, no new problems", () => {
  const mark = (p) => (p.answer.match(/(?:^|\s)1 mark:/g) ?? []).length;

  it("two problems of 10 marks each, none reactOnly (not an Important subject)", () => {
    expect(subject.exam).toHaveLength(2);
    expect(subject.exam.some((p) => p.reactOnly)).toBe(false);
    for (const p of subject.exam) expect(p.parts.reduce((a, x) => a + x.marks, 0), p.prompt).toBe(10);
    expect(subject.exam.map((p) => p.parts.map((x) => x.marks))).toEqual([[3, 3, 4], [3, 3, 4]]);
  });

  it("every answer starts '1 mark:' and has exactly one '1 mark:' per mark", () => {
    for (const p of subject.exam) {
      for (const part of p.parts) {
        expect(part.answer.startsWith("1 mark:"), part.ask).toBe(true);
        expect(mark(part), part.ask).toBe(part.marks);
      }
    }
  });

  it("prompts and asks stay placeholder-free (the old page passes them through)", () => {
    for (const p of subject.exam) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const part of p.parts) expect(part.ask).not.toMatch(/\{\{/);
    }
  });

  it("six checkers expect the hand values, in the order each label names them", () => {
    const keys = subject.exam.flatMap((p) => p.parts.map((x) => x.check?.expectedKey));
    expect(keys).toEqual(["exEntityCounts", "exEntityPR", "exEntityF1", "exConfAccMicro", "exConfClassA", "exConfMacro"]);
    expect(values.exEntityCounts).toEqual([6, 2, 4]);
    near(values.exEntityPR[0], 0.75);
    near(values.exEntityPR[1], 0.6);
    near(values.exEntityF1, 2 / 3);
    near(values.exConfAccMicro[0], 0.625);
    near(values.exConfAccMicro[1], 0.625);
    near(values.exConfClassA[0], 9 / 13);
    near(values.exConfClassA[1], 0.9);
    near(values.exConfMacro, (F1(9, 4, 1) + F1(4, 4, 4) + F1(2, 1, 4)) / 3);
  });

  it("every check has a plain-words label and steps that fill", () => {
    for (const part of subject.exam.flatMap((p) => p.parts).filter((x) => x.check)) {
      expect(part.check.label).not.toMatch(/\{\{|\\/);
      for (const s of part.check.steps) expect(fill(s, values)).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("the filled answers print the worked numbers", () => {
    const [a, b] = subject.exam;
    expect(fill(a.parts[2].answer, values)).toContain("F1 = 0.9 / 1.35 = 0.6667.");
    expect(fill(b.parts[0].answer, values)).toContain("9 + 4 + 2 = 15 of 24");
    expect(fill(b.parts[2].answer, values)).toContain("macro F1 = 0.5757");
  });
});

describe("trainer (Practise)", () => {
  const T = subject.trainer;

  it("part marks add up to the question's 10, and every part has earn text", () => {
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
    expect(worked).toContain("P = 6/8 = 0.75, R = 6/10 = 0.6, F1 = 2 × 0.75 × 0.6 / (0.75 + 0.6) = 0.6667");
    expect(f.ent.f).toBe("0.6667");
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const old = subject.theory.filter((t) => !t.reactOnly);
  const oldText = [
    ...old.flatMap((t) => [t.inWords ?? "", ...(t.points ?? []), ...(t.pitfalls ?? []).flatMap((p) => [p.lead, p.text])]),
    ...subject.exam.flatMap((p) => [p.prompt, ...p.parts.flatMap((x) => [x.ask])]),
    subject.trainer.question,
    ...subject.trainer.parts.flatMap((p) => [p.answer, p.earn]),
    ...subject.trainer.mistakes,
  ].join("\n");
  const found = [...oldText.replace(/\{\{[^}]*\}\}/g, "#").matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);

  // Each decimal typed in the old prose, with the core or data value it must equal.
  const DECIMALS = [
    ["0.95", values.imb.accuracy],
    ["0.75", values.ent.precision],
    ["0.6", values.ent.recall],
    ["1.35", values.ent.sumPR],
    ["0.6667", +values.ent.f.toFixed(4)],
    ["0.01", subject.data.harmonic.r],
    ["0.0198", +values.harmonic.f.toFixed(4)],
    ["0.505", values.harmonic.mean],
  ];
  // Whole numbers typed in the old prose that are data fields.
  const COUNTS = [
    ["8", subject.data.entity.found],
    ["6", subject.data.entity.correct],
    ["4", subject.data.entity.missed],
    ["2", values.ent.fp],
    ["10", values.ent.real],
    ["100", subject.data.imbalance.n],
    ["5", subject.data.imbalance.positives],
  ];
  const STRUCTURAL = ["0.001", "2.2"]; // the 0.001 tolerance and the subject number 2.2.4

  it("every typed decimal equals its core or data value", () => {
    for (const [lit, v] of DECIMALS) {
      expect(Math.abs(v - Number(lit)), lit).toBeLessThan(1e-9);
      expect(found.includes(lit), `${lit} is listed but not in the old prose`).toBe(true);
    }
  });

  it("every typed whole number that carries a fact is a data field or a computed count", () => {
    for (const [lit, v] of COUNTS) {
      expect(v, lit).toBe(Number(lit));
      expect(found.includes(lit), lit).toBe(true);
    }
  });

  it("no other decimal appears in the old prose", () => {
    const known = new Set([...DECIMALS.map((r) => r[0]), ...STRUCTURAL]);
    expect(found.filter((x) => x.includes(".") && !known.has(x))).toEqual([]);
  });

  it("the old exam answers that the old page does not override carry no typed number: all of them use placeholders", () => {
    for (const p of subject.exam) for (const part of p.parts) expect(part.answer).toMatch(/\{\{/);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed entity count moves the worked tagger's scores", () => {
    const d = clone();
    d.data.entity = { found: 10, correct: 5, missed: 5 };
    const b = bind(d).values;
    near(b.ent.precision, 0.5);
    near(b.ent.recall, 0.5);
    expect(b.ent.fp).toBe(5);
    expect(b.exEntityCounts).toEqual([5, 5, 5]);
  });

  it("a changed matrix moves the class scores, the macro F1 and the weakest class", () => {
    const d = clone();
    d.data.confusion.matrix = [[1, 1, 1], [1, 1, 1], [0, 0, 9]];
    const b = bind(d).values;
    expect(b.conf.trace).toBe(11);
    expect(b.conf.weak).not.toBe("C");
    expect(b.conf.macro.f).not.toBeCloseTo(values.conf.macro.f, 4);
  });

  it("a changed score or label moves the threshold rows", () => {
    const d = clone();
    d.data.scored.items[2].spam = 1;
    const b = bind(d).values;
    expect(b.thr.rows[5].tp).toBe(values.thr.rows[5].tp + 1);
    expect(b.thr.rows[5].fp).toBe(values.thr.rows[5].fp - 1);
  });

  it("a threshold that is not a slider step throws", () => {
    const d = clone();
    d.data.scored.lo = 0.35;
    expect(() => bind(d)).toThrow(/not a slider step/);
  });
});
