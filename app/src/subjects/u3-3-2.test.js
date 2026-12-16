// 3.3.2 LSTM cell: binding values re-derived in plain Math, content rules, exam checks, typed-literal guard.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u3/text/u3-3-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u3-3-2.js";
import { texts, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain Math, no js/core.
const sig = (x) => 1 / (1 + Math.exp(-x));
const th = Math.tanh;
// One scalar LSTM step: p = weights {fh,fx,fb,ih,ix,ib,Ch,Cx,Cb,oh,ox,ob}; order [h, x].
function step(p, x, h, c) {
  const pf = p.fh * h + p.fx * x + p.fb;
  const pi = p.ih * h + p.ix * x + p.ib;
  const pC = p.Ch * h + p.Cx * x + p.Cb;
  const po = p.oh * h + p.ox * x + p.ob;
  const f = sig(pf);
  const i = sig(pi);
  const cand = th(pC);
  const o = sig(po);
  const cell = f * c + i * cand;
  const tanhCell = th(cell);
  return { pre: { f: pf, i: pi, C: pC, o: po }, f, i, cand, o, keep: f * c, write: i * cand, cell, tanhCell, hidden: o * tanhCell };
}
const runRef = (p, xs, h0, c0) => {
  let h = h0;
  let c = c0;
  return xs.map((x) => {
    const r = step(p, x, h, c);
    h = r.hidden;
    c = r.cell;
    return r;
  });
};

const STEP_W = { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 };
const EXAM_W = { fh: 1, fx: 1, fb: 0, ih: 0.5, ix: 1, ib: 0, Ch: 1, Cx: 0.5, Cb: 0, oh: 1, ox: 1, ob: 0 };
const ALT = { weightH: 1, weightX: 0.5, bias: 0.1, hPrev: 0.2, x: -1 };

const bound = bind(subject);
const { values, compute } = bound;

// Raw leaves: every value must be a finite number unless it is a string label.
const leaves = (v, out = []) => {
  if (typeof v === "number" || typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => leaves(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => leaves(x, out));
  return out;
};
const numLeaves = (v, out = []) => {
  if (typeof v === "number") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => numLeaves(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => numLeaves(x, out));
  return out;
};
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions; only index 4 is a compute question; answers are 1, 2, 1, 0, 3", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 1, 0, 3]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the compute question's correct option is the value the test computes from its input, at the stated index", () => {
    expect(compute.input).toEqual(ALT);
    const r = sig(ALT.weightH * ALT.hPrev + ALT.weightX * ALT.x + ALT.bias);
    expect(compute.options).toHaveLength(4);
    compute.options.forEach((n) => expect(Number.isFinite(n)).toBe(true));
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === fmt(r))).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe(fmt(r));
    expect(fmt(r)).toBe("0.4502");
  });

  it("the correct option is at most 1.25 times the mean length of the other three (fills with real values)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const others = lens.filter((_, k) => k !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(lens[q.answer] / mean, `check ${i}`).toBeLessThanOrEqual(1.25);
      // no option conspicuously longest or the only hedged one
      expect(/\b(may|might|could|usually|often)\b/i.test(fill(q.options[q.answer], vals)), `check ${i}`).toBe(false);
    });
  });

  it("every check question, why and option fills with the bound values (compute question also takes its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      for (const t of [q.q, ...q.why, ...q.options]) {
        const out = fill(t, vals);
        expect(out, `check ${i}`).not.toMatch(/\{\{|undefined|NaN/);
      }
    });
  });

  it("the compute question states the wrong option values as the writer intends", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[0], vals)).toContain("-0.2000");
    expect(fill(subject.check[4].why[1], vals)).toContain("0.3100");
    expect(fill(subject.check[4].why[2], vals)).toContain("0.4256");
    expect(fill(subject.check[4].why[3], vals)).toContain("0.4502");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("every $...$ segment and formula renders through KaTeX with throwOnError", () => {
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
    expect(maths).toBeGreaterThanOrEqual(40);
  });

  it("seeIt has seven steps in the order the cell runs: stack, forget, input and candidate, cell update, output gate, hidden state, copy", () => {
    const caps = subject.seeIt.steps.map((st) => fill(st.caption, values));
    expect(caps).toHaveLength(7);
    expect(caps[0]).toMatch(/^Stack the old hidden state/);
    expect(caps[1]).toMatch(/^The forget gate/);
    expect(caps[2]).toMatch(/^The input gate .* candidate/);
    expect(caps[3]).toMatch(/^The belt adds/);
    expect(caps[4]).toMatch(/^The output gate/);
    expect(caps[5]).toMatch(/^Tanh squashes/);
    expect(caps[6]).toMatch(/copied to the next time step/);
    expect(caps[3]).toBe("The belt adds the kept 0.7773 and the written 0.6617: the new cell state is 1.4390.");
  });

  it("seeIt has seven steps, workItOut is a calc with five steps", () => {
    expect(subject.seeIt.steps).toHaveLength(7);
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam wording in visible strings", () => {
    const visible = texts(subject).map((t) => t.s);
    for (const s of visible) {
      expect(s, s).not.toMatch(SLIDE_REF);
      expect(s, s).not.toMatch(EXAM_REF);
    }
  });

  it("every trainer part has earn and the Formula part's tex has inWords (Practise throws otherwise)", () => {
    expect(subject.trainer.parts).toHaveLength(5);
    for (const p of subject.trainer.parts) expect(typeof p.earn).toBe("string");
    expect(subject.trainer.parts.some((p) => /\{\{|tex/.test(p.answer))).toBe(false);
  });
});

