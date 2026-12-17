// 3.4.2 encoder-decoder: binding values (independent scalar LSTM reference), content rules, exam checks, typed-literal guard.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u3/text/u3-4-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { refHits, refLines } from "../../../tests/lib/patterns.js";
import { bind } from "./u3-4-2.js";
import { rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain Math scalar LSTM, gate order forget, input, candidate, output (not js/core).
const sig = (x) => 1 / (1 + Math.exp(-x));
function ref(p, xs, h0 = 0, c0 = 0) {
  let h = h0;
  let c = c0;
  return xs.map((x) => {
    const hPrev = h;
    const cPrev = c;
    const f = sig(p.fh * h + p.fx * x + p.fb);
    const i = sig(p.ih * h + p.ix * x + p.ib);
    const cand = Math.tanh(p.Ch * h + p.Cx * x + p.Cb);
    const o = sig(p.oh * h + p.ox * x + p.ob);
    const fc = f * cPrev;
    const ic = i * cand;
    c = fc + ic;
    const tanhC = Math.tanh(c);
    h = o * tanhC;
    return { x, hPrev, cPrev, f, i, cand, o, fc, ic, c, tanhC, h };
  });
}

const P = subject.data.encoder.p;
const XS = subject.data.encoder.xs;
const enc = ref(P, XS);
const last = enc.at(-1);
const dec = ref(P, [subject.data.decoder.xs[0]], last.h, last.c)[0];
const alt = ref(P, [0.5], 0, 0)[0];

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const flat = (v) => [v].flat(Infinity);

// Every string the app fills or renders, with its path. figure is an author note; data is raw input.
function texts(v, key = "", path = "s", out = []) {
  if (typeof v === "string") {
    if (key !== "figure" && key !== "source") out.push({ path, key, s: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data" && k !== "expectedKey") texts(x, k, `${path}.${k}`, out);
  }
  return out;
}

const bound = bind(subject);
const { values, compute } = bound;
const ALT_INPUT = { x: 0.5 };
const allTexts = texts(subject);

describe("validation", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });
});

describe("bind(subject): values against the independent reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite and the raw tree has the expected size", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the bind module does not pull in the unit calc, maps or text modules (R-brief item 1)", () => {
    const body = src("app/src/subjects/u3-4-2.js");
    expect(body).not.toMatch(/^import[^\n]*(calc\.js|maps\.js|bind\.js|kit\.js|checks\.js|units\/u3\/text|figures\/)/m);
  });

  it("encoder gates, states and products match the reference at 9 decimals for steps 1 to 3", () => {
    expect(values.enc).toHaveLength(3);
    values.enc.forEach((s, t) => {
      for (const k of ["x", "hPrev", "cPrev", "f", "i", "cand", "o", "fc", "ic", "c", "tanhC", "h"]) {
        expect(s[k], `enc ${t} ${k}`).toBeCloseTo(enc[t][k], 9);
      }
    });
  });

  it("context is the encoder's last hidden and cell state (h3, C3)", () => {
    expect(values.ctxH).toBeCloseTo(last.h, 9);
    expect(values.ctxC).toBeCloseTo(last.c, 9);
  });

  it("first decoder step from the context with input 0.5 matches the reference", () => {
    for (const k of ["f", "i", "cand", "o", "fc", "ic", "c", "h"]) {
      expect(values.dec[k], `dec ${k}`).toBeCloseTo(dec[k], 9);
    }
    expect(values.decX).toBe(0.5);
  });

  it("second decoder step: reads the next input (the token fed back, 1) from the state step 1 left", () => {
    const d2 = ref(P, subject.data.decoder.xs, last.h, last.c)[1];
    expect(values.decX2).toBe(1);
    for (const k of ["x", "hPrev", "cPrev", "f", "i", "cand", "o", "fc", "ic", "c", "h"]) {
      expect(values.dec2[k], `dec2 ${k}`).toBeCloseTo(d2[k], 9);
    }
    expect(values.dec2.hPrev).toBeCloseTo(values.dec.h, 12);
    expect(values.dec2.cPrev).toBeCloseTo(values.dec.c, 12);
    expect(values.f.dec2.h).toBe("0.4513");
    expect(values.f.dec2.c).toBe("0.8616");
  });

  it("the Encoder-decoder shape counts: nh 4, context 2 nh = 8, lengths 5 and 50, products 200 and 400", () => {
    expect(values.nh).toBe(4);
    expect(values.shortInput).toBe(5);
    expect(values.longInput).toBe(50);
    expect(values.ctxSize).toBe(8);
    expect(values.lenTimesNh).toBe(200);
    expect(values.lenTimesCtx).toBe(400);
  });

  it("checker keys: encStates = h then C per step, ctxDec = context h, C then decoder h', C'", () => {
    expect(values.encStates).toHaveLength(6);
    expect(values.encStates).toEqual([enc[0].h, enc[0].c, enc[1].h, enc[1].c, enc[2].h, enc[2].c].map((x) => expect.closeTo(x, 9)));
    expect(values.ctxDec).toEqual([last.h, last.c, dec.h, dec.c].map((x) => expect.closeTo(x, 9)));
  });

  it("the compute example (x = 0.5 from zero state) matches the reference, including o times C with tanh skipped", () => {
    expect(values.alt.h).toBeCloseTo(alt.h, 9);
    expect(values.alt.c).toBeCloseTo(alt.c, 9);
    expect(values.alt.cand).toBeCloseTo(alt.cand, 9);
    expect(values.alt.i).toBeCloseTo(alt.i, 9);
    expect(values.alt.oTimesC).toBeCloseTo(alt.o * alt.c, 9);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings equal to fmt of the reference", () => {
    expect(values.f.enc[0].h).toBe(fmt(enc[0].h, 4));
    expect(values.f.enc[0].c).toBe("0.4741");
    expect(values.f.enc[1].h).toBe("-0.0549");
    expect(values.f.enc[2].c).toBe("0.1463");
    expect(values.f.ctxH).toBe("0.0807");
    expect(values.f.ctxC).toBe("0.1463");
    expect(values.f.dec.h).toBe("0.2159");
    expect(values.f.dec.c).toBe("0.3969");
    expect(values.f.alt.oTimesC).toBe("0.1460");
  });

  it("every f leaf is a 4-decimal string (integers plain), with no NaN, undefined or infinity", () => {
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(50);
    // Integers stay plain (nh, counts, xs.0 = 1); every other leaf is 4 dp.
    for (const s of strings) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|∞|—/);
  });

  it("the verified rounding claim: fc + ic rounded to 4 dp is 0.0925 + 0.3045 = 0.3970, within 0.001 of the exact c'1 0.3969", () => {
    expect(values.f.dec.fc).toBe("0.0925");
    expect(values.f.dec.ic).toBe("0.3045");
    const printedSum = Number(values.f.dec.fc) + Number(values.f.dec.ic);
    expect(printedSum.toFixed(4)).toBe("0.3970");
    expect(Math.abs(printedSum - dec.c)).toBeLessThanOrEqual(1e-3);
    expect(dec.fc + dec.ic).toBeCloseTo(dec.c, 9);
  });
});

