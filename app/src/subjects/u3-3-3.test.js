// 3.3.3 GRU: binding values (independent recompute), content rules, exam checks, typed-literal guard (R38, R40).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u3/text/u3-3-3.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u3-3-3.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

// Plain Math reference, not js/core: GRU step for x = 1, h = 0.5 and the weights in the text.
const sig = (x) => 1 / (1 + Math.exp(-x));
const REF = (() => {
  const z = sig(0.5 * 0.5 + 1 * 1); // zh*h + zx*x
  const r = sig(1 * 0.5 + 0.5 * 1); // rh*h + rx*x
  const rh = r * 0.5;
  const candPre = 1 * rh + 1 * 1;
  const cand = Math.tanh(candPre);
  const h = (1 - z) * 0.5 + z * cand;
  return { z, r, rh, candPre, cand, h, zPre: 1.25, rPre: 1 };
})();
const NH = 64;
const NX = 10;
const BLOCK = NH * (NH + NX) + NH; // 4800

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. Author-only metadata (data, figure notes) skipped.

const bound = bind(subject);
const { values, compute } = bound;
const FILL_CHECK = (q) => (q.compute ? { ...values, input: compute.input } : values);

describe("bind(subject): raw values against the independent reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(30);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the worked step matches the reference: z, r, r*h, candidate, new state (h)", () => {
    expect(values.z).toBeCloseTo(REF.z, 12);
    expect(values.r).toBeCloseTo(REF.r, 12);
    expect(values.rh).toBeCloseTo(REF.rh, 12);
    expect(values.candPre).toBeCloseTo(REF.candPre, 12);
    expect(values.cand).toBeCloseTo(REF.cand, 12);
    expect(values.h).toBeCloseTo(REF.h, 12);
    expect(values.zPre).toBeCloseTo(REF.zPre, 12);
    expect(values.rPre).toBeCloseTo(REF.rPre, 12);
  });

  it("the input and old state are the text values: x = 1, h = 0.5, weights (0.5, 1), (1, 0.5), (1, 1)", () => {
    expect(values.x).toBe(1);
    expect(values.hPrev).toBe(0.5);
    expect(values.p).toEqual({ zh: 0.5, zx: 1, rh: 1, rx: 0.5, ch: 1, cx: 1 });
  });

  it("parameter counts: block 4800, RNN 4800, GRU 14400, LSTM 19200 for nh 64 and nx 10", () => {
    expect(values.nx).toBe(NX);
    expect(values.nh).toBe(NH);
    expect(values.block).toBe(BLOCK);
    expect(values.rnnCount).toBe(BLOCK);
    expect(values.gruCount).toBe(3 * BLOCK);
    expect(values.lstmCount).toBe(4 * BLOCK);
    expect(values.rnnCount).toBe(NH * NH + NH * NX + NH);
  });

  it("intuition start: z = 0.5, startH = 0.5*0.5 + 0.5*candidate", () => {
    expect(values.zStart).toBe(0.5);
    expect(values.startH).toBeCloseTo(0.5 * 0.5 + 0.5 * REF.cand, 12);
    expect(values.zr).toEqual([values.z, values.r]);
  });

  it("the compute example (z 0.25, old 0.8, candidate 0.4): keep, parts, right value and the three mistakes", () => {
    const keep = 0.75;
    expect(values.alt.keep).toBeCloseTo(keep, 12);
    expect(values.alt.keepPart).toBeCloseTo(0.6, 12); // keep * old: candidate term dropped
    expect(values.alt.writePart).toBeCloseTo(0.1, 12); // z * candidate
    expect(values.alt.h).toBeCloseTo(0.7, 12); // right value
    expect(values.alt.swapped).toBeCloseTo(0.5, 12); // z weights the old state
    expect(values.alt.unweighted).toBeCloseTo(1, 12); // candidate added in full
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds the 4-dp strings printed in the text", () => {
    expect(values.f.z).toBe("0.7773");
    expect(values.f.r).toBe("0.7311");
    expect(values.f.rh).toBe("0.3655");
    expect(values.f.candPre).toBe("1.3655");
    expect(values.f.cand).toBe("0.8777");
    expect(values.f.h).toBe("0.7936");
    expect(values.f.zPre).toBe("1.2500");
    expect(values.f.rPre).toBe("1.0000");
    expect(values.f.keepPart).toBe("0.1114");
    expect(values.f.writePart).toBe("0.6822");
    expect(values.f.keep).toBe("0.2227");
  });

  it("values.f.alt holds the compute strings: keep 0.7500, parts 0.6000 and 0.1000, right 0.7000", () => {
    expect(values.f.alt.keep).toBe("0.7500");
    expect(values.f.alt.keepPart).toBe("0.6000");
    expect(values.f.alt.writePart).toBe("0.1000");
    expect(values.f.alt.h).toBe("0.7000");
  });

  it("every f leaf is a 4-dp string (no NaN, undefined, dash or infinity)", () => {
    expect(rawLeaves(values.f.p ?? {})).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.c holds the thousands strings the prose uses: 4,800, 4,800, 14,400, 19,200", () => {
    expect(values.c).toEqual({ block: "4,800", rnn: "4,800", gru: "14,400", lstm: "19,200", attn: "16,384" });
  });

  it("compute input is the alternative example and options are four finite numbers", () => {
    expect(compute.input).toEqual({ z: 0.25, oldState: 0.8, candidate: 0.4 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and the three mistakes, sorted ascending, printed 0.5000 0.6000 0.7000 1.0000", () => {
    const expected = [0.5, 0.6, 0.7, 1];
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.5000", "0.6000", "0.7000", "1.0000"]);
  });

  it("compute options are distinct at 4 decimals; the right value (recomputed from the input) appears once, at the check answer index", () => {
    const { z, oldState, candidate } = compute.input;
    const right = (1 - z) * oldState + z * candidate; // recomputed in the test
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === fmt(right))).toHaveLength(1);
    const computeQ = subject.check.find((q) => q.compute === true);
    expect(compute.options[computeQ.answer]).toBeCloseTo(right, 9);
    expect(at4[computeQ.answer]).toBe("0.7000");
  });
});