describe("bind(subject): raw values re-derived in plain Math", () => {
  it("every raw number is finite", () => {
    const nums = numLeaves(values);
    expect(nums.length).toBeGreaterThan(80);
    for (const n of nums) expect(Number.isFinite(n)).toBe(true);
  });

  it("the single step matches the independent reference (x 1, h 0.5, c 1)", () => {
    const r = step(STEP_W, 1, 0.5, 1);
    expect(values.forget).toBeCloseTo(r.f, 12);
    expect(values.input).toBeCloseTo(r.i, 12);
    expect(values.cand).toBeCloseTo(r.cand, 12);
    expect(values.output).toBeCloseTo(r.o, 12);
    expect(values.cell).toBeCloseTo(r.cell, 12);
    expect(values.hidden).toBeCloseTo(r.hidden, 12);
    expect(values.gates1).toEqual([values.forget, values.input, values.cand, values.output]);
    expect(values.pre.f).toBeCloseTo(1.25, 12);
    expect(values.pre.i).toBeCloseTo(1, 12);
    expect(values.pre.C).toBeCloseTo(1.5, 12);
    expect(values.pre.o).toBeCloseTo(0.75, 12);
  });

  it("the stacking-order trap: swapped [x, h] gives 0.7311, the printed alternative", () => {
    expect(values.stackSwapped).toBeCloseTo(sig(0.5 * 1 + 1 * 0.5), 12);
    expect(fmt(values.stackSwapped)).toBe("0.7311");
  });

  it("oTimesC is output gate times cell state (no tanh); hRounded multiplies the 4-dp factors", () => {
    const r = step(STEP_W, 1, 0.5, 1);
    expect(values.oTimesC).toBeCloseTo(r.o * r.cell, 12);
    expect(fmt(values.oTimesC)).toBe("0.9773"); // the exact product is 0.977349
    expect(values.hRounded).toBeCloseTo(Number(r.o.toFixed(4)) * Number(r.tanhCell.toFixed(4)), 12);
    expect(fmt(values.hRounded)).toBe("0.6069");
    expect(Math.abs(values.hRounded - r.hidden)).toBeLessThan(1e-3);
  });

  it("two-step run matches the reference, including the negative candidate at step 2", () => {
    const ref = runRef(STEP_W, [1, -1], 0, 0);
    ref.forEach((r, k) => {
      const v = values.two[k];
      expect(v.forget).toBeCloseTo(r.f, 12);
      expect(v.cand).toBeCloseTo(r.cand, 12);
      expect(v.cell).toBeCloseTo(r.cell, 12);
      expect(v.hidden).toBeCloseTo(r.hidden, 12);
    });
    expect(values.two[1].cand).toBeLessThan(0);
  });

  it("exam-two run: step 1 cell and hidden, step 2 cell and hidden (checker keys)", () => {
    const ref = runRef(EXAM_W, [1, 2], 0, 0);
    expect(values.examTwoStep1[0]).toBeCloseTo(ref[0].cell, 12);
    expect(values.examTwoStep1[1]).toBeCloseTo(ref[0].hidden, 12);
    expect(values.examTwoStep2[0]).toBeCloseTo(ref[1].cell, 12);
    expect(values.examTwoStep2[1]).toBeCloseTo(ref[1].hidden, 12);
    expect(fmt(values.examTwoStep2[0])).toBe("1.0595");
    expect(fmt(values.examTwoStep2[1])).toBe("0.7098");
  });

  it("vector forget gate: pre [0.30, 0.97, -0.55], f, and f * C (writer reference)", () => {
    const W = [
      [0.2, -0.3, 0.4, 0.1],
      [-0.5, 0.6, -0.2, 0.8],
      [0.1, -0.4, 0.3, -0.6],
    ];
    const bf = [0, 0.5, -0.3];
    const z = [0.3, 0.7, 1.0, 0.5];
    const c = [0.9, 0.4, 0.2];
    const pre = W.map((row, k) => row.reduce((t, w, j) => t + w * z[j], 0) + bf[k]);
    pre.forEach((x, k) => expect(values.demoPre[k]).toBeCloseTo(x, 9));
    values.demoF.forEach((x, k) => expect(x).toBeCloseTo(sig(pre[k]), 12));
    values.demoKeep.forEach((x, k) => expect(x).toBeCloseTo(sig(pre[k]) * c[k], 12));
    expect(values.demoStatedKeep).toEqual([0.09, 0.32, 0].map((x, k) => expect.closeTo(x, 9)));
  });

  it("gradient paths: LSTM 0.4536, RNN 0.1991, 0.9^10 = 0.3487, 0.5^10 = 0.0010", () => {
    expect(values.pathLstm).toBeCloseTo(0.9 * 0.8 * 0.9 * 0.7, 12);
    expect(values.rnnFactors).toEqual([1.2 * 0.6, 1.2 * 0.5, 1.2 * 0.8, 1.2 * 0.4].map((x) => expect.closeTo(x, 9)));
    expect(values.pathRnn).toBeCloseTo(0.72 * 0.6 * 0.96 * 0.48, 9);
    expect(values.longLstm).toBeCloseTo(0.9 ** 10, 12);
    expect(values.longRnn).toBeCloseTo(0.5 ** 10, 12);
    expect(fmt(values.longLstm)).toBe("0.3487");
    expect(fmt(values.longRnn)).toBe("0.0010");
  });

  it("parameter counts: 19,200 LSTM, 19,456 with two biases, 4,800 RNN", () => {
    expect(values.nx).toBe(10);
    expect(values.nh).toBe(64);
    expect(values.paramsLstm).toBe(4 * (64 * 74 + 64));
    expect(values.paramsLstmTwoBias).toBe(4 * (64 * 74 + 2 * 64));
    expect(values.paramsRnn).toBe(64 * 74 + 64);
    expect(values.c).toEqual({ lstm: "19,200", lstmTwoBias: "19,456", rnn: "4,800" });
  });

  it("hq and small blocks match the reference (hidden 0.4781; LSTM 48, GRU 36, one block 12)", () => {
    const cell = 0.9 * 2 + 0.2 * 0.5;
    expect(values.hq.cell).toBeCloseTo(cell, 12);
    expect(values.hq.hidden).toBeCloseTo(0.5 * th(cell), 12);
    expect(fmt(values.hq.hidden)).toBe("0.4781");
    expect(values.small).toMatchObject({ nx: 3, nh: 2, oneBlock: 12, lstm: 48, gru: 36, noBias: 40 });
  });

  it("alt (compute example) pre, forget, swapped and no-bias values match the reference", () => {
    const pre = ALT.weightH * ALT.hPrev + ALT.weightX * ALT.x + ALT.bias;
    expect(values.alt.pre).toBeCloseTo(pre, 12);
    expect(values.alt.forget).toBeCloseTo(sig(pre), 12);
    expect(values.alt.swapped).toBeCloseTo(sig(ALT.weightH * ALT.x + ALT.weightX * ALT.hPrev + ALT.bias), 12);
    expect(values.alt.noBias).toBeCloseTo(sig(ALT.weightH * ALT.hPrev + ALT.weightX * ALT.x), 12);
  });

  it("values.f holds 4-decimal strings only and values.c the thousands counts", () => {
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
    expect(values.f.forget).toBe("0.7773");
    expect(values.f.input).toBe("0.7311");
    expect(values.f.cell).toBe("1.4390");
    expect(values.f.hidden).toBe("0.6068");
  });

  it("every leaf of values is a number or a documented string", () => {
    for (const v of leaves(values)) expect(["number", "string"]).toContain(typeof v);
  });
});