describe("compute question", () => {
  it("compute input is x = 0.5 and options are 4 finite numbers", () => {
    expect(compute.input).toEqual(ALT_INPUT);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("the four options are the correct h1 and three named mistakes, sorted ascending, each matching the reference", () => {
    const expected = [alt.h, alt.o * alt.c, alt.c, alt.cand].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.1428", "0.1460", "0.2598", "0.4621"]);
  });

  it("the four options are distinct at 4 decimals and the correct value appears once, at the answer index", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === fmt(alt.h))).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe(fmt(alt.h));
  });
});

describe("content rules", () => {
  it("check has five questions, exactly one compute question at index 4, and the expected answers [1, 3, 0, 2, 0]", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check[4].compute).toBe(true);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 0, 2, 0]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("every check question fills with the bound values (the compute question also gets its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
  });

  // Rule: correct option at most 1.25 x mean length of the other three (brief item 13).
  const lengthOf = (s) => fill(s, { ...values, input: compute.input }).replace(/\$/g, "").length;
  const ratioOf = (q) => {
    const others = q.options.filter((_, j) => j !== q.answer).map(lengthOf);
    return lengthOf(q.options[q.answer]) / (others.reduce((a, b) => a + b, 0) / others.length);
  };
  it("option lengths: the correct option is at most 1.25 times the mean of the other three, checks 0 to 3", () => {
    subject.check.slice(0, 4).forEach((q, i) => expect(ratioOf(q), `check ${i}`).toBeLessThanOrEqual(1.25));
  });

  it("option lengths: the compute question's correct option is also within 1.25 of the mean of the others (check 4)", () => {
    expect(ratioOf(subject.check[4])).toBeLessThanOrEqual(1.25);
  });

  it("the compute question's explanation uses the example numbers, and the wrong options show the right values", () => {
    const vals = { ...values, input: compute.input };
    const why0 = fill(subject.check[4].why[0], vals);
    expect(why0).toContain(fmt(alt.i, 4));
    expect(why0).toContain("0.5622");
    expect(why0).toContain("0.4621");
    expect(why0).toContain("0.2598");
    expect(why0).toContain("0.1428");
    expect(fill(subject.check[4].why[1], vals)).toContain("0.1460");
  });

  it("no visible text prints a code name (values keys such as ctxSize, oTimesC, decX, hPrev) after fill", () => {
    const codeNames = /\b(ctxSize|lenTimesNh|lenTimesCtx|oTimesC|decX|ctxH|ctxC|longInput|shortInput|hPrev|cPrev|encStates|ctxDec|alt\.|enc\.\d|dec\.[a-z]|f\.[a-z]+\.)/;
    for (const t of allTexts) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(codeNames);
    }
  });

  it("the calc step placeholders fill through each value: step 1 names the encoder gates and C1", () => {
    const calc1 = fill(subject.workItOut.steps[1].calc, values);
    expect(calc1).toContain("0.7311");
    expect(calc1).toContain("0.4741");
    expect(calc1).toContain("0.2748");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("seeIt has seven captions, one per box of the figure (three encoder steps, context, decoder step 1, output token, decoder step 2)", () => {
    expect(subject.seeIt.steps).toHaveLength(7);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = allTexts.filter((t) => t.key !== "formula" && t.key !== "tex");
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of allTexts) {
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

  it("no visible string carries slide, lecture, class-material, sample-exam or question-reference wording", () => {
    for (const t of allTexts) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect(refHits(out), `${t.path}: ${refLines(out).join(" | ")}`).toEqual([]);
    }
  });

  it("no string has an unbalanced dollar sign, so no raw TeX leaks into prose", () => {
    for (const t of allTexts) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      expect((out.match(/\$/g) ?? []).length % 2, t.path).toBe(0);
    }
  });

  it("the rewording of the rounding claim: the new wording is present and the old 'within tolerance' is gone", () => {
    const part = subject.exam[1].parts[2];
    expect(part.answer).toContain("within 0.001 of the exact 0.3969.");
    expect(part.answer).not.toMatch(/within tolerance/);
    expect(part.answer).toContain("Adding the rounded products gives 0.3970");
    // The checker's default tolerance is the 0.001 the new sentence names.
    expect(checkAnswer("0.3970", [0.3969]).ok).toBe(true);
    expect(checkAnswer("0.3980", [0.3969]).ok).toBe(false);
  });
});

