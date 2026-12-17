// 9.2.1 hallucination: binding, content, exam checks, compute checks, typed-literal guard (R38), data-driven inputs, old-site additivity.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u9/text/u9-2-1.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { optionText } from "../sections/Check.jsx";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u9-2-1.js";

const bound = bind(subject);
const { values, compute } = bound;
const flat = (v) => [v].flat(Infinity);

// Closed forms worked by hand from the data, never read back from core or bind.
const TOTAL = 5;
const SUPPORTED = 4; // claims 1 to 4; claim 5 (the poet) is not in the passage
const FAITH = SUPPORTED / TOTAL; // 0.8
const RATE = 1 - FAITH; // 0.2
const CHAIN = 0.9 * 0.95; // 0.855
const AGREE = 4 / 5; // 0.8
// Compute question: retrieval 0.85, faithful given retrieval 0.9.
const ALT = { chain: 0.85 * 0.9, mean: (0.85 + 0.9) / 2, weakest: 0.85, fail: 1 - 0.85 * 0.9 };
// Words by hand: "Answer only from the passage and cite it." 8, "Passage:" 1, passage 6 + 11 + 5, "Question:" 1, "Tell me about the Lakeside Library." 6.
const PROMPT_WORDS = 8 + 1 + (6 + 11 + 5) + 1 + 6;
const ANSWER_WORDS = 5 + 4 + 6 + 5 + 7;

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(100);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("5 claims, 4 supported: faithfulness 0.8, rate 0.2, the unsupported claim is number 5", () => {
    expect(values.total).toBe(TOTAL);
    expect(values.supported).toBe(SUPPORTED);
    expect(values.missing).toBe(1);
    expect(values.faith).toBeCloseTo(FAITH, 12);
    expect(values.rate).toBeCloseTo(RATE, 12);
    expect(values.badNo).toBe(5);
    expect(values.n.faith).toBe("0.8");
    expect(values.n.rate).toBe("0.2");
    expect(values.f.faith).toBe("0.8000");
  });

  it("pipeline: 0.9 x 0.95 = 0.855 and agreement 4/5 = 0.8", () => {
    expect(values.rag.chain).toBeCloseTo(CHAIN, 12);
    expect(values.n.rag).toEqual({ retrieval: "0.9", gen: "0.95", chain: "0.855" });
    expect(values.agreement).toBeCloseTo(AGREE, 12);
    expect(values.n.agreement).toBe("0.8");
    expect(values.s.pct).toBe("85.5");
  });

  it("text counts: 3 passage sentences, a prompt of 38 words, an answer of 27 words", () => {
    expect(values.sentences).toBe(3);
    expect(values.promptWords).toBe(PROMPT_WORDS);
    expect(values.answerWords).toBe(ANSWER_WORDS);
  });

  it("the 32 claim combinations: every mask counts its own set bits", () => {
    expect(values.combos).toHaveLength(32);
    values.combos.forEach((c, m) => {
      let bits = 0;
      for (let i = 0; i < TOTAL; i += 1) bits += (m >> i) & 1;
      expect(c.supported, `mask ${m}`).toBe(bits);
      expect(c.faith, `mask ${m}`).toBeCloseTo(bits / TOTAL, 12);
      expect(c.rate, `mask ${m}`).toBeCloseTo(1 - bits / TOTAL, 12);
    });
    expect(values.mask).toBe(0b01111); // claims 1 to 4 supported
    expect(values.combos[values.mask].faith).toBeCloseTo(FAITH, 12);
  });

  it("slider grid: 11 stops from 0.5 to 1, every cell the product of its pair, start at 0.9 and 0.95", () => {
    const { stops, chain, start } = values.grid;
    expect(stops).toHaveLength(11);
    expect(stops[0]).toBe(0.5);
    expect(stops.at(-1)).toBe(1);
    expect(chain).toHaveLength(11);
    stops.forEach((r, i) =>
      stops.forEach((g, j) => {
        expect(chain[i][j], `${r} x ${g}`).toBeCloseTo(r * g, 12);
      }),
    );
    expect(stops[start[0]]).toBe(0.9);
    expect(stops[start[1]]).toBe(0.95);
    expect(values.n.grid.chain[start[0]][start[1]]).toBe("0.855");
  });

  it("the grid never exceeds its weaker stage, and equals it when the other stage is 1", () => {
    const { stops, chain } = values.grid;
    stops.forEach((r, i) =>
      stops.forEach((g, j) => {
        expect(chain[i][j]).toBeLessThanOrEqual(Math.min(r, g) + 1e-12);
      }),
    );
    expect(chain[0][10]).toBeCloseTo(0.5, 12);
  });

  it("exam keys: [0.8, 0.2], 0.855 and 0.8", () => {
    expect(values.exFaith[0]).toBeCloseTo(FAITH, 12);
    expect(values.exFaith[1]).toBeCloseTo(RATE, 12);
    expect(values.exChain).toBeCloseTo(CHAIN, 12);
    expect(values.exAgree).toBeCloseTo(AGREE, 12);
  });

  it("verdict words follow the flags", () => {
    expect(values.t.verdict).toEqual(["supported", "supported", "supported", "supported", "not supported"]);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, answer A (index 0)", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(0);
  });

  it("input is the alternative 0.85 and 0.9, not the worked 0.9 and 0.95", () => {
    expect(compute.input).toEqual({ retrieval: 0.85, faithful: 0.9 });
    expect(compute.input.retrieval).not.toBe(values.rag.retrieval);
  });

  it("options in key order: product 0.765, average 0.875, weaker stage 0.85, failure 0.235", () => {
    expect(compute.optionKeys).toEqual(["chain", "mean", "weakest", "fail"]);
    expect(compute.options[0]).toBeCloseTo(ALT.chain, 12);
    expect(compute.options[1]).toBeCloseTo(ALT.mean, 12);
    expect(compute.options[2]).toBeCloseTo(ALT.weakest, 12);
    expect(compute.options[3]).toBeCloseTo(ALT.fail, 12);
  });

  it("prints distinct 4 dp values; the key is printed once and its why prints it", () => {
    const shown = compute.options.map(optionText);
    expect(shown).toEqual(["0.7650", "0.8750", "0.8500", "0.2350"]);
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[cq.answer], { ...values, input: compute.input })).toContain("0.7650");
  });

  it("each wrong option's why prints its own value", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(cq.why[1], vals)).toContain("0.8750");
    expect(fill(cq.why[2], vals)).toContain("0.8500");
    expect(fill(cq.why[3], vals)).toContain("0.2350");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "u9-2-1")).toEqual([]);
  });

  it("the compute question stays free of the 0.6 of 6.3.1 and of the worked 0.855", () => {
    for (const x of compute.options) {
      expect(Math.abs(x - 0.6)).toBeGreaterThan(1e-9);
      expect(Math.abs(x - CHAIN)).toBeGreaterThan(1e-9);
    }
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, answers 2, 1, 0, 3, 1, four options and four why each", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 0, 3, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("every string fills against the bound values (the compute question needs its input)", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value/);
  });

  it("step 1 gives the passage and the five claims, step 2 only the verdicts; the question points to step 1", () => {
    const [one, two, , , , six] = subject.workItOut.steps.map((s) => fill(s.calc, values));
    expect(one.split("\n")[0]).toMatch(/^passage: /);
    expect(one.split("\n")).toHaveLength(1 + TOTAL);
    expect(two).not.toMatch(/passage|source/);
    expect(two.split("\n")).toEqual(["claim 1: supported", "claim 2: supported", "claim 3: supported", "claim 4: supported", "claim 5: not supported"]);
    expect(fill(subject.workItOut.question, values)).toContain(`The passage and the ${TOTAL} claims are given in step 1.`);
    expect(six.split("\n")).toEqual(["retrieval succeeds: 0.9; the model is then faithful: 0.95", "faithful answer: 0.9 × 0.95 = 0.855"]);
  });

  it("the Intuition text is at most 80 words and prints the worked numbers", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).toContain("faithfulness is 0.8 and the hallucination rate is 0.2");
    expect(filled).toContain("gives 0.855");
  });

  it("workItOut is a calc of seven steps; seeIt has eight captions that match the eight stages", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(8);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("no correct option is guessable by length: at most 1.25 times the others' mean, at most 10 percent over the runner-up", () => {
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    subject.check.forEach((q, i) => {
      if (q.compute === true) return;
      const lens = q.options.map((o) => fill(o, values).length);
      const others = lens.filter((_, j) => j !== q.answer);
      expect(lens[q.answer] / mean(others), `check ${i}`).toBeLessThanOrEqual(1.25);
      expect(lens[q.answer] / Math.max(...others), `check ${i}`).toBeLessThanOrEqual(1.1);
    });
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

  it("both formulas speak without a backslash", () => {
    for (const t of subject.theory.filter((x) => x.formula !== undefined)) expect(speakTex(t.formula), t.label).not.toMatch(/\\/);
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });

  it("new strings carry no typed number of two digits or a decimal point (numbers come from bind)", () => {
    const PROSE = [
      subject.intuition.text,
      ...subject.workItOut.steps.flatMap((s) => [s.label, s.calc, s.why]),
      ...subject.seeIt.steps.map((s) => s.caption),
      ...subject.check.flatMap((q) => [q.q, ...q.options, ...q.why]),
    ]
      .join("\n")
      .replace(/\{\{[^}]*\}\}/g, "#")
      .replace(/\$[^$]*\$/g, " ");
    expect(PROSE.match(/\d{2,}|\d\.\d/g) ?? []).toEqual([]);
  });
});