describe("second GRU step and comparison numbers (hand-derived)", () => {
  const sig = (x) => 1 / (1 + Math.exp(-x));
  it("x = 2, h = -0.5: z = sigmoid(0.5), r = sigmoid(1.75), candidate tanh(0.574), h = 0.1339", () => {
    const z = sig(1 * -0.5 + 0.5 * 2);
    const r = sig(0.5 * -0.5 + 1 * 2);
    const cand = Math.tanh(1 * (r * -0.5) + 0.5 * 2);
    expect(values.g2.z).toBeCloseTo(z, 12);
    expect(values.g2.r).toBeCloseTo(r, 12);
    expect(values.g2.candPre).toBeCloseTo(r * -0.5 + 1, 12);
    expect(values.g2.cand).toBeCloseTo(cand, 12);
    expect(values.g2.h).toBeCloseTo((1 - z) * -0.5 + z * cand, 12);
    expect(values.f.g2).toMatchObject({ z: "0.6225", r: "0.8520", cand: "0.5183", h: "0.1339" });
    expect(values.zr2).toEqual([values.g2.z, values.g2.r]);
    expect(values.cand2).toBe(values.g2.cand);
    expect(values.h2).toBe(values.g2.h);
  });

  it("comparison data: n = 50 steps, path 49, attention block 4 * 64 * 64 = 16,384", () => {
    expect(values.compare).toMatchObject({ n: 50, path: 49, d: 64, attn: 16384, rnn: 4800, gru: 14400, lstm: 19200 });
    expect(values.cmp).toMatchObject({ n: "50", path: "49" });
  });

  it("theory has the GRU-or-LSTM choice and the Transformer groups and ends with Remember (3 to 5 points)", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels).toContain("Choosing a GRU or an LSTM");
    expect(labels).toContain("Recurrent cells against the Transformer");
    expect(subject.theory.at(-1).label).toBe("Remember");
    expect(subject.theory.at(-1).points.length).toBeGreaterThanOrEqual(3);
    expect(subject.theory.at(-1).points.length).toBeLessThanOrEqual(5);
  });

  it("every exam part answer is marked mark by mark; the new problem sums to 10 marks", () => {
    for (const p of subject.exam) for (const pt of p.parts) expect(pt.answer, pt.ask).toMatch(/1 mark/);
    expect(subject.exam[2].parts.reduce((n, x) => n + x.marks, 0)).toBe(10);
    expect(subject.exam[2].prompt).toMatch(/\(10 marks\)/);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 1, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each check question has 4 options and 4 why entries, and fills with the bound values", () => {
    subject.check.forEach((q, i) => {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
      const vals = FILL_CHECK(q);
      expect(() => fill(q.q, vals), `check ${i} q`).not.toThrow();
      q.why.forEach((w) => expect(() => fill(w, vals), `check ${i} why`).not.toThrow());
      q.options.forEach((o) => expect(() => fill(o, vals), `check ${i} option`).not.toThrow());
    });
    // The compute question needs its input: without it fill must throw, not print a blank.
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.z\}\}/);
  });

  it("the correct option is at most 1.25 times the mean length of the other three (non-compute questions)", () => {
    subject.check.forEach((q, i) => {
      if (q.compute) return;
      const lens = q.options.map((o) => fill(o, values).length);
      const others = lens.filter((_, k) => k !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(lens[q.answer], `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("each why names its mistake: the correct why starts with Correct, the others with Not correct", () => {
    subject.check.forEach((q, i) => {
      if (q.compute) return;
      q.why.forEach((w, k) => {
        const head = /^(Correct|Not correct)/.exec(w)?.[1];
        expect(head, `check ${i} why ${k}`).toBe(k === q.answer ? "Correct" : "Not correct");
      });
    });
  });

  it("the compute why lines show the filled numbers: the right line, the swapped 0.5000 and the unweighted 1.0000", () => {
    const vals = FILL_CHECK(subject.check[4]);
    const why = subject.check[4].why.map((w) => fill(w, vals));
    // Printed as filled: 4-dp strings from values.f.alt, so the right line reads 0.7500 / 0.6000 / 0.1000 / 0.7000.
    expect(why[2]).toContain("0.7500 × 0.8 + 0.25 × 0.4 = 0.6000 + 0.1000 = 0.7000");
    expect(why[0]).toContain("0.5000");
    expect(why[3]).toContain("1.0000");
  });

  it("the worked step fills with the 4-dp numbers in each row", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values)).join("\n");
    expect(calc).toContain("0.7773");
    expect(calc).toContain("0.7311");
    expect(calc).toContain("0.3655");
    expect(calc).toContain("0.8777");
    expect(calc).toContain("0.7936");
  });

  it("workItOut has six steps (kind calc) and seeIt has five captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject).filter((t) => !/^s\.check\.4\./.test(t.path));
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
    texts(subject.check[4]).forEach((t) => expect(() => fill(t.s, FILL_CHECK(subject.check[4]))).not.toThrow());
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? FILL_CHECK(subject.check[4]) : values;
      if (t.key === "formula") {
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
    expect(maths).toBeGreaterThanOrEqual(30);
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference in any visible string (R-patterns)", () => {
    const hits = [];
    for (const t of texts(subject)) {
      const out = fill(t.s, t.path.startsWith("s.check.4.") ? FILL_CHECK(subject.check[4]) : values);
      // Math is rendered by KaTeX: lint the prose pieces only, and flag any raw TeX left in them.
      const pieces = t.key === "formula" ? [] : splitMath(out);
      const prose = pieces.filter((p) => !p.math).map((p) => p.text).join(" ");
      if (SLIDE_REF.test(prose) || EXAM_REF.test(prose)) hits.push(`${t.path}: ${prose.slice(0, 80)}`);
      if (RAW_TEX.test(prose)) hits.push(`${t.path} raw TeX: ${prose.slice(0, 80)}`);
    }
    expect(hits).toEqual([]);
  });
});

describe("exam checks", () => {
  // Expected keys and tolerances per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "zr", undefined],
    ["0.2", "cand", undefined],
    ["0.3", "h", undefined],
    ["1.0", "rnnCount", undefined],
    ["1.1", "gruCount", undefined],
    ["1.2", "lstmCount", undefined],
    ["2.1", "zr2", undefined],
    ["2.2", "cand2", undefined],
    ["2.3", "h2", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("nine numeric parts carry the expected keys; the explain parts have no check", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(subject.exam[0].parts[0].check).toBeUndefined();
    expect(subject.exam[1].parts[3].check).toBeUndefined();
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expectedKey resolves to finite numbers; the checker accepts the value and rejects a changed one", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(want.every(Number.isFinite), x.pt.check.expectedKey).toBe(true);
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("typed 4-dp answers pass each numeric part: 0.7773, 0.7311 | 0.8777 | 0.7936 | 4800 | 14400 | 19200", () => {
    expect(checkAnswer("0.7773, 0.7311", flat(values.zr)).ok).toBe(true);
    expect(checkAnswer("0.8777", flat(values.cand)).ok).toBe(true);
    expect(checkAnswer("0.7936", flat(values.h)).ok).toBe(true);
    // Thousands separators: the checker must read 14,400 as one number (see the report).
    expect(checkAnswer("4800", flat(values.rnnCount)).ok).toBe(true);
    expect(checkAnswer("14400", flat(values.gruCount)).ok).toBe(true);
    expect(checkAnswer("19200", flat(values.lstmCount)).ok).toBe(true);
  });

  it("a wrong count is named and the wrong blend value is rejected", () => {
    expect(checkAnswer("0.7773", flat(values.zr))).toMatchObject({ ok: false, error: "Expected 2 numbers, got 1." });
    expect(checkAnswer("0.6822", flat(values.h)).ok).toBe(false); // the writePart alone is not the new state
    expect(checkAnswer("0.1114, 0.6822", flat(values.h)).ok).toBe(false);
  });

  it("the reset gate sits in the second slot of zr: swapping z and r is rejected", () => {
    expect(checkAnswer("0.7311, 0.7773", flat(values.zr)).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const steps = subject.exam[0].parts[2].check.steps;
    expect(fill(steps[0], values)).toBe("Reset the old state first: 0.7311·0.5 = 0.3655. Then apply tanh to 1·0.3655 + 1·1.");
    expect(fill(subject.exam[0].parts[1].answer, values)).toContain("0.7773");
  });
});

// Every decimal typed in the prose and the bound value (or input constant) it stands for, at the digits it prints.
const TYPED = [
  ["0.5", ["hPrev", "p.zh", "p.rx", "zStart"], 1],
  ["1.25", ["zPre"], 2],
  ["0.7773", ["z"], 4],
  ["0.7311", ["r"], 4],
  ["0.3655", ["rh"], 4],
  ["1.3655", ["candPre"], 4],
  ["0.8777", ["cand"], 4],
  ["0.7936", ["h"], 4],
  ["0.1114", ["keepPart"], 4],
  ["0.6822", ["writePart"], 4],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => t.key !== "formula");
  // Strip {{placeholders}} and sub/superscripts so only typed prose numbers remain.
  const bareOf = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      for (const m of bareOf(t.s).matchAll(/(?<![\w.])-?\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    const joined = prose.map((t) => bareOf(t.s)).join("\n");
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("integer literals of two or more digits: 4,800, 14,400, 19,200, 4,096, 640, 64, 74 and the year 2014 each match their value", () => {
    const joined = prose.map((t) => bareOf(t.s)).join("\n");
    expect(values.block.toLocaleString("en-US")).toBe("4,800");
    expect(values.gruCount.toLocaleString("en-US")).toBe("14,400");
    expect(values.lstmCount.toLocaleString("en-US")).toBe("19,200");
    expect(NH * NH).toBe(4096);
    expect(NH * NX).toBe(640);
    expect(NH + NX).toBe(74);
    expect(joined).toContain("14,400");
    expect(joined).toContain("19,200");
    expect(joined).toContain("4,800");
    expect(joined).toContain("4,096");
    expect(joined).toContain("640");
    expect(joined).toContain("2014");
  });

  it("no prose sentence claims a tolerance or a rounding gap (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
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