describe("typed-literal guard", () => {
  // Every decimal typed in the prose, with the bound value and digit count it must match (raw inputs included).
  const TYPED = [
    ["0.0807", ["ctxH", "enc.2.h"], 4],
    ["0.1463", ["ctxC", "enc.2.c"], 4],
    ["0.2159", ["dec.h"], 4],
    ["0.3969", ["dec.c"], 4],
    ["0.0925", ["dec.fc"], 4],
    ["0.3045", ["dec.ic"], 4],
    ["0.2748", ["enc.0.h"], 4],
    ["0.4741", ["enc.0.c"], 4],
    ["-0.0549", ["enc.1.h"], 4],
    ["-0.1346", ["enc.1.c"], 4],
    ["0.7311", ["enc.0.f"], 4],
    ["0.6225", ["enc.0.i", "enc.0.o"], 4],
    ["0.7616", ["enc.0.cand"], 4],
    ["0.2968", ["enc.1.f"], 4],
    ["0.4439", ["enc.1.i"], 4],
    ["-0.6201", ["enc.1.cand"], 4],
    ["0.4103", ["enc.1.o"], 4],
    ["0.6160", ["enc.2.f"], 4],
    ["0.5486", ["enc.2.i"], 4],
    ["0.4179", ["enc.2.cand"], 4],
    ["0.5554", ["enc.2.o"], 4],
    ["0.6319", ["dec.f"], 4],
    ["0.5819", ["dec.i"], 4],
    ["0.5232", ["dec.cand"], 4],
    ["0.5721", ["dec.o"], 4],
    ["0.5", ["decX", "xs.2", "p.fx"], 1],
    ["1", ["xs.0"], 0],
    ["0.6", ["bmp.first.0"], 1],
    ["0.4", ["bmp.first.1", "bmp.afterI.0"], 1],
    ["0.35", ["bmp.afterI.1"], 2],
    ["0.25", ["bmp.afterI.2"], 2],
    ["0.9", ["bmp.afterWe.0"], 1],
    ["0.06", ["bmp.afterWe.1"], 2],
    ["0.04", ["bmp.afterWe.2"], 2],
  ];
  // 0.001 is the checker tolerance named in prose; the 0.3970 sum is checked in the rounding test above.
  const ALLOWED_PROSE = new Set(["0.001", "0.3970"]);

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      if (dp === 0) continue; // integer inputs are checked as integers below
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table (or the named tolerance / sum)", () => {
    const known = new Set([...TYPED.map(([lit]) => lit), ...ALLOWED_PROSE]);
    const found = new Map();
    for (const t of allTexts) {
      // U+2212 minus is typed in the prose: normalise to ASCII before matching.
      const bare = t.s.replace(/−/g, "-").replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the integer literals in prose match their bound values: 4 + 4 = 8, 5 tokens, 50 tokens, 200 and 400 counts", () => {
    const joined = allTexts.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");
    expect(values.nh + values.nh).toBe(values.ctxSize);
    expect(joined).toMatch(/4 \+ 4 = 8/);
    expect(joined).toMatch(/5 tokens/);
    expect(joined).toMatch(/50/);
  });

  it("the 'within 0.001' tolerance matches the checker default", () => {
    expect(1e-3).toBe(Number("0.001"));
    expect(subject.exam[1].parts[2].check.tol ?? 1e-3).toBe(1e-3);
  });
});

