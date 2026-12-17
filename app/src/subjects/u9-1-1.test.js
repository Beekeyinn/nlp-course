// 9.1.1 ethical issues: binding, content, compute check, exam shape, typed-literal guard (R38), data-driven inputs.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u9/text/u9-1-1.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u9-1-1.js";

const bound = bind(subject);
const { values, compute } = bound;
const { n, t } = values;

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(20);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("the worked key is [1, 2, 3, 4] and the practice key is [3, 1, 4, 2]", () => {
    expect(values.workedKey).toEqual([1, 2, 3, 4]);
    expect(values.key).toEqual([3, 1, 4, 2]);
    expect(values.cards.map((c) => c.key)).toEqual([3, 1, 4, 2]);
    expect(values.risks.map((r) => `${r.code} ${r.name}`)).toEqual(["1 Bias", "2 Data leakage", "3 Hallucination", "4 Misinformation"]);
    expect(t.legend).toBe("1 for bias, 2 for data leakage, 3 for hallucination, 4 for misinformation");
  });

  it("the worked case: 3 citations, 0 found, 3 missing, 3 open issues, sent back", () => {
    expect(values.cite).toEqual({ cited: 3, found: 0, missing: 3, share: 0 });
    expect(values.case).toMatchObject({ id: "C", risk: "Hallucination", code: 3, biasFlags: 0, sensitive: 0, undisclosed: 0 });
    expect(values.open).toBe(3);
    expect(t.decision).toBe("sent back, not published");
    expect(values.cites.map((c) => c.found)).toEqual([false, false, false]);
    expect(t.owner).toBe("the author");
  });

  it("the compute alternative: chosen [3, 1, 2, 4] against the key matches 2 of 4", () => {
    expect(compute.input).toEqual({ key: [3, 1, 4, 2], chosen: [3, 1, 2, 4] });
    expect(values.alt).toEqual({ score: 2, worked: 1, answered: 4, share: 0.5 });
    expect(t.hitCards).toBe("1 and 2");
    expect(t.missCards).toBe("3 and 4");
  });

  it("n prints trimmed numbers", () => {
    expect(n.alt.share).toBe("0.5");
    expect(values.f.alt.share).toBe("0.5000");
    expect(n.cite.missing).toBe("3");
  });
});

