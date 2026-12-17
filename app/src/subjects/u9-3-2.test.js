// 9.3.2 agentic AI: binding, content, compute check, typed-literal guard (R38), old-site additivity.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u9/text/u9-3-2.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { optionText } from "../sections/Check.jsx";
import { bind } from "./u9-3-2.js";

const bound = bind(subject);
const { values, compute } = bound;

// Closed forms worked by hand, never read back from core or bind.
const P = 0.95;
const RUNS = [P ** 5, P ** 10, P ** 20, 0.99 ** 10]; // 0.7738, 0.5987, 0.3585, 0.9044
const ALT = { p: 0.9, steps: 4, all: 0.9 ** 4, linear: 1 - 4 * 0.1, one: 0.9, fail: 1 - 0.9 ** 4 }; // 0.6561, 0.6, 0.9, 0.3439

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("p^n for 0.95 at 5, 10 and 20 steps and 0.99 at 10", () => {
    values.runs.forEach((r, i) => expect(r.value).toBeCloseTo(RUNS[i], 12));
    expect(values.runs.map((r) => [r.p, r.n])).toEqual([[0.95, 5], [0.95, 10], [0.95, 20], [0.99, 10]]);
    expect(values.n.runs.map((r) => r.value)).toEqual(["0.7738", "0.5987", "0.3585", "0.9044"]);
  });

  it("the slider starts on 0.95 and 10 steps, with 0.99 as the reference", () => {
    expect(values.start).toMatchObject({ p: 0.95, n: 10 });
    expect(values.start.value).toBeCloseTo(0.5987, 4);
    expect(values.ref).toMatchObject({ p: 0.99, n: 10 });
    expect(values.ref.value).toBeCloseTo(0.9044, 4);
    expect(values.nMax).toBe(20);
  });

  it("the deadline is 5 + 10 = 15", () => {
    expect(values.task).toEqual({ start: 5, days: 10, deadline: 15 });
  });

  it("the traced run has nine stages; step k holds 0.95 to the power k", () => {
    const { steps, count, last } = values.trace;
    expect(steps).toHaveLength(9);
    expect(count).toBe(8);
    steps.forEach((s, k) => {
      expect(s.k).toBe(k);
      expect(s.success).toBeCloseTo(P ** k, 12);
    });
    expect(steps.map((s) => values.n.trace.steps[s.k].success)).toEqual(["1", "0.95", "0.9025", "0.8574", "0.8145", "0.7738", "0.7351", "0.6983", "0.6634"]);
    expect(last.success).toBeCloseTo(P ** 8, 12);
    expect(steps[3].power).toBe("0.95³");
  });

  it("the state and the box results follow the run", () => {
    const { steps } = values.trace;
    expect(steps.map((s) => s.id)).toEqual(["goal", "decide", "tool", "observe", "decide", "tool", "observe", "decide", "gate"]);
    expect(steps[2].state).toBe("goal only");
    expect(steps[3].state).toBe("days_allowed = 10");
    expect(steps[6].state).toBe("days_allowed = 10, deadline = 15");
    expect(steps[8].boxOut).toEqual({ goal: "review policy", decide: "send email", tool: "day 15", observe: "stores day 15", gate: "send held" });
    expect(steps[0].boxOut).toEqual({ goal: "review policy" });
    expect(values.t.send).toBe('send_email("Reviews close on day 15")');
    expect(values.t.call).toBe("calculate_deadline(5, 10)");
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, answer D (index 3)", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(3);
  });

  it("input is the alternative 0.9 over 4 steps, not the worked 0.95", () => {
    expect(compute.input).toEqual({ p: 0.9, steps: 4 });
    expect(compute.input.p).not.toBe(values.start.p);
  });

  it("options in key order: 0.6, 0.9, 0.3439, 0.6561", () => {
    expect(compute.optionKeys).toEqual(["linear", "one", "fail", "all"]);
    [ALT.linear, ALT.one, ALT.fail, ALT.all].forEach((x, i) => expect(compute.options[i]).toBeCloseTo(x, 12));
    expect(compute.options.map(optionText)).toEqual(["0.6000", "0.9000", "0.3439", "0.6561"]);
    expect(new Set(compute.options.map(optionText)).size).toBe(4);
  });

  it("each why prints its own value", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(cq.why[0], vals)).toContain("0.6000");
    expect(fill(cq.why[1], vals)).toContain("0.9000");
    expect(fill(cq.why[2], vals)).toContain("0.3439");
    expect(fill(cq.why[3], vals)).toContain("0.6561");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "u9-3-2")).toEqual([]);
  });

  it("the key differs from every worked run", () => {
    for (const x of compute.options) for (const y of RUNS) expect(Math.abs(x - y)).toBeGreaterThan(1e-9);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, answers 2, 0, 3, 1, 0, four options and four why each", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 0]);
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

  it("the Intuition text is at most 80 words and prints the worked numbers", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).toContain("probability 0.95, a run of 10 independent steps succeeds with 0.95 to the power 10, which is 0.5987");
    expect(filled).toContain("At 0.99 per step the same run succeeds with 0.9044");
  });

  it("part 2 points to the run shown in See it, and the last step's in-words does not repeat its why", () => {
    const steps = subject.workItOut.steps;
    expect(fill(steps[6].ask, values)).toContain(`the ${values.trace.count}-step run shown in See it`);
    expect(steps[7].inWords).not.toMatch(/every stage/);
    expect(steps[7].why).toMatch(/^Each stage after the goal is one step/);
  });

  it("workItOut is a calc of eight steps; seeIt has nine captions that match the nine stages", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(8);
    expect(subject.seeIt.steps).toHaveLength(9);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the Work it out lines hold the worked sums", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values));
    expect(calc[1]).toContain("$0.95^{5}$ = 0.7738");
    expect(calc[2]).toContain("$0.95^{10}$ = 0.5987");
    expect(calc[3]).toContain("$0.95^{20}$ = 0.3585");
    expect(calc[4]).toContain("$0.99^{10}$ = 0.9044");
    expect(calc[5]).toBe("10 steps: 0.5987 at $p$ = 0.95, 0.9044 at $p$ = 0.99");
    expect(calc[6]).toContain("5 + 10 = 15");
    expect(calc[7]).toContain("$0.95^{8}$ = 0.6634");
  });

  it("the See-it captions carry the live values", () => {
    const c = subject.seeIt.steps.map((s) => fill(s.caption, values));
    expect(c[0]).toContain("no step has run, so the success so far is 1.");
    expect(c[1]).toContain('retrieve_handbook("review policy")');
    expect(c[1]).toContain("success so far 0.95.");
    expect(c[5]).toContain("5 + 10 and returns day 15");
    expect(c[8]).toContain("after 8 steps the success so far is 0.6634.");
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

  it("the formula speaks without a backslash", () => {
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

describe("theory: symbols, table, Remember", () => {
  const rem = subject.theory.at(-1);

  it("nine items: the old seven untouched in count, then the table and Remember, both reactOnly", () => {
    expect(subject.theory).toHaveLength(9);
    subject.theory.slice(0, 7).forEach((t) => expect(t.reactOnly, t.label).toBeUndefined());
    expect(subject.theory[7].reactOnly).toBe(true);
    expect(subject.theory[7].table).toBeDefined();
    expect(subject.theory[8].reactOnly).toBe(true);
    expect(subject.theory.filter((t) => t.table !== undefined)).toHaveLength(1);
  });

  it("the table has four systems, four columns, no placeholder and no source wording", () => {
    const { table, points } = subject.theory[7];
    expect(table.cols).toHaveLength(4);
    expect(table.rows.map((r) => r[0])).toEqual(["LLM", "Chatbot", "Workflow", "Agent"]);
    expect(JSON.stringify(subject.theory[7])).not.toMatch(/\{\{/);
    expect(points.join(" ")).not.toMatch(/\{\{/);
  });

  it("two formulas (the deadline sum and the success rule), each with inWords and symbols; each symbol sits in its formula; meanings are at most 20 words", () => {
    const formulas = subject.theory.filter((t) => t.formula !== undefined);
    expect(formulas).toHaveLength(2);
    expect(formulas.map((t) => t.symbols.length)).toEqual([3, 3]);
    for (const t of formulas) {
      expect(t.inWords).toMatch(/\S/);
      for (const s of t.symbols) {
        expect(s.sym).toMatch(/^\$.+\$$/);
        expect(t.formula.includes(s.sym.slice(1, -1)), s.sym).toBe(true);
        expect(s.means.trim().split(/\s+/).length, s.means).toBeLessThanOrEqual(20);
      }
      expect(t.formula.split("\n").every((l) => l.length <= 60)).toBe(true);
    }
  });

  it("Remember is last, five placeholder-free points of at most 60 words, and the only Remember", () => {
    expect(rem.label).toBe("Remember");
    expect(rem.points).toHaveLength(5);
    expect(rem.points.join(" ")).not.toMatch(/\{\{/);
    expect(rem.points.join(" ").split(/\s+/).length).toBeLessThanOrEqual(60);
    expect(rem.formula).toBeUndefined();
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });
});

describe("old site stays whole (additive text)", () => {
  it("old theory items hold no placeholder; no exam or trainer on this subject", () => {
    expect(JSON.stringify(subject.theory.slice(0, 7))).not.toMatch(/\{\{/);
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("the old data fields keep their values for the old figure", () => {
    expect(subject.data.reliability).toEqual({ perStep: [0.95, 0.99], steps: [5, 10, 20] });
    expect(subject.data.task).toEqual({ start: 5, days: 10 });
    expect(subject.data.loop).toEqual(["Goal", "Decide", "Use tool", "Observe", "Update", "Stop?"]);
  });

  it("the slider ranges hold the worked rate and steps", () => {
    const { p, steps } = values.ranges;
    expect(values.start.p).toBeGreaterThanOrEqual(p.min);
    expect(values.start.p).toBeLessThanOrEqual(p.max);
    expect(values.ref.p).toBeLessThanOrEqual(p.max);
    expect(values.nMax).toBe(steps.max);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const pts = (label) => subject.theory.find((t) => t.label === label).points.join(" ");
  const pit = (label) => subject.theory.find((t) => t.label === label).pitfalls.map((p) => p.text).join(" ");
  const f4 = (x) => x.toFixed(4);

  it("core loop: the 10 days of the task", () => {
    expect(pts("The core loop")).toContain(`observe "${values.task.days} days"`);
  });

  it("tool calling: the 10 allowed days", () => {
    expect(pts("Tool calling")).toContain(`the ${values.task.days} allowed days`);
  });

  it("errors compound: 0.95 over 10 and 20 steps, 0.99 over 10", () => {
    const text = pts("Errors compound");
    const [a, b, c] = [values.runs[1], values.runs[2], values.runs[3]];
    expect(text).toContain(`probability ${a.p} and the steps are independent, a ${a.n}-step task succeeds with $${a.p}^{${a.n}} = ${f4(a.value)}$`);
    expect(text).toContain(`A ${b.n}-step task succeeds with $${b.p}^{${b.n}} = ${f4(b.value)}$; at ${c.p} per step, ${c.n} steps give $${c.p}^{${c.n}} = ${f4(c.value)}$`);
    expect(pit("Errors compound")).toContain(`${a.p} per step is only $${a.p}^{${a.n}} = ${f4(a.value)}$ over ${a.n} steps`);
  });

  it("the data note lines agree with the maths", () => {
    const c = subject.data.computed;
    expect(c["reliability.5"]).toContain(f4(values.runs[0].value));
    expect(c["reliability.10"]).toContain(f4(values.runs[1].value));
    expect(c["reliability.20"]).toContain(f4(values.runs[2].value));
    expect(c["reliability.99x10"]).toContain(f4(values.runs[3].value));
  });
});

describe("registry wiring", () => {
  it("u9-3-2 loads, binds and has lazy Intuition and See figures", async () => {
    await expectRegistryWired("u9-3-2");
  });
});