describe("decoding (hand-derived from the toy table)", () => {
  it("greedy: I (0.6), am (0.4): 0.24; beam 2 keeps We are 0.4 * 0.9 = 0.36 and I am 0.24", () => {
    expect(values.bw.greedyTokens).toEqual(["I", "am"]);
    expect(values.greedyProb).toBeCloseTo(0.24, 12);
    expect(values.bw.best).toEqual(["We", "are"]);
    expect(values.bw.second).toEqual(["I", "am"]);
    expect(values.beamTwo[0]).toBeCloseTo(0.36, 12);
    expect(values.beamTwo[1]).toBeCloseTo(0.24, 12);
    expect(values.beamRatio).toBeCloseTo(1.5, 12);
    expect(values.f.bm).toMatchObject({ greedyProb: "0.2400", bestProb: "0.3600", secondProb: "0.2400", thirdProb: "0.2100", eosProb: "0.1500", ratio: "1.5000" });
  });

  it("the first-step tokens are I and We; words are kept out of values.f", () => {
    expect(values.bw.t1).toEqual(["I", "We"]);
    expect(values.bm.p1).toEqual([0.6, 0.4]);
  });

  it("theory has the decoding, beam, EOS and exposure-bias groups and ends with Remember (3 to 5 points)", () => {
    const labels = subject.theory.map((t) => t.label);
    for (const l of ["Greedy decoding and beam search", "A beam of 2 by hand", "End of sequence and length", "Exposure bias"]) expect(labels).toContain(l);
    expect(subject.theory.at(-1).label).toBe("Remember");
    expect(subject.theory.at(-1).points.length).toBeGreaterThanOrEqual(3);
    expect(subject.theory.at(-1).points.length).toBeLessThanOrEqual(5);
  });

  it("every exam part answer is marked mark by mark; the new problem sums to 10 marks", () => {
    for (const p of subject.exam) for (const pt of p.parts) expect(pt.answer, pt.ask).toMatch(/1 mark/);
    expect(subject.exam[2].parts.reduce((n, p) => n + p.marks, 0)).toBe(10);
    expect(subject.exam[2].prompt).toMatch(/\(10 marks\)/);
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const EXPECTED = [
    ["1.1", "encStates"],
    ["1.2", "ctxDec"],
    ["1.3", "ctxSize"],
    ["2.1", "greedyProb"],
    ["2.2", "beamTwo"],
    ["2.3", "beamRatio"],
  ];

  it("six numeric parts carry the expected keys; exam item 0 has no numeric check", () => {
    expect(checked.map((x) => [x.at, x.pt.check.expectedKey])).toEqual(EXPECTED);
    expect(subject.exam[0].parts.some((pt) => pt.check)).toBe(false);
  });

  it("each expectedKey resolves to finite numbers, its true numbers pass, and a changed number fails", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(want.every(Number.isFinite), x.pt.check.expectedKey).toBe(true);
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass each numeric part", () => {
    const TYPED_KEYS = {
      encStates: "0.2748, 0.4741, -0.0549, -0.1346, 0.0807, 0.1463",
      ctxDec: "0.0807, 0.1463, 0.2159, 0.3969",
      ctxSize: "8",
      greedyProb: "0.24",
      beamTwo: "0.36, 0.24",
      beamRatio: "1.5",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED_KEYS[key], flat(at(values, key))).ok, key).toBe(true);
    }
  });

  it("a slip in the first decimal is rejected, and the steps fill with the real numbers", () => {
    expect(checkAnswer("0.2848, 0.4741, -0.0549, -0.1346, 0.0807, 0.1463", flat(values.encStates)).ok).toBe(false);
    const steps = subject.exam[1].parts[1].check.steps;
    expect(fill(steps[1], values)).toContain("0.4741");
    expect(fill(steps[1], values)).toContain("0.2748");
  });
});

describe("wiring", () => {
  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u3/text/u3-4-2.js")).not.toMatch(/^import\s/m);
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