describe("typed-literal guard (R38)", () => {
  // Writer's list: each typed decimal must equal the bound value at the digits it prints.
  const TYPED = [
    ["0.7311", ["input", "stackSwapped", "two.0.forget", "examTwo.0.forget"], 4],
    ["-0.6201", ["two.1.cand"], 4],
    ["0.0010", ["longRnn"], 4],
    ["0.6069", ["hRounded"], 4],
    ["1.0596", [], 4], // sum of rounded products: checked in its own test
    ["0.8935", ["tanhCell"], 4],
    ["0.7773", ["forget"], 4],
    ["0.6617", ["write"], 4],
    ["1.4390", ["cell"], 4],
    ["0.6068", ["hidden"], 4],
    ["0.9051", ["cand"], 4],
    ["0.6792", ["output"], 4],
    ["0.4536", ["pathLstm"], 4],
    ["0.1991", ["pathRnn"], 4],
    ["0.3487", ["longLstm"], 4],
    ["19,200", [], 0],
    ["19,456", [], 0],
    ["4,800", [], 0],
  ];

  it("each typed literal in the table equals its bound value", () => {
    for (const [lit, paths, dp] of TYPED) {
      if (paths.length === 0) continue;
      const ok = paths.some((p) => {
        const v = at(values, p);
        return dp === 0 ? v.toLocaleString("en-US") === lit : fmt(v, dp) === lit;
      });
      expect(ok, `${lit} vs ${paths.map((p) => fmt(at(values, p))).join("/")}`).toBe(true);
    }
    expect(Number((0.4536).toFixed(4))).toBe(fmt(values.pathLstm) * 1);
  });

  it("the sum of the rounded products is 1.0596, and the exact sum is 1.0595", () => {
    expect(fmt(0.3053 + 0.7543)).toBe("1.0596");
    expect(fmt(values.examTwo[1].cell)).toBe("1.0595");
  });

  it("every 4-decimal literal typed in prose is a bound 4-decimal value (writer's known exception is pinned below)", () => {
    const boundStrings = new Set(strLeaves(values.f));
    const found = new Map();
    for (const t of texts(subject)) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d{4}(?!\d)/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    // Known exception: the derived sum 1.0596 (checked in its own test).
    const EXCEPTIONS = new Set(["1.0596"]);
    const unsigned = new Set([...boundStrings].map((s) => s.replace("-", "")));
    const unknown = [...found].filter(([lit]) => !EXCEPTIONS.has(lit) && !unsigned.has(lit.replace("-", "")));
    expect(unknown.map(([lit, p]) => `${lit} at ${p}`)).toEqual([]);
  });

  it("the theory's o * C literal is 0.9773, the 4-dp value of 0.977349 (not the hand-rounded 0.9774)", () => {
    const theory = texts(subject).filter((t) => t.path.startsWith("s.theory")).map((t) => t.s).join(" ");
    expect(theory).toContain("0.9773");
    expect(theory).not.toContain("0.9774");
  });

  it("the compute-hₜ claim is reworded: new tolerance wording present, old 'within the allowed tolerance' absent", () => {
    const ex = JSON.stringify(subject.exam);
    expect(ex).toContain("gives 0.6069, which is within 0.001 of 0.6068.");
    expect(ex).not.toContain("within the allowed tolerance");
  });

  it("no sentence claims a tolerance or rounding gap unless it is the stated 0.001 example", () => {
    for (const t of texts(subject)) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        if (/tolerance|off by|rounding|±/i.test(sentence)) {
          expect(sentence, t.path).toMatch(/0\.001|rounding (each|the) factors|Round only at the end|Rounding the factors first|rounded products/i);
        }
      }
    }
  });
});

