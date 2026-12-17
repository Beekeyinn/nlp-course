// 8.2.1 binding, content, compute, exam, typed-literal guard (R38), data-driven inputs.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u8/text/u8-2-1.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u8-2-1.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n } = values;
const near = (a, b) => expect(a).toBeCloseTo(b, 12);
const clone = () => structuredClone(subject);

// closed forms by hand, not read back from core. Full 0.92; (without, only): The .91 .50, film .90 .52, was .92 .50, not .40 .85, good .88 .30
const COMP = [0.01, 0.02, 0, 0.52, 0.04]; // 0.92 minus the probability without the word
const SUFF = [0.42, 0.4, 0.42, 0.07, 0.62]; // 0.92 minus the probability with only the word
const ALT = { sufficiency: 0.88 - 0.8, right: 0.88 - 0.3, gap: 0.8 - 0.3, withoutTop: 0.3 };
const X = { c: 0.95 - 0.35, s: 0.95 - 0.9 };
const Y = { c: 0.95 - 0.88, s: 0.95 - 0.4 };

describe("registry wiring", () => {
  it("the registry loads this subject, binds it, and lazy-loads both figures", async () => {
    await expectRegistryWired("u8-2-1");
  });
});

describe("binding: the worked review", () => {
  it("comprehensiveness 0.52 and sufficiency 0.07 from 0.92, 0.40 and 0.85", () => {
    near(values.deletion.comprehensiveness, 0.52);
    near(values.deletion.sufficiency, 0.07);
    expect(f.deletion.comprehensiveness).toBe("0.5200");
    expect(f.deletion.sufficiency).toBe("0.0700");
    expect(n.deletion.sufficiency).toBe("0.07");
    expect(n.del.withoutTop).toBe("0.4");
  });

  it("the explainer names not, the first of its ranking, and it is the review's fourth word", () => {
    expect(values.top).toBe("not");
    expect(values.ranking).toEqual(["not", "good", "film", "The", "was"]);
    expect(values.review).toEqual(["The", "film", "was", "not", "good"]);
    expect(values.topIndex).toBe(3);
    expect(values.count).toBe(5);
  });

  it("each word's drops equal the closed forms, and the named word is the worked deletion", () => {
    values.words.forEach((w, i) => {
      near(w.comprehensiveness, COMP[i]);
      near(w.sufficiency, SUFF[i]);
    });
    near(values.words[3].without, 0.4);
    near(values.words[3].only, 0.85);
  });

  it("the least important word is was: removing it leaves 0.92", () => {
    expect(values.least.word).toBe("was");
    expect(n.least.without).toBe("0.92");
  });

  it("the attention demo: two weight sets, both give [0.5, 0.5]", () => {
    expect(values.att.out1).toEqual([0.5, 0.5]);
    expect(values.att.out2).toEqual([0.5, 0.5]);
    expect(values.t.att.out1).toBe("[0.5, 0.5]");
    expect(values.t.att.w1).toBe("[0.5, 0.5, 0]");
    expect(values.t.att.w2).toBe("[0, 0, 1]");
  });

  it("the two explainers of the theory comparison: not leads on both scores", () => {
    expect(values.cmp.x.word).toBe("not");
    expect(values.cmp.y.word).toBe("good");
    near(values.cmp.x.comprehensiveness, 0.52);
    near(values.cmp.y.comprehensiveness, 0.04);
    near(values.cmp.x.sufficiency, 0.07);
    near(values.cmp.y.sufficiency, 0.62);
  });

  it("strings: the word lists", () => {
    expect(values.t.ranking).toBe("not, good, film, The, was");
    expect(values.t.words).toBe("The, film, was, not, good");
    expect(values.t.without).toBe("The film was good");
  });

  it("every number in the bound values is finite", () => {
    for (const x of rawLeaves(values)) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("compute question (Check index 1)", () => {
  const cq = subject.check[1];

  it("is the one compute question, with its answer at index 1", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(1);
  });

  it("input is the alternative review, not the worked one", () => {
    expect(compute.input).toEqual({ full: 0.88, withoutTop: 0.3, onlyTop: 0.8 });
    expect(compute.input.full).not.toBe(subject.data.deletion.full);
  });

  it("options are the sufficiency, the key, the gap of the reduced scores and the reduced score, in key order", () => {
    expect(compute.optionKeys).toEqual(["sufficiency", "right", "gap", "withoutTop"]);
    near(compute.options[0], ALT.sufficiency);
    near(compute.options[1], ALT.right);
    near(compute.options[2], ALT.gap);
    near(compute.options[3], ALT.withoutTop);
  });

  it("every option prints distinct, the key is 0.5800, and its why prints it", () => {
    const shown = compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)));
    expect(shown).toEqual(["0.0800", "0.5800", "0.5000", "0.3000"]);
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[1], { ...values, input: compute.input })).toContain("0.5800");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "8.2.1")).toEqual([]);
  });

  it("a changed data.alt moves every option", () => {
    const d = structuredClone(subject);
    d.data.alt = { full: 0.9, withoutTop: 0.2, onlyTop: 0.7 };
    const b = bind(d);
    near(b.compute.options[1], 0.7);
    near(b.compute.options[0], 0.2);
    near(b.compute.options[2], 0.5);
    expect(b.compute.input.full).toBe(0.9);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions with answers 2, 1, 3, 0, 2 and no all-of-the-above", () => {
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each question's Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      expect(q.why, `check ${i}`).toHaveLength(4);
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("no keyed option is guessable by length: at most 1.25 times the mean of the others and 10 percent over the longest", () => {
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

  it("every string fills against the bound values (the compute question also needs its input)", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words and has no leftover braces once filled", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("a comprehensiveness of 0.52");
    expect(filled).toContain("a sufficiency of 0.07");
  });

  it("workItOut is a calc with eight steps; seeIt has seven captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(8);
    expect(subject.seeIt.steps).toHaveLength(7);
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
      for (const p of splitMath(fill(t.s, vals))) {
        if (p.math) expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("the theory formula speaks without a backslash or the word setminus", () => {
    const formula = subject.theory.find((t) => t.formula !== undefined).formula;
    expect(speakTex(formula)).not.toMatch(/\\|setminus/);
    for (const s of subject.theory.find((t) => t.formula !== undefined).symbols) expect(speakTex(s.sym.slice(1, -1))).not.toMatch(/\\|setminus/);
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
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

describe("theory: formula, symbols, table, Remember, reactOnly order", () => {
  const formulas = () => subject.theory.filter((t) => t.formula !== undefined);
  const labels = subject.theory.map((t) => t.label);

  it("eight old items, then three reactOnly items in order: comparison, table, Remember", () => {
    expect(subject.theory).toHaveLength(11);
    expect(subject.theory.slice(0, 8).every((t) => !t.reactOnly)).toBe(true);
    expect(subject.theory.slice(8).every((t) => t.reactOnly === true)).toBe(true);
    expect(labels.slice(8)).toEqual(["Comparing two explainers", "Families of explanation methods compared", "Remember"]);
  });

  it("two formulas (the attention output, the deletion scores), each with its In words line and symbols; every symbol is in the formula and has at most 20 words", () => {
    expect(formulas()).toHaveLength(2);
    expect(formulas().map((t) => t.label)).toEqual(["Is attention an explanation?", "Test faithfulness with deletion"]);
    for (const t of formulas()) {
      expect(t.inWords).toMatch(/\S/);
      expect(t.symbols.length).toBeGreaterThan(3);
      for (const s of t.symbols) {
        expect(s.sym).toMatch(/^\$.+\$$/);
        expect(t.formula.includes(s.sym.slice(1, -1)), s.sym).toBe(true);
        expect(s.means.trim().split(/\s+/).length).toBeLessThanOrEqual(20);
      }
    }
  });

  it("the table: one owner, five columns, six rows, no digits in the cells", () => {
    const owners = subject.theory.filter((t) => t.table !== undefined);
    expect(owners.map((t) => t.label)).toEqual(["Families of explanation methods compared"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(5);
    expect(rows).toHaveLength(6);
    for (const r of rows) {
      expect(r).toHaveLength(cols.length);
      expect(r.join(" ")).not.toMatch(/\d|\{\{/);
    }
  });

  it("the table lists the six families of the text's own list", () => {
    const rows = subject.theory.find((t) => t.table).table.rows.map((r) => r[0].toLowerCase());
    expect(rows).toEqual(["attention visualisation", "feature attribution", "probing", "counterfactuals", "example-based", "written rationale"]);
  });

  it("Remember is last, six points, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points.length).toBeGreaterThanOrEqual(4);
    expect(last.points.length).toBeLessThanOrEqual(6);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("the comparison item prints the two explainers' scores and states which leads", () => {
    const text = fill(subject.theory[8].points.join(" "), values);
    expect(text).toContain("X names “not”: removing it leaves 0.4, and keeping only it leaves 0.85.");
    expect(text).toContain("Y names “good”: removing it leaves 0.88, and keeping only it leaves 0.3.");
    expect(text).toContain("X has the higher comprehensiveness, 0.52 against 0.04, and the lower sufficiency, 0.07 against 0.62");
  });
});

describe("exam: old problems kept, two new problems appended", () => {
  const old = subject.exam.filter((p) => !p.reactOnly);
  const added = subject.exam.filter((p) => p.reactOnly);
  const mark = (p) => (p.answer.match(/(?:^|\s)1 mark:/g) ?? []).length;

  it("two old problems first, then two reactOnly problems of 10 marks each", () => {
    expect(subject.exam).toHaveLength(4);
    expect(old).toHaveLength(2);
    expect(subject.exam.slice(2).every((p) => p.reactOnly === true)).toBe(true);
    for (const p of subject.exam) expect(p.parts.reduce((a, x) => a + x.marks, 0), p.prompt).toBe(10);
  });

  it("every part answer is mark by mark: one '1 mark:' per mark", () => {
    for (const p of subject.exam) for (const part of p.parts) expect(mark(part), part.ask).toBe(part.marks);
  });

  it("old prompts and asks stay literal (the old page passes them through)", () => {
    for (const p of old) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const part of p.parts) expect(part.ask).not.toMatch(/\{\{/);
    }
  });

  it("the old answers that the old page does not override stay placeholder-free: [0][2], [1][0], [1][2]", () => {
    for (const [i, j] of [[0, 2], [1, 0], [1, 2]]) expect(old[i].parts[j].answer, `${i}.${j}`).not.toMatch(/\{\{/);
  });

  it("the old checks: only [0][0] carries one, and its expected numbers are 0.52 and 0.07", () => {
    expect(old[0].parts[0].check.expectedKey).toBe("exDeletion");
    expect(old.flatMap((p) => p.parts).filter((p) => p.check)).toHaveLength(1);
    near(values.exDeletion[0], 0.52);
    near(values.exDeletion[1], 0.07);
  });

  it("every check resolves to finite numbers, with steps that fill", () => {
    for (const p of subject.exam) {
      for (const part of p.parts.filter((x) => x.check)) {
        const exp = values[part.check.expectedKey];
        expect(Array.isArray(exp) && exp.every(Number.isFinite), part.check.expectedKey).toBe(true);
        for (const s of part.check.steps) expect(fill(s, values)).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  it("the new problem's inputs: X 0.60 and 0.05, Y 0.07 and 0.55, in the order the label names them", () => {
    expect(values.exTwo).toHaveLength(4);
    near(values.exTwo[0], X.c);
    near(values.exTwo[1], X.s);
    near(values.exTwo[2], Y.c);
    near(values.exTwo[3], Y.s);
    expect(values.n.exam2.x.comprehensiveness).toBe("0.6");
    expect(values.n.exam2.x.sufficiency).toBe("0.05");
    expect(values.n.exam2.y.comprehensiveness).toBe("0.07");
    expect(values.n.exam2.y.sufficiency).toBe("0.55");
  });

  it("the new problem's prompt and answers fill to the typed inputs", () => {
    const prompt = fill(added[0].prompt, values);
    expect(prompt).toContain("P(negative) = 0.95");
    expect(prompt).toContain("removing it gives 0.35, and keeping only it gives 0.9");
    expect(fill(added[0].parts[0].answer, values)).toContain("X comprehensiveness = 0.95 - 0.35 = 0.6.");
    expect(fill(added[0].parts[1].answer, values)).toContain("against 0.07 for Y's word");
  });

  it("the second old problem's overridden answer prints the attention demo vectors", () => {
    const text = fill(old[1].parts[1].answer, values);
    expect(text).toContain("A = [1, 0], B = [0, 1] and D = [0.5, 0.5]");
    expect(text).toContain("give the output [0.5, 0.5]");
  });

  it("a changed data.exam2 moves the checks", () => {
    const d = structuredClone(subject);
    d.data.exam2.x = { without: 0.25, only: 0.8 };
    const b = bind(d);
    near(b.values.exTwo[0], 0.7);
    near(b.values.exTwo[1], 0.15);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const theory = subject.theory.filter((t) => !t.reactOnly);
  const oldText = [
    ...theory.flatMap((t) => [t.inWords ?? "", ...(t.points ?? []), ...(t.pitfalls ?? []).flatMap((p) => [p.lead, p.text])]),
    ...subject.exam.filter((p) => !p.reactOnly).flatMap((p) => [p.prompt, ...p.parts.flatMap((x) => [x.ask, x.answer])]),
  ].join("\n");
  const LITERALS = [
    ["0.92", subject.data.deletion.full, 0.92],
    ["0.40", subject.data.deletion.withoutTop, 0.4],
    ["0.85", subject.data.deletion.onlyTop, 0.85],
    ["0.52", values.deletion.comprehensiveness, 0.52],
    ["0.07", values.deletion.sufficiency, 0.07],
    ["2019", values.cites.jainWallace, 2019],
  ];
  const found = [...oldText.replace(/\{\{[^}]*\}\}/g, "#").matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);

  it("every typed number equals its data field or computed value", () => {
    for (const [lit, bound, closed] of LITERALS) {
      expect(Math.abs(bound - Number(lit)), lit).toBeLessThan(1e-9);
      expect(Math.abs(closed - Number(lit)), lit).toBeLessThan(1e-9);
      expect(found.includes(lit), `${lit} is listed but not in the old prose`).toBe(true);
    }
  });

  // structural: "1 mark:" lead-ins, 10-mark totals
  const STRUCTURAL = ["1", "10"];

  it("no other number appears in the old prose", () => {
    const known = new Set([...LITERALS.map((r) => r[0]), ...STRUCTURAL]);
    expect(found.filter((x) => !known.has(x))).toEqual([]);
  });

  it("the review says 0.92 in both places: data.sentence.probability and the deletion example (R-U8-4)", () => {
    expect(subject.data.sentence.probability).toBe(subject.data.deletion.full);
    expect(subject.theory[0].points[0]).toContain("negative with 0.92");
    expect(JSON.stringify([subject.theory, subject.exam, subject.intuition, subject.check, subject.data.sentence])).not.toContain("0.91");
  });

  it("both cited years are pinned in data.cites", () => {
    expect(subject.data.cites).toEqual({ jainWallace: 2019, wiegreffePinter: 2019 });
    expect(oldText).toContain("Jain and Wallace (2019)");
    expect(oldText).toContain("Wiegreffe and Pinter (2019)");
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed perWord entry moves the word's scores and the least word", () => {
    const d = structuredClone(subject);
    d.data.perWord[0].without = 0.5;
    const b = bind(d);
    near(b.values.words[0].comprehensiveness, 0.42);
    expect(b.values.least.word).toBe("was");
    d.data.perWord[2].without = 0.3;
    expect(bind(d).values.least.word).toBe("film");
  });

  it("a changed ranking moves the named word, and a named word that disagrees with data.deletion throws", () => {
    const d = structuredClone(subject);
    d.data.explainer.ranking = ["good", "not", "film", "The", "was"];
    expect(() => bind(d)).toThrow(/named word/);
  });

  it("a probability that differs between data.sentence and data.deletion throws", () => {
    const d = structuredClone(subject);
    d.data.sentence.probability = 0.91;
    expect(() => bind(d)).toThrow(/agree/);
  });

  it("a ranking that drops a word throws", () => {
    const d = structuredClone(subject);
    d.data.explainer.ranking = ["not", "good", "film", "The", "film"];
    expect(() => bind(d)).toThrow(/each review word once/);
  });

  it("an explainer pair where X leads on comprehensiveness but not on sufficiency throws", () => {
    const d = clone();
    d.data.compare = { x: "good", y: "The" };
    expect(() => bind(d)).toThrow(/X must lead/);
  });

  it("a changed second weight set moves the second output and leaves the first", () => {
    const d = clone();
    d.data.attentionDemo.weightsTwo = { A: 1, B: 0, D: 0 };
    const b = bind(d).values;
    expect(b.att.out1).toEqual([0.5, 0.5]);
    expect(b.att.out2).toEqual([1, 0]);
  });

  it("an explainer pair where Y leads throws, so the comparison prose cannot lie", () => {
    const d = structuredClone(subject);
    d.data.compare = { x: "good", y: "not" };
    expect(() => bind(d)).toThrow(/X must lead/);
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

  it("the trainer is placeholder-free and its typed numbers equal the deletion maths (R38)", () => {
    expect(JSON.stringify(T)).not.toMatch(/\{\{/);
    const all = [T.question, ...T.parts.flatMap((p) => [p.answer, p.earn]), ...T.mistakes].join("\n");
    const found = [...all.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]).filter((x) => x.includes("."));
    expect([...new Set(found)].sort()).toEqual(["0.07", "0.40", "0.52", "0.85", "0.92"]);
    near(values.deletion.comprehensiveness, 0.92 - 0.4);
    near(values.deletion.sufficiency, 0.92 - 0.85);
  });
});

describe("check 5: the faithfulness verdict only, apart from the compute question on comprehensiveness", () => {
  const q = subject.check[4];

  it("is keyed at index 2 and never asks about the two scores", () => {
    expect(q.answer).toBe(2);
    expect([q.q, ...q.options].join(" ")).not.toMatch(/comprehensiveness|sufficiency/i);
    expect(q.options[2]).toMatch(/really relies on this word/);
  });

  it("its Correct entry prints the probability left after removing the top word", () => {
    expect(fill(q.why[2], values)).toContain(`leaves ${n.del.withoutTop}`);
  });
});

describe("Work it out wording fixes", () => {
  const { values } = bound;
  const filled = (x) => fill(x, values);
  it("the last reading step states the verdict in words, and the numbers back it", () => {
    const calc = filled(subject.workItOut.steps[6].calc);
    expect(calc).toContain("high drop on removal, low drop when kept alone: the rationale is faithful");
    expect(values.deletion.comprehensiveness).toBeGreaterThan(values.deletion.sufficiency);
  });

  it("the comprehensiveness formula breaks after the equals sign", () => {
    expect(subject.workItOut.steps[3].formula.split("\n")).toHaveLength(2);
  });
});
