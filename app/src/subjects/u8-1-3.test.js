// 8.1.3 binding, content, compute, exam, trainer, typed-literal guard (R38), data-driven inputs, registry wiring.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u8/text/u8-1-3.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u8-1-3.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n, t } = values;
const near = (a, b) => expect(a).toBeCloseTo(b, 12);
const clone = () => structuredClone(subject);

// Hand work, not read back from core. F1 of recall and precision.
const F = (r, p) => (2 * r * p) / (r + p);

describe("registry wiring", () => {
  it("the registry loads this subject, binds it, and lazy-loads both figures", async () => {
    await expectRegistryWired("u8-1-3");
  });

  it("has a trainer and an exam", () => {
    expect(subject.trainer).toBeDefined();
    expect(subject.exam.length).toBeGreaterThan(0);
  });
});

describe("binding: the four example pairs", () => {
  it("the cat was on the mat: 5 of 6 words, recall and precision 5/6; bigrams 3 of 5; LCS 5", () => {
    const w = values.was;
    expect([w.r1.match, w.r1.refTotal, w.r1.candTotal]).toEqual([5, 6, 6]);
    near(w.r1.recall, 5 / 6);
    near(w.r1.precision, 5 / 6);
    expect([w.r2.match, w.r2.refTotal]).toEqual([3, 5]);
    near(w.r2.recall, 0.6);
    expect(w.l.lcs).toBe(5);
    expect(t.was.shared1).toBe("the, cat, on, the, mat");
    expect(t.was.shared2).toBe("the cat, on the, the mat");
  });

  it("the short candidate: recall 5/6, precision 1, ROUGE-2 recall 3/5, ROUGE-L F1 10/11", () => {
    const s = values.short;
    near(s.r1.recall, 5 / 6);
    near(s.r1.precision, 1);
    near(s.r2.recall, 3 / 5);
    near(s.r2.precision, 3 / 4);
    near(s.l.f, F(5 / 6, 1));
    expect(s.l.m).toBe(6);
    expect(s.l.n).toBe(5);
  });

  it("the swapped pair: ROUGE-1 recall 1, ROUGE-2 recall 4/5, LCS 4, ROUGE-L recall, precision and F1 4/6", () => {
    const w = values.swap;
    near(w.r1.recall, 1);
    near(w.r2.recall, 0.8);
    expect(w.l.lcs).toBe(4);
    near(w.l.recall, 4 / 6);
    near(w.l.precision, 4 / 6);
    near(w.l.f, 4 / 6);
    expect(t.swap.lcsWords).toBe("the sat on the");
  });

  it("police killed the gunman: recall 3/4, precision 3/6, F1 0.6; ROUGE-2 recall 1/3; ROUGE-L 2/4, 2/6, 0.4", () => {
    const p = values.police;
    near(p.r1.recall, 0.75);
    near(p.r1.precision, 0.5);
    near(p.r1.f, F(0.75, 0.5));
    near(p.r2.recall, 1 / 3);
    expect(p.l.lcs).toBe(2);
    near(p.l.recall, 0.5);
    near(p.l.precision, 1 / 3);
    near(p.l.f, 0.4);
  });

  it("the flood pair of the new problem: ROUGE-1 1, 5/6, 10/11; ROUGE-2 recall 1/2; LCS 2 with 2/5, 2/6, 4/11", () => {
    const x = values.flood;
    near(x.r1.recall, 1);
    near(x.r1.precision, 5 / 6);
    near(x.r1.f, F(1, 5 / 6));
    near(x.r2.recall, 0.5);
    expect(x.l.lcs).toBe(2);
    near(x.l.recall, 0.4);
    near(x.l.precision, 1 / 3);
    near(x.l.f, F(0.4, 1 / 3));
    expect(f.flood.l.f).toBe("0.3636");
  });

  it("ROUGE-2 never exceeds ROUGE-1 on any pair, and ROUGE-L never exceeds ROUGE-1 recall", () => {
    for (const k of ["was", "short", "swap", "police", "flood"]) {
      expect(values[k].r2.recall, k).toBeLessThanOrEqual(values[k].r1.recall);
      expect(values[k].l.recall, k).toBeLessThanOrEqual(values[k].r1.recall + 1e-12);
    }
  });

  it("BLEU-2 of the short pair is on the same pair as the ROUGE line: P1 1, P2 3/4, BP exp(1 - 6/5), 0.709", () => {
    const b = values.bleu;
    expect([b.c, b.r, b.c1, b.t1, b.c2, b.t2]).toEqual([5, 6, 5, 5, 3, 4]);
    near(b.bp, Math.exp(1 - 6 / 5));
    near(b.bleu2, Math.exp(1 - 6 / 5) * Math.sqrt(0.75));
    expect(f.bleu.bleu2).toBe("0.7090");
  });

  it("every raw number in the bound values is finite", () => {
    for (const x of rawLeaves(values)) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("binding: the LCS table of the step-through pair", () => {
  const L = values.lcs;

  it("6 reference rows by 5 candidate columns, length 5", () => {
    expect([L.m, L.n, L.length]).toEqual([6, 5, 5]);
    expect(L.ref).toEqual(["the", "cat", "sat", "on", "the", "mat"]);
    expect(L.cand).toEqual(["the", "cat", "on", "the", "mat"]);
  });

  it("every row of the table, filled by hand with the match and max rules", () => {
    expect(L.table).toEqual([
      [0, 0, 0, 0, 0, 0],
      [0, 1, 1, 1, 1, 1],
      [0, 1, 2, 2, 2, 2],
      [0, 1, 2, 2, 2, 2],
      [0, 1, 2, 3, 3, 3],
      [0, 1, 2, 3, 4, 4],
      [0, 1, 2, 3, 4, 5],
    ]);
  });

  it("the traceback path ends at the last cell and reaches the start; sat is skipped", () => {
    expect(L.path.at(0)).toEqual([6, 5]);
    expect(L.path.at(-1).some((x) => x === 0)).toBe(true);
    expect(t.lcs.words).toBe("the cat on the mat");
    expect(L.matches).toHaveLength(5);
  });

  it("the row sentences name the matches by candidate position and the row's end value", () => {
    expect(t.lcs.row).toHaveLength(6);
    expect(t.lcs.row[0]).toBe("Row 1, the: matches candidate word 1 and word 4, and the row ends at 1.");
    expect(t.lcs.row[2]).toBe("Row 3, sat: no candidate match, and the row ends at 2.");
    expect(t.lcs.row[5]).toBe("Row 6, mat: matches candidate word 5, and the row ends at 5.");
  });

  it("the Work it out grid prints one line per reference word with the table's numbers", () => {
    const lines = t.lcs.grid.split("\n");
    expect(lines).toHaveLength(7);
    expect(lines[0]).toMatch(/the\s+cat\s+on\s+the\s+mat/);
    expect(lines[6].trim().endsWith("5")).toBe(true);
  });

  it("a step-through pair that is not the short example throws", () => {
    const d = clone();
    d.data.lcsStep.candidate = "the cat sat";
    expect(() => bind(d)).toThrow(/short example pair/);
  });
});

describe("binding: the Intuition build", () => {
  it("the reference words, the swap positions and the word that starts off", () => {
    expect(values.build).toEqual({ words: ["the", "cat", "sat", "on", "the", "mat"], swap: [1, 5], off: [2] });
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, keyed at index 3", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(3);
  });

  it("the input is the alternative pair (the cat on mat), not a worked one", () => {
    expect(compute.input).toEqual({ candidate: "the cat on mat", reference: "the cat sat on the mat" });
    expect(compute.input.candidate).not.toBe(values.short.cand);
  });

  it("the options are precision, LCS over both lengths, F1 and the recall key, in key order", () => {
    expect(compute.optionKeys).toEqual(["precision", "sumDiv", "f", "right"]);
    near(compute.options[0], 1);
    near(compute.options[1], 4 / 10);
    near(compute.options[2], F(4 / 6, 1));
    near(compute.options[3], 4 / 6);
  });

  it("the options print distinct at 4 dp, the key is 0.6667, and its why prints it", () => {
    const shown = compute.options.map((x) => x.toFixed(4));
    expect(shown).toEqual(["1.0000", "0.4000", "0.8000", "0.6667"]);
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[3], { ...values, input: compute.input })).toContain("4 / 6 = 0.6667");
  });

  it("the question asks for recall, so the key divides the LCS by the reference length", () => {
    expect(cq.q).toMatch(/ROUGE-L recall/);
    expect(cq.options[3]).toMatch(/reference length/);
    expect(cq.options[0]).toMatch(/candidate length/);
  });

  it("labels are plain words over the input keys and validateCompute is clean", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "8.1.3")).toEqual([]);
  });

  it("a changed data.alt moves every option", () => {
    const d = clone();
    d.data.alt = { candidate: "the cat", reference: "the cat sat on the mat" };
    const b = bind(d);
    near(b.compute.options[0], 1);
    near(b.compute.options[1], 2 / 8);
    near(b.compute.options[2], F(2 / 6, 1));
    near(b.compute.options[3], 2 / 6);
    expect(b.compute.input.candidate).toBe("the cat");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, answers 1, 0, 3, 1, 0, four options and four whys, no all-of-the-above", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 0, 3, 1, 0]);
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

  it("the keyed letter varies: the five answers are not all one position", () => {
    expect(new Set(subject.check.map((q) => q.answer)).size).toBeGreaterThanOrEqual(3);
  });

  it("every string fills against the bound values with no brace, undefined or NaN left", () => {
    for (const x of texts(subject).filter((y) => y.key !== "formula")) {
      const out = fill(x.s, valsForPath(x.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, x.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words, filled, and names the swap result", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).toContain("ROUGE-1 recall stays 1");
    expect(filled).toContain("the common subsequence shrinks to 4 words, so ROUGE-L recall falls to 0.6667");
  });

  it("workItOut is a calc with nine steps; seeIt has ten captions, the last nine filled from the table", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(9);
    expect(subject.seeIt.steps).toHaveLength(10);
    for (const st of subject.seeIt.steps) expect(fill(st.caption, values).trim().endsWith(".")).toBe(true);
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
      expect(plain, x.path).not.toMatch(/[\\^_]/);
      expect(plain, x.path).not.toMatch(/\$/);
    }
  });
});

describe("theory: symbols, table, Remember, reactOnly order", () => {
  const formulas = subject.theory.filter((x) => x.formula !== undefined);

  it("seven old items, then two reactOnly items in order: the table, Remember", () => {
    expect(subject.theory).toHaveLength(9);
    expect(subject.theory.slice(0, 7).every((x) => !x.reactOnly)).toBe(true);
    expect(subject.theory.slice(7).every((x) => x.reactOnly === true)).toBe(true);
    expect(subject.theory.slice(7).map((x) => x.label)).toEqual(["BLEU and ROUGE side by side", "Remember"]);
  });

  it("five formulas (the BLEU line is the fifth), each with In words and symbols; every symbol's TeX is in its formula; means at most 20 words", () => {
    expect(formulas).toHaveLength(5);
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

  it("the table: one owner, three columns, six rows; the last row is live from bind", () => {
    const owners = subject.theory.filter((x) => x.table !== undefined);
    expect(owners.map((x) => x.label)).toEqual(["BLEU and ROUGE side by side"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toEqual(["Aspect", "BLEU", "ROUGE"]);
    expect(rows).toHaveLength(6);
    for (const r of rows) expect(r).toHaveLength(3);
    for (const r of rows.slice(0, 5)) expect(r.join(" ")).not.toMatch(/\d|\{\{/);
    const last = rows[5].map((c) => fill(c, values));
    expect(last).toEqual(["Same pair: the cat on the mat", "BLEU-2 0.7090", "ROUGE-1 recall 0.8333, ROUGE-L F1 0.9091"]);
  });

  it("Remember is last, six placeholder-free points, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(6);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((x) => x.label === "Remember")).toHaveLength(1);
  });

  it("every Theory point is at most 60 words once filled", () => {
    for (const x of subject.theory) for (const p of x.points ?? []) expect(fill(p, values).replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length, p).toBeLessThanOrEqual(60);
  });
});

describe("exam: three old problems mark by mark, two reactOnly problems appended", () => {
  const old = subject.exam.filter((p) => !p.reactOnly);
  const added = subject.exam.filter((p) => p.reactOnly);
  const mark = (p) => (p.answer.match(/(?:^|\s)1 mark:/g) ?? []).length;

  it("three old problems then two reactOnly problems, each 10 marks", () => {
    expect(subject.exam).toHaveLength(5);
    expect(old).toHaveLength(3);
    expect(subject.exam.slice(3).every((p) => p.reactOnly === true)).toBe(true);
    for (const p of subject.exam) expect(p.parts.reduce((a, x) => a + x.marks, 0), p.title).toBe(10);
    expect(subject.exam.map((p) => p.parts.map((x) => x.marks))).toEqual([[4, 4, 2], [4, 2, 4], [3, 4, 3], [3, 2, 3, 2], [3, 3, 2, 2]]);
  });

  it("every answer starts '1 mark:' and has exactly one '1 mark:' per mark", () => {
    for (const p of subject.exam) {
      for (const part of p.parts) {
        expect(part.answer.startsWith("1 mark:"), part.ask).toBe(true);
        expect(mark(part), part.ask).toBe(part.marks);
      }
    }
  });

  it("every problem has its own title", () => {
    expect(subject.exam.map((p) => p.title)).toEqual([
      "Recall orientation and ROUGE-L on a swapped pair",
      "ROUGE-1, ROUGE-2 and ROUGE-L on a short summary",
      "BLEU against ROUGE on one pair",
      "Why ROUGE-1 and ROUGE-L can disagree",
      "ROUGE for summarisation: strengths and limits",
    ]);
  });

  it("old prompts and asks, and the old answers the old page does not override, are placeholder-free", () => {
    for (const p of old) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const part of p.parts) expect(part.ask).not.toMatch(/\{\{/);
    }
    for (const [i, j] of [[0, 2], [2, 2]]) expect(old[i].parts[j].answer, `${i}.${j}`).not.toMatch(/\{\{/);
  });

  it("the ten checkers in order, and the expected values equal the hand numbers", () => {
    const keys = subject.exam.flatMap((p) => p.parts.map((x) => x.check?.expectedKey).filter(Boolean));
    expect(keys).toEqual(["exSwapR", "exSwapL", "exPoliceR1", "exPoliceR2", "exPoliceL", "exShortR", "exShortBleu", "exFloodR1", "exFloodR2", "exFloodL"]);
    expect(values.exSwapR).toEqual([1, 0.8]);
    expect(values.exSwapL[0]).toBe(4);
    near(values.exSwapL[1], 4 / 6);
    near(values.exPoliceR1[0], 0.75);
    near(values.exPoliceR1[1], 0.5);
    near(values.exPoliceR1[2], 0.6);
    near(values.exPoliceR2, 1 / 3);
    near(values.exPoliceL[0], 0.5);
    near(values.exPoliceL[1], 1 / 3);
    near(values.exPoliceL[2], 0.4);
    near(values.exShortR[0], 5 / 6);
    near(values.exShortR[1], 1);
    near(values.exShortR[2], 0.6);
    near(values.exShortBleu, Math.exp(1 - 6 / 5) * Math.sqrt(0.75));
    expect(values.exFloodL[0]).toBe(2);
    near(values.exFloodR2, 0.5);
  });

  it("every check resolves to finite numbers, a plain label, and steps that fill", () => {
    for (const part of subject.exam.flatMap((p) => p.parts).filter((x) => x.check)) {
      const exp = values[part.check.expectedKey];
      expect((Array.isArray(exp) ? exp : [exp]).every(Number.isFinite), part.check.expectedKey).toBe(true);
      expect(part.check.label).not.toMatch(/\{\{|\\/);
      for (const s of part.check.steps) expect(fill(s, values)).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("the new problem's prompt names the flood pair and its answers print the LCS and the 4 dp scores", () => {
    expect(fill(added[0].prompt, values)).toContain("Reference summary: heavy rain flooded the valley. Candidate summary: the valley flooded after heavy rain.");
    expect(fill(added[0].parts[2].answer, values)).toContain("length 2");
    expect(fill(added[0].parts[3].answer, values)).toContain("F1 falls to 0.3636");
    expect(added[1].parts.every((p) => !/\{\{/.test(p.answer))).toBe(true);
  });

  it("a changed data.exam2 pair moves the checkers", () => {
    const d = clone();
    d.data.exam2.flood = { ref: "heavy rain flooded the valley", cand: "heavy rain flooded the valley" };
    const b = bind(d).values;
    near(b.exFloodR1[0], 1);
    near(b.exFloodR1[1], 1);
    expect(b.exFloodL[0]).toBe(5);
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

  it("the trainer is placeholder-free and its worked numbers agree with the swapped pair", () => {
    expect(JSON.stringify(T)).not.toMatch(/\{\{/);
    const worked = T.parts.find((p) => p.name === "Worked numeric").answer;
    expect(worked).toContain("recall = 1");
    expect(worked).toContain("recall = 4/5 = 0.8");
    expect(worked).toContain("ROUGE-L F1 = 0.6667");
    expect(f.swap.l.f).toBe("0.6667");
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
  const four = (x) => +x.toFixed(4);

  const DECIMALS = [
    ["0.8333", four(values.was.r1.recall)],
    ["0.6", values.was.r2.recall],
    ["0.75", values.police.r1.recall],
    ["0.5", values.police.r1.precision],
    ["1.0", values.swap.r1.recall],
    ["0.8", values.swap.r2.recall],
    ["0.6667", four(values.swap.l.recall)],
  ];
  const COUNTS = [
    ["4", values.swap.l.lcs],
    ["5", values.short.l.lcs],
    ["3", values.police.r1.match],
    ["6", values.short.l.m],
  ];

  it("every typed decimal equals its core value at the digits typed", () => {
    for (const [lit, v] of DECIMALS) {
      expect(Math.abs(v - Number(lit)), lit).toBeLessThan(1e-9);
      expect(found.includes(lit), `${lit} is listed but not in the old prose`).toBe(true);
    }
  });

  it("the police F1 typed as 0.6 is the same pair's harmonic mean of 0.75 and 0.5", () => {
    near(values.police.r1.f, F(0.75, 0.5));
    expect(oldText).toContain("F1 = 0.6");
  });

  it("the typed whole numbers that carry a fact are computed counts", () => {
    for (const [lit, v] of COUNTS) {
      expect(v, lit).toBe(Number(lit));
      expect(found.includes(lit), lit).toBe(true);
    }
    expect(oldText).toContain("5 of 6 unigrams match");
    expect(oldText).toContain("3/5");
    expect(oldText).toContain("4/6 = 0.6667");
  });

  it("no other decimal appears in the old prose", () => {
    const known = new Set(DECIMALS.map((r) => r[0]));
    expect(found.filter((x) => x.includes(".") && !known.has(x))).toEqual([]);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed example candidate moves its scores", () => {
    const d = clone();
    d.data.examples.find((e) => e.id === "swap").cand = "the cat sat on the mat";
    const b = bind(d).values;
    expect(b.swap.l.lcs).toBe(6);
    near(b.swap.r2.recall, 1);
  });

  it("a changed build pair moves the Intuition words, swap and start-off positions", () => {
    const d = clone();
    d.data.build = { reference: "a b c d", swap: [0, 3], off: [1, 2] };
    expect(bind(d).values.build).toEqual({ words: ["a", "b", "c", "d"], swap: [0, 3], off: [1, 2] });
  });

  it("a changed alt pair moves the keyed option", () => {
    const d = clone();
    d.data.alt = { candidate: "the cat sat on the mat", reference: "the cat sat on the mat" };
    near(bind(d).compute.options[3], 1);
  });

  it("a candidate with no word in common gives zeros, not NaN", () => {
    const d = clone();
    d.data.exam2.flood = { ref: "heavy rain", cand: "light snow" };
    const b = bind(d).values;
    for (const x of rawLeaves(b.flood)) expect(Number.isFinite(x)).toBe(true);
    expect(b.flood.l.f).toBe(0);
  });
});

describe("Work it out wording fixes", () => {
  const { values } = bound;
  const filled = (x) => fill(x, values);
  it("the brevity penalty is capped at 1 in the Theory formula and in the BLEU step", () => {
    const bp = "\\text{BP}=\\min\\big(1,\\,e^{\\,1-r/|\\text{cand}|}\\big)";
    expect(subject.theory.find((t) => t.label === "BLEU against ROUGE, and limits").formula).toContain(bp);
    expect(subject.workItOut.steps[8].formula).toContain(bp);
  });

  it("Part 3 asks for the LCS table in one line and explains the zero row and column", () => {
    const st = subject.workItOut.steps[5];
    expect(filled(st.ask)).toMatch(/^Part 3: LCS table, reference “.+” down the side, candidate “.+” across\.$/);
    expect(st.why).toContain("Row and column 0 are 0");
  });

  it("the table formula is a stack of short lines", () => {
    const lines = subject.workItOut.steps[5].formula.split("\n");
    expect(lines).toHaveLength(5);
  });

  it("r is tied to m in the symbol list", () => {
    const t = subject.theory.find((x) => x.label === "BLEU against ROUGE, and limits");
    expect(t.symbols.find((x) => x.sym === "$r$").means).toContain("same count as m");
  });
});