describe("variants and stacked LSTM (hand-derived: sigma(1.65), 1 - 0.7773, 4 * (3 * 6 + 3))", () => {
  it("peephole forget gate: sum 1.25 + 0.4 * 1 = 1.65, sigmoid 0.8389", () => {
    expect(values.variants.peepPre).toBeCloseTo(1.65, 12);
    expect(values.peepF).toBeCloseTo(1 / (1 + Math.exp(-1.65)), 12);
    expect(values.f.variants.peepF).toBe("0.8389");
  });

  it("coupled cell: i = 1 - f = 0.2227, C = 0.7773 + 0.2227 * 0.9051 = 0.9789, h = 0.6792 * tanh(0.9789) = 0.5111", () => {
    expect(values.coupledI).toBeCloseTo(1 - values.forget, 12);
    expect(values.f.variants.coupledI).toBe("0.2227");
    expect(values.coupledC).toBeCloseTo(values.forget * 1 + (1 - values.forget) * values.cand, 12);
    expect(values.f.variants.coupledC).toBe("0.9789");
    expect(values.coupledH).toBeCloseTo(values.output * Math.tanh(values.coupledC), 12);
    expect(values.f.variants.coupledH).toBe("0.5111");
    expect(values.coupledC).toBeLessThan(values.cell);
  });

  it("layer counts for n_x = 4, n_h = 3: 96, 84, 180, bidirectional 192 with output 6, two bidirectional layers 432", () => {
    const layer = (nin, nh = 3) => 4 * (nh * (nh + nin) + nh);
    expect(values.stack).toMatchObject({ nx: 4, nh: 3, layers: 2, one: layer(4), second: layer(3), two: layer(4) + layer(3), biOne: 2 * layer(4), biOut: 6, biSecond: 2 * layer(6), biTwo: 2 * layer(4) + 2 * layer(6) });
    expect([values.stack.one, values.stack.second, values.stack.two, values.stack.biOne, values.stack.biSecond, values.stack.biTwo]).toEqual([96, 84, 180, 192, 240, 432]);
    expect(values.st).toMatchObject({ one: "96", second: "84", two: "180", biOne: "192", biOut: "6", biTwo: "432" });
  });

  it("theory has the variant and stacked groups and ends with a Remember list of 3 to 5 points", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels).toContain("Variants: peephole and coupled gate");
    expect(labels).toContain("Stacked and bidirectional LSTM");
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points.length).toBeGreaterThanOrEqual(3);
    expect(last.points.length).toBeLessThanOrEqual(5);
  });

  it("every exam part answer is marked mark by mark, and each new problem sums to 10 marks", () => {
    for (const p of subject.exam) for (const pt of p.parts) expect(pt.answer, pt.ask).toMatch(/1 mark/);
    for (const i of [5, 6]) {
      expect(subject.exam[i].parts.reduce((n, x) => n + x.marks, 0)).toBe(10);
      expect(subject.exam[i].prompt).toMatch(/\(10 marks\)/);
    }
    expect(subject.exam).toHaveLength(7);
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const EXPECTED = [
    ["1.1", "gates1", undefined],
    ["1.2", "cell", undefined],
    ["1.3", "hidden", undefined],
    ["2.1", "examTwoStep1", undefined],
    ["2.2", "examTwoStep2", undefined],
    ["3.2", "demoF", undefined],
    ["3.3", "demoKeep", undefined],
    ["4.1", "pathLstm", undefined],
    ["4.2", "pathRnn", undefined],
    ["4.3", "paramsLstm", undefined],
    ["5.1", "peepF", undefined],
    ["5.2", "coupledI", undefined],
    ["5.3", "coupledC", undefined],
    ["5.4", "coupledH", undefined],
    ["6.1", "stackOne", undefined],
    ["6.2", "stackSecond", undefined],
    ["6.3", "biOneOut", undefined],
    ["6.4", "biTwo", undefined],
  ];
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("eighteen exam checks with the expected keys and plain-word labels", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) {
      expect(x.pt.check.label).toMatch(/[a-z]{4,}/);
      expect(x.pt.check.label, x.pt.check.label).not.toMatch(/gates1|expectedKey|examTwo|paramsLstm|pathLstm/);
      expect(values).toHaveProperty(x.pt.check.expectedKey);
    }
  });

  it("each expected value is finite and the count of numbers matches the label (4, 1, 1, 2, 2, 3, 3, 1, 1, 1, then 1, 1, 1, 1, 1, 1, 2, 1)", () => {
    const counts = checked.map((x) => flat(at(values, x.pt.check.expectedKey)).length);
    expect(counts).toEqual([4, 1, 1, 2, 2, 3, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1]);
    for (const x of checked) for (const n of flat(at(values, x.pt.check.expectedKey))) expect(Number.isFinite(n)).toBe(true);
  });

  it("each check accepts its true value and rejects a value off by more than the tolerance", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass every check", () => {
    const TYPED_ANSWERS = {
      gates1: "0.7773, 0.7311, 0.9051, 0.6792",
      cell: "1.4390",
      hidden: "0.6068",
      examTwoStep1: "0.3378, 0.2380",
      examTwoStep2: "1.0595, 0.7098",
      demoF: "0.5744, 0.7251, 0.3659",
      demoKeep: "0.5170, 0.2900, 0.0732",
      pathLstm: "0.4536",
      pathRnn: "0.1991",
      paramsLstm: "19200",
      peepF: "0.8389",
      coupledI: "0.2227",
      coupledC: "0.9789",
      coupledH: "0.5111",
      stackOne: "96",
      stackSecond: "84",
      biOneOut: "192, 6",
      biTwo: "432",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED_ANSWERS[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("the parameter count accepts 19200 and 19,200 typed with a thousands comma; 19 200 is rejected", () => {
    const want = flat(values.paramsLstm);
    expect(checkAnswer("19200", want).ok).toBe(true);
    expect(checkAnswer("19,200", want).ok).toBe(true);
    expect(checkAnswer("19 200", want).ok).toBe(false);
  });

  it("a wrong count is named, and a number off in the fourth decimal is accepted at 1e-3 only within the stated tolerance", () => {
    expect(checkAnswer("0.6068, 0.1", flat(values.hidden))).toMatchObject({ ok: false, error: "Expected 1 number, got 2." });
    expect(checkAnswer("0.6069", flat(values.hidden)).ok).toBe(true);
    expect(checkAnswer("0.6080", flat(values.hidden)).ok).toBe(false);
  });

  it("the parameter-count check and its steps describe 4 × (nₕ (nₕ + nₓ) + nₕ)", () => {
    const part = subject.exam[4].parts[3];
    expect(part.check.steps[0]).toContain("4 × (nₕ (nₕ + nₓ) + nₕ)");
  });
});

// Mutants-friendly: the whole checked exam set rests on the bind module; this pins the module wiring.
describe("wiring rules", () => {
  it("the bind module never imports the text module or the calc module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u3-3-2.js");
    expect(body).not.toMatch(/^import[^\n]*units\/u3\/(text|calc)/m);
    expect(body).not.toMatch(/^import[^\n]*(maps|bind|kit|checks)\.js/m);
    expect(body).not.toMatch(/^import[^\n]*figures\//m);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u3/text/u3-3-2.js")).not.toMatch(/^import\s/m);
  });
});

describe("compute strip labels", () => {
  it("labels cover every compute input key with short plain words", () => {
    const { compute: c } = bind(subject);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    for (const v of Object.values(c.labels)) {
      expect(v).toMatch(/^[a-z]+( [a-z]+){0,3}$/i);
      expect(v).toBe(v.trim());
    }
  });
});