describe("compute question (Check index 1)", () => {
  const cq = subject.check[1];

  it("is the one compute question, with its answer at index 2", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(2);
  });

  it("input is the alternative cards, not the worked example", () => {
    expect(compute.input.key).not.toEqual(values.workedKey);
  });

  it("options are the worked-key score, every answered card, the key and the share", () => {
    expect(compute.optionKeys).toEqual(["worked", "answered", "score", "share"]);
    expect(compute.options).toEqual([1, 4, 2, 0.5]);
    expect(compute.options[cq.answer]).toBe(2);
  });

  it("every option prints distinct, and the key's why prints 2", () => {
    expect(new Set(compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)))).size).toBe(4);
    expect(fill(cq.why[cq.answer], { ...values, input: compute.input })).toContain("so 2 of 4 answers match the key");
  });

  it("the question fills its codes from the input, and labels are plain words", () => {
    const q = fill(cq.q, { ...values, input: compute.input });
    expect(q).toContain("reads 3, 1, 4, 2 and a reader answers 3, 1, 2, 4");
    expect(() => fill(cq.q, values)).toThrow(/missing value/);
    expect(validateCompute(compute, "9.1.1")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, one compute question, and answers 1, 2, 0, 3, 1", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 0, 3, 1]);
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

  it("every string fills against the bound values (the compute question also needs its input)", () => {
    for (const x of texts(subject).filter((s) => s.key !== "formula")) {
      const out = fill(x.s, valsForPath(x.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, x.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words, has no leftover braces and names the card and risk counts", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("There are 4 cards and 4 risks");
  });

  it("workItOut is a walk with seven steps; seeIt has six captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("walk");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the open-issues step adds the four checks and the question says so", () => {
    const step = subject.workItOut.steps[5];
    expect(step.inWords).toBe("add the missing citations, bias flags, private items and disclosure issues; the total is the open issues.");
    expect(fill(subject.workItOut.question, values)).toContain("Count the open issues: missing citations plus the other three checks.");
  });

  it("the walk names the risk, cause, safeguard, reviewer and owner of the worked case", () => {
    const text = subject.workItOut.steps.map((s) => fill(s.calc, values)).join("\n");
    expect(text).toContain("Hallucination: false facts stated as real, so yes (risk 3 in the list).");
    expect(text).toContain("Missing: $m$ = 3 − 0 = 3");
    expect(text).toContain("Accountable: that same person, not the tool.");
  });

  it("every $...$ segment renders through KaTeX with throwOnError", () => {
    const render = (tex) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode: false }));
    for (const x of texts(subject)) {
      for (const p of splitMath(fill(x.s, valsForPath(x.path, subject, bound)))) {
        if (p.math) expect(() => render(p.text), `${x.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });
});

describe("theory: table, Remember", () => {
  it("the old five items are untouched in count and order, and the two new items are reactOnly", () => {
    expect(subject.theory).toHaveLength(7);
    for (const x of subject.theory.slice(0, 5)) expect(x.reactOnly, x.label).toBeUndefined();
    for (const x of subject.theory.slice(5)) expect(x.reactOnly, x.label).toBe(true);
  });

  it("only Who is accountable has a formula, with inWords, symbols whose TeX sits in the formula, and lines of at most 60 characters", () => {
    for (const x of subject.theory.filter((y) => y.label !== "Who is accountable")) {
      expect(x.formula, x.label).toBeUndefined();
      expect(x.symbols, x.label).toBeUndefined();
    }
    const w = subject.theory.find((y) => y.label === "Who is accountable");
    expect(w.inWords).toMatch(/\S/);
    expect(w.symbols).toHaveLength(7);
    for (const s of w.symbols) {
      expect(w.formula.includes(s.sym.slice(1, -1)), s.sym).toBe(true);
      expect(s.means.trim().split(/\s+/).length, s.means).toBeLessThanOrEqual(20);
    }
    const lines = w.formula.split("\n");
    lines.forEach((l) => expect(l.length).toBeLessThanOrEqual(60));
    lines.slice(0, -1).forEach((l) => expect(l.trim().endsWith("\\qquad")).toBe(true));
  });

  it("table shape: one table (caption, 4 columns, 4 rows) on its owner, rows in risk-code order", () => {
    const owners = subject.theory.filter((x) => x.table !== undefined);
    expect(owners.map((x) => x.label)).toEqual(["The four risks compared"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(4);
    expect(rows).toHaveLength(4);
    for (const r of rows) expect(r).toHaveLength(cols.length);
    expect(rows.map((r) => r[0])).toEqual(subject.data.risks);
  });

  it("Remember is last, five points, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((x) => x.label === "Remember")).toHaveLength(1);
  });

  it("no theory item holds a placeholder", () => {
    for (const x of subject.theory) expect((x.points ?? []).join(" "), x.label).not.toMatch(/\{\{/);
  });
});

describe("exam: two problems, mark by mark, no numeric checks", () => {
  const parts = subject.exam.flatMap((p, k) => p.parts.map((x, i) => ({ k, i, ...x })));

  it("has two problems of 8 and 6 marks, none reactOnly, and part marks add up to the prompt", () => {
    expect(subject.exam).toHaveLength(2);
    expect(subject.exam.map((p) => p.reactOnly === true)).toEqual([false, false]);
    expect(subject.exam.map((p) => p.parts.reduce((a, x) => a + x.marks, 0))).toEqual([8, 6]);
    for (const p of subject.exam) expect(Number(/\((\d+) marks?\)/.exec(p.prompt)[1]), p.prompt).toBe(p.parts.reduce((a, x) => a + x.marks, 0));
  });

  it("each answer starts at 1 mark and holds exactly one '1 mark:' per mark", () => {
    for (const x of parts) {
      expect(x.answer.startsWith("1 mark:"), `${x.k}.${x.i}`).toBe(true);
      expect((x.answer.match(/\b1 mark:/g) ?? []).length, `${x.k}.${x.i}`).toBe(x.marks);
    }
  });

  it("no part has a check, and every old string is literal (the old page prints them as they are)", () => {
    for (const x of parts) {
      expect(x.check).toBeUndefined();
      expect(x.ask + x.answer).not.toMatch(/\{\{/);
    }
    for (const p of subject.exam) expect(p.prompt).not.toMatch(/\{\{/);
  });

  it("the four scenarios are keyed by the same risks as data.scenarios, in order", () => {
    const risk = (a) => a.replace(/^1 mark: /, "").split(".")[0].toLowerCase();
    expect(subject.exam[0].parts.map((x) => risk(x.answer))).toEqual(subject.data.scenarios.map((s) => s.risk.toLowerCase()));
  });
});

describe("typed literals in the old prose match the data (R38)", () => {
  it("the worked case text names the citation count the data holds", () => {
    expect(subject.data.case.text).toContain("three citations");
    expect(subject.data.case.cited).toBe(3);
    expect(subject.exam[0].parts[2].ask).toContain("three citations");
    const papers = subject.theory.flatMap((x) => x.points ?? []).find((p) => p.includes("three papers"));
    expect(papers).toContain("three papers that do not exist");
    expect(values.cite.cited).toBe(3);
  });

  it("the worked case is scenario C, and its risk is the exam answer", () => {
    expect(subject.data.scenarios.find((s) => s.id === subject.data.case.id).risk).toBe("Hallucination");
    expect(subject.exam[0].parts[2].answer).toContain("hallucination");
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed citation count moves the missing count, the open issues and the decision", () => {
    const d = structuredClone(subject);
    d.data.case.found = 1;
    const b = bind(d);
    expect(b.values.cite.missing).toBe(2);
    expect(b.values.open).toBe(2);
    d.data.case.found = 3;
    expect(bind(d).values.t.decision).toBe("ready to publish");
  });

  it("one open issue is enough to send it back: an undisclosed case counts as one", () => {
    const d = structuredClone(subject);
    d.data.case.found = d.data.case.cited;
    d.data.case.disclosed = false;
    const b = bind(d);
    expect(b.values.case.undisclosed).toBe(1);
    expect(b.values.open).toBe(1);
    expect(b.values.t.decision).toBe("sent back, not published");
    expect(b.values.t.disclosed).toBe("no");
    d.data.case.biasFlags = 2;
    d.data.case.sensitive = 1;
    expect(bind(d).values.open).toBe(4);
  });

  it("a changed reader answer moves the compute score and the distractors that depend on it", () => {
    const d = structuredClone(subject);
    d.data.practiceAnswer = ["Hallucination", "Bias", "Misinformation", "Data leakage"];
    const b = bind(d);
    expect(b.values.alt.score).toBe(4);
    expect(b.compute.options).toEqual([0, 4, 4, 1]);
  });

  it("an unknown risk name or a missing case throws", () => {
    const d = structuredClone(subject);
    d.data.practiceAnswer[0] = "Spam";
    expect(() => bind(d)).toThrow(/not in data.risks/);
    const e = structuredClone(subject);
    e.data.case.id = "Z";
    expect(() => bind(e)).toThrow(/not in data.scenarios/);
  });
});

describe("registry and shape", () => {
  it("the lazy figures are wired: Intuition and See", async () => {
    await expectRegistryWired("u9-1-1");
  });

  it("no trainer: Practise belongs to 9.1.2 and 9.2.1 only", () => {
    expect(subject.trainer).toBeUndefined();
  });
});