describe("theory: formulas, symbols, table, Remember", () => {
  const formulas = () => subject.theory.filter((t) => t.formula !== undefined);

  it("ten items: the old eight untouched in count, then the table and Remember, both reactOnly", () => {
    expect(subject.theory).toHaveLength(10);
    subject.theory.slice(0, 8).forEach((t) => expect(t.reactOnly, t.label).toBeUndefined());
    expect(subject.theory[8].reactOnly).toBe(true);
    expect(subject.theory[9].reactOnly).toBe(true);
  });

  it("three formulas (claims, agreement, retrieval chain), each with inWords and symbols; every symbol's TeX sits in its formula; meanings are at most 20 words", () => {
    expect(formulas()).toHaveLength(3);
    for (const t of formulas()) {
      expect(t.inWords, t.label).toMatch(/\S/);
      expect(t.symbols.length, t.label).toBeGreaterThan(0);
      for (const s of t.symbols) {
        expect(s.sym, t.label).toMatch(/^\$.+\$$/);
        expect(t.formula.includes(s.sym.slice(1, -1)), `${t.label}: ${s.sym}`).toBe(true);
        expect(s.means.trim().split(/\s+/).length, s.means).toBeLessThanOrEqual(20);
      }
    }
  });

  it("no formula source line is over 60 characters", () => {
    for (const t of formulas()) {
      const lines = t.formula.split(/\n|\\qquad|\\quad/).map((l) => l.trim());
      for (const l of lines) expect(l.length, `${t.label}: ${l}`).toBeLessThanOrEqual(60);
    }
  });

  it("one table (4 columns, 4 rows) on its owner; no other item has one", () => {
    const owners = subject.theory.filter((t) => t.table !== undefined);
    expect(owners.map((t) => t.label)).toEqual(["Kinds of unsupported text compared"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(4);
    expect(rows).toHaveLength(4);
    for (const r of rows) expect(r).toHaveLength(cols.length);
    expect(JSON.stringify(owners[0].table)).not.toMatch(/\d/);
  });

  it("Remember is last, five placeholder-free points, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(last.formula).toBeUndefined();
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("the table item keeps its points free of placeholders", () => {
    expect(subject.theory[8].points.join(" ")).not.toMatch(/\{\{/);
  });
});

describe("exam: marks, mark-by-mark answers and checks", () => {
  it("four problems with the old marks 10, 4, 6, 3", () => {
    expect(subject.exam).toHaveLength(4);
    expect(subject.exam.map((p) => p.parts.reduce((s, x) => s + x.marks, 0))).toEqual([10, 4, 6, 3]);
  });

  it("each answer starts '1 mark:' and holds one '1 mark:' clause per mark", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        const ans = fill(pt.answer, values);
        expect(ans, pt.ask).toMatch(/^1 mark:/);
        const clauses = ans.match(/\b\d+ marks?:/g) ?? [];
        expect(clauses.length, pt.ask).toBe(pt.marks);
        expect(clauses.every((c) => c === "1 mark:"), pt.ask).toBe(true);
      }
    }
  });

  it("every exam string fills with no leftover braces", () => {
    for (const p of subject.exam) {
      expect(() => fill(p.prompt, values)).not.toThrow();
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
        expect(fill(pt.answer, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  const CHECKS = [
    { at: [1, 0], key: "exFaith", typed: "0.8, 0.2" },
    { at: [2, 0], key: "exChain", typed: "0.855", tol: 5e-4 },
    { at: [3, 0], key: "exAgree", typed: "0.8" },
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: [i, j], pt })).filter((x) => x.pt.check));

  it("three checked parts sit at [1][0], [2][0] and [3][0] with the expected keys", () => {
    expect(checked.map((x) => x.at)).toEqual(CHECKS.map((c) => c.at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(CHECKS.map((c) => c.key));
    for (const c of CHECKS) expect(values).toHaveProperty(c.key);
  });

  it("the typed 4-dp answer passes at the part's tolerance, and a number moved by 0.01 fails", () => {
    for (const c of CHECKS) {
      const want = flat(values[c.key]);
      const tol = c.tol ?? 1e-3;
      expect(checkAnswer(c.typed, want, tol).ok, c.key).toBe(true);
      const wrong = want.map((x, i) => (i === 0 ? x + 0.01 : x));
      expect(checkAnswer(wrong, want, tol).ok, c.key).toBe(false);
    }
  });

  it("the faithfulness check is order sensitive: 0.2, 0.8 fails", () => {
    expect(checkAnswer("0.2, 0.8", flat(values.exFaith), 1e-3).ok).toBe(false);
  });

  it("check labels are plain words and carry no placeholder", () => {
    for (const x of checked) expect(x.pt.check.label).not.toMatch(/\{\{|\$/);
  });
});

describe("old site stays whole (additive text)", () => {
  // Strings the old page renders verbatim hold no placeholder; the old page overrides these exam answers, so they may.
  const OVERRIDDEN = new Set(["1.0", "2.0", "3.0"]);

  it("theory (old items), exam prompts, exam asks and trainer text hold no placeholder", () => {
    const old = subject.theory.slice(0, 8);
    expect(JSON.stringify(old)).not.toMatch(/\{\{/);
    for (const p of subject.exam) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const pt of p.parts) expect(pt.ask).not.toMatch(/\{\{/);
    }
    expect(JSON.stringify(subject.trainer)).not.toMatch(/\{\{/);
  });

  it("only the three parts the old page overrides carry a placeholder in their answer", () => {
    const found = [];
    subject.exam.forEach((p, i) => p.parts.forEach((pt, j) => /\{\{/.test(pt.answer) && found.push(`${i}.${j}`)));
    expect(found.every((k) => OVERRIDDEN.has(k)), found.join(", ")).toBe(true);
    expect(found).toEqual(["1.0", "2.0", "3.0"]);
  });

  it("the old data fields keep their values for the old figures", () => {
    expect(subject.data.claims).toEqual({ total: 5, supported: 4 });
    expect(subject.data.rag).toEqual({ retrieval: 0.9, faithfulGivenRetrieval: 0.95 });
    expect(subject.data.selfConsistency).toEqual({ samples: 5, agree: 4 });
  });

  it("the trainer is unchanged: five parts, 10 marks, an earn on every part", () => {
    expect(subject.trainer.parts.map((p) => p.marks)).toEqual([2, 2, 3, 2, 1]);
    expect(subject.trainer.marks).toBe(10);
    for (const p of subject.trainer.parts) expect(p.earn).toMatch(/mark/);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const pts = (label) => subject.theory.find((t) => t.label === label).points.join(" ");

  it("the claim item: 5 claims, 4 supported, 4/5 = 0.8, rate 0.2", () => {
    const text = pts("Measure claim by claim");
    expect(text).toContain(`If a summary has ${values.total} claims and ${values.supported} are supported`);
    expect(text).toContain(`faithfulness is ${values.supported}/${values.total} = ${values.n.faith} and the hallucination rate is ${values.n.rate}`);
  });

  it("the ladder item: 5 samples agreeing 4 times give 0.8", () => {
    const text = pts("A ladder of mitigations");
    expect(text).toContain(`${values.samples} samples that agree ${values.agree} times give agreement ${values.n.agreement}`);
  });

  it("the RAG item: 0.90 and 0.95 give 0.855", () => {
    const text = pts("RAG is not a guarantee");
    expect(text).toContain("0.90 of the time");
    expect(text).toContain("0.95 of the time");
    expect(text).toContain(`0.9 × 0.95 = ${values.n.rag.chain}`);
    expect(Math.abs(0.9 - values.rag.retrieval)).toBeLessThan(1e-12);
    expect(Math.abs(0.95 - values.rag.gen)).toBeLessThan(1e-12);
  });

  it("exam prompts: 5 claims, 4 supported; 0.90 and 0.95; five samples, four alike", () => {
    expect(subject.exam[1].prompt).toContain(`${values.total} factual claims`);
    expect(subject.exam[1].prompt).toContain(`${values.supported} are supported`);
    expect(subject.exam[2].prompt).toContain("0.90 of the time");
    expect(subject.exam[2].prompt).toContain("0.95");
    expect(subject.exam[3].prompt).toMatch(/^Five sampled answers/);
    expect(values.samples).toBe(5);
    expect(values.agree).toBe(4);
  });

  it("the typed exam answer 0.90 for the weaker stage matches the data", () => {
    expect(subject.exam[2].parts[1].answer).toContain("retrieval, at 0.90, is the weaker stage");
    expect(values.rag.retrieval).toBeLessThan(values.rag.gen);
  });

  it("the Intuition and the Check name the same numbers as the bound values", () => {
    expect(fill(subject.intuition.text, values)).toContain(`${values.n.total} claims and the source supports ${values.n.supported}`);
    expect(fill(subject.check[4].q, values)).toContain(`${values.agree} agree, so agreement is ${values.n.agreement}`);
    expect(fill(subject.check[0].q, values)).toContain(`${values.total} claims and the source supports ${values.supported}`);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed claim flag moves the tally: three of five give 0.6 and rate 0.4", () => {
    const d = structuredClone(subject);
    d.data.summary.claims[3].supported = false;
    d.data.claims = { total: 5, supported: 3 };
    const b = bind(d);
    expect(b.values.supported).toBe(3);
    expect(b.values.faith).toBeCloseTo(0.6, 12);
    expect(b.values.n.rate).toBe("0.4");
    expect(b.values.badNo).toBe(4);
    expect(b.values.t.verdict[3]).toBe("not supported");
  });

  it("claims that disagree with data.claims throw", () => {
    const d = structuredClone(subject);
    d.data.summary.claims[0].supported = false;
    expect(() => bind(d)).toThrow(/data\.claims/);
  });

  it("changed stage reliabilities move the chain and the exam key: 0.8 x 0.9 = 0.72", () => {
    const d = structuredClone(subject);
    d.data.rag = { retrieval: 0.8, faithfulGivenRetrieval: 0.9 };
    const b = bind(d);
    expect(b.values.rag.chain).toBeCloseTo(0.72, 12);
    expect(b.values.n.rag.chain).toBe("0.72");
    expect(b.values.exChain).toBeCloseTo(0.72, 12);
    expect(b.values.s.pct).toBe("72");
  });

  it("a reliability off the slider stops throws", () => {
    const d = structuredClone(subject);
    d.data.rag = { retrieval: 0.93, faithfulGivenRetrieval: 0.95 };
    expect(() => bind(d)).toThrow(/slider stops/);
  });

  it("changed compute reliabilities move the options: 0.6 and 0.5 give 0.3, 0.55, 0.5, 0.7", () => {
    const d = structuredClone(subject);
    d.data.altRag = { retrieval: 0.6, faithful: 0.5 };
    const b = bind(d);
    expect(b.compute.input).toEqual({ retrieval: 0.6, faithful: 0.5 });
    expect(b.compute.options[0]).toBeCloseTo(0.3, 12);
    expect(b.compute.options[1]).toBeCloseTo(0.55, 12);
    expect(b.compute.options[2]).toBe(0.5);
    expect(b.compute.options[3]).toBeCloseTo(0.7, 12);
  });

  it("a changed sample count moves the agreement: 3 of 4 is 0.75", () => {
    const d = structuredClone(subject);
    d.data.selfConsistency = { samples: 4, agree: 3 };
    const b = bind(d);
    expect(b.values.agreement).toBeCloseTo(0.75, 12);
    expect(fill(d.workItOut.steps[6].calc, b.values)).toContain("$a$ = 3 / 4 = 0.75");
  });

  it("the illustrative summary is marked as authored in the data", () => {
    expect(subject.data.summary.claims.some((c) => c.kind === "extrinsic")).toBe(true);
    expect(subject.data.summary.claims.filter((c) => !c.supported)).toHaveLength(1);
  });
});

describe("registry and shape", () => {
  it("the lazy figures are wired: Intuition and See", async () => {
    await expectRegistryWired("u9-2-1");
  });

  it("the old exam problems are not reactOnly, and the trainer is present (Practise)", () => {
    expect(subject.exam.some((p) => p.reactOnly)).toBe(false);
    expect(subject.trainer).toBeDefined();
  });
});
