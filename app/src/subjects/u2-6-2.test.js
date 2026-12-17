// 2.6.2 limits of static embeddings: binding values, content rules, check answers and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-6-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { SLIDE_REF, EXAM_REF, RAW_TEX } from "../../../tests/lib/patterns.js";
import { bind, SHARE } from "./u2-6-2.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain Math, not js/core).
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const len = (a) => Math.sqrt(dot(a, a));
const cos = (a, b) => dot(a, b) / (len(a) * len(b));
const mix = (a, b, p) => a.map((x, i) => p * x + (1 - p) * b[i]);
const mean = (vs) => vs[0].map((_, i) => vs.reduce((t, v) => t + v[i], 0) / vs.length);

const FIN = [0.9, 0, 0.4, 0];
const RIV = [0, 0.9, 0, 0.4];
const NEIGH = {
  money: [1, 0, 0.1, 0],
  loan: [0.9, 0, 0.2, 0],
  river: [0, 1, 0, 0.6],
  shore: [0, 0.8, 0, 0.7],
  tree: [0, 0.1, 0, 1],
};
const BLEND = mix(FIN, RIV, 0.5);

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const COMPUTE_INPUT = { firstSense: 0.8, secondSense: 0.2 };
const withInput = (vals) => ({ ...vals, input: compute.input });

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite and the strings are only the documented display words", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(Object.keys(values.s).sort()).toEqual(["farthest", "features", "meaning", "nearest", "part0", "part1"]);
  });

  it("the share is the typed 50-50 of the theory", () => {
    expect(SHARE).toBe(0.5);
    expect(values.share).toBe(0.5);
    expect(values.rest).toBe(0.5);
  });

  it("the two sense vectors are the theory's finance and river", () => {
    expect(values.finance).toEqual(FIN);
    expect(values.river).toEqual(RIV);
  });

  it("sense cosine is 0 and both sense lengths are sqrt(0.97)", () => {
    expect(values.senseDot).toBeCloseTo(dot(FIN, RIV), 12);
    expect(values.senseCos).toBeCloseTo(cos(FIN, RIV), 12);
    expect(values.senseCos).toBe(0);
    expect(values.financeLen).toBeCloseTo(Math.sqrt(0.97), 12);
    expect(values.riverLen).toBeCloseTo(Math.sqrt(0.97), 12);
  });

  it("the blend is [0.45, 0.45, 0.2, 0.2] with dot and length re-derived", () => {
    values.blend.forEach((x, i) => expect(x).toBeCloseTo(BLEND[i], 12));
    expect(values.blend).toEqual([0.45, 0.45, 0.2, 0.2]);
    expect(values.blendLen).toBeCloseTo(len(BLEND), 12);
    expect(values.blendDotFin).toBeCloseTo(dot(BLEND, FIN), 12);
    expect(values.blendDotRiv).toBeCloseTo(dot(BLEND, RIV), 12);
  });

  it("the blend sits at cosine 0.7071 from both senses (equal weight, equal length)", () => {
    expect(values.blendFin).toBeCloseTo(cos(BLEND, FIN), 12);
    expect(values.blendRiv).toBeCloseTo(cos(BLEND, RIV), 12);
    expect(values.blendFin).toBeCloseTo(Math.SQRT1_2, 12);
    expect(values.blendRiv).toBeCloseTo(Math.SQRT1_2, 12);
  });

  it("the five neighbour cosines match the independent reference, and the top and bottom are river and tree", () => {
    for (const [w, v] of Object.entries(NEIGH)) expect(values.near[w], w).toBeCloseTo(cos(BLEND, v), 12);
    expect(Object.keys(values.near)).toEqual(["money", "loan", "river", "shore", "tree"]);
    expect(values.nearTop).toBeCloseTo(cos(BLEND, NEIGH.river), 12);
    expect(values.nearLow).toBeCloseTo(cos(BLEND, NEIGH.tree), 12);
    expect(values.s.nearest).toBe("river");
    expect(values.s.farthest).toBe("tree");
  });

  it("the idiom mean is [0.5, 0.5, 0, 0, 0, 0] with cosine 0 with die and 0.7071 with kick", () => {
    const kick = [1, 0, 0, 0, 0, 0];
    const bucket = [0, 1, 0, 0, 0, 0];
    const die = [0, 0, 1, 0, 0, 0];
    const m = mean([kick, bucket]);
    values.idiomMean.forEach((x, i) => expect(x).toBeCloseTo(m[i], 12));
    expect(values.idiomMean).toEqual([0.5, 0.5, 0, 0, 0, 0]);
    expect(values.idiomDims).toBe(6);
    expect(values.idiomDie).toBeCloseTo(cos(m, die), 12);
    expect(values.idiomDie).toBe(0);
    expect(values.idiomKick).toBeCloseTo(cos(m, kick), 12);
    expect(values.s.part0).toBe("kick");
    expect(values.s.part1).toBe("bucket");
    expect(values.s.meaning).toBe("die");
  });

  it("compute example: blend 0.8 / 0.2, dot 0.8, length 0.8246, cosines 0.9701 and 0.2425, even blend 0.7071", () => {
    const first = [1, 0];
    const second = [0, 1];
    const b = mix(first, second, 0.8);
    expect(values.alt.blend[0]).toBeCloseTo(b[0], 12);
    expect(values.alt.blend[1]).toBeCloseTo(b[1], 12);
    expect(values.alt.dot).toBeCloseTo(dot(b, first), 12);
    expect(values.alt.len).toBeCloseTo(len(b), 12);
    expect(values.alt.cosFirst).toBeCloseTo(cos(b, first), 12);
    expect(values.alt.cosSecond).toBeCloseTo(cos(b, second), 12);
    expect(values.alt.even).toBeCloseTo(cos(mix(first, second, 0.5), first), 12);
    expect(values.alt.cosFirst).toBeCloseTo(0.9701, 4);
    expect(values.alt.cosSecond).toBeCloseTo(0.2425, 4);
    expect(values.alt.even).toBeCloseTo(0.7071, 4);
  });

  it("the typed compute input (secondSense 0.2) is exactly 0.2, not 1 - 0.8", () => {
    expect(compute.input).toEqual(COMPUTE_INPUT);
    expect(compute.input.secondSense).toBe(0.2);
    expect(String(1 - 0.8)).toBe("0.19999999999999996"); // the trap the typed value avoids
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the blend and the neighbours", () => {
    expect(values.f.finance).toEqual(["0.9000", "0.0000", "0.4000", "0.0000"]);
    expect(values.f.blend).toEqual(["0.4500", "0.4500", "0.2000", "0.2000"]);
    expect(values.f.senseCos).toBe("0.0000");
    expect(values.f.blendFin).toBe("0.7071");
    expect(values.f.blendRiv).toBe("0.7071");
    expect(values.f.blendLen).toBe(fmt(len(BLEND)));
    expect(values.f.near).toEqual({
      money: fmt(cos(BLEND, NEIGH.money)),
      loan: fmt(cos(BLEND, NEIGH.loan)),
      river: fmt(cos(BLEND, NEIGH.river)),
      shore: fmt(cos(BLEND, NEIGH.shore)),
      tree: fmt(cos(BLEND, NEIGH.tree)),
    });
    expect(values.f.nearTop).toBe("0.7018");
    expect(values.f.nearLow).toBe("0.3501");
    expect(values.f.idiomMean).toEqual(["0.5000", "0.5000", "0.0000", "0.0000", "0.0000", "0.0000"]);
    expect(values.f.idiomDie).toBe("0.0000");
    expect(values.f.idiomKick).toBe("0.7071");
    expect(values.f.alt.cosFirst).toBe("0.9701");
    expect(values.f.alt.cosSecond).toBe("0.2425");
    expect(values.f.alt.even).toBe("0.7071");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(30);
    for (const s of strings) {
      if (/^[a-z]+(, [a-z]+)*$|^[a-z]+$/.test(s)) continue; // the display words in values.s
      expect(s).toMatch(/^-?\d+\.\d{4}$/);
    }
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("neighbourVecs is carried for the figure: the raw vectors of the five words, as strings in f", () => {
    expect(Object.keys(values.neighbourVecs)).toEqual(["money", "loan", "river", "shore", "tree"]);
    expect(values.neighbourVecs.river).toEqual(NEIGH.river);
    expect(values.f.neighbourVecs.river).toEqual(["0.0000", "1.0000", "0.0000", "0.6000"]);
  });
});

describe("compute question", () => {
  const computeQ = subject.check.filter((q) => q.compute === true);
  const i = subject.check.findIndex((q) => q.compute === true);

  it("exactly one compute question, at index 4, with the typed input", () => {
    expect(computeQ).toHaveLength(1);
    expect(i).toBe(4);
    expect(compute.input).toEqual(COMPUTE_INPUT);
  });

  it("the four options are finite numbers, distinct at 4 decimals, and sorted ascending", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(compute.options).toEqual([...compute.options].sort((a, b) => a - b));
  });

  it("the correct value, recomputed from compute.input, appears once and its index is check[4].answer", () => {
    const b = mix([1, 0], [0, 1], compute.input.firstSense);
    const right = cos(b, [1, 0]);
    const at4 = compute.options.map((n) => fmt(n));
    expect(at4).toEqual(["0.2425", "0.7071", "0.8000", "0.9701"]);
    expect(at4.filter((s) => s === fmt(right))).toHaveLength(1);
    expect(compute.options[subject.check[i].answer]).toBeCloseTo(right, 12);
    expect(subject.check[i].answer).toBe(3);
  });

  it("the three distractors are the second-sense cosine, the even blend and the weight itself", () => {
    const b = mix([1, 0], [0, 1], compute.input.firstSense);
    const want = [cos(b, [0, 1]), cos(mix([1, 0], [0, 1], 0.5), [1, 0]), compute.input.firstSense, cos(b, [1, 0])].sort((x, y) => x - y);
    compute.options.forEach((n, k) => expect(n).toBeCloseTo(want[k], 12));
  });

  it("the compute question text fills with the typed input and the options never carry digits outside {{}}", () => {
    const q = subject.check[i];
    expect(fill(q.q, withInput(values))).toContain("weights them 0.8 and 0.2");
    for (const o of q.options) expect(o).not.toMatch(/\d/);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the subject has no exam or trainer: no expectedKey checks to pin", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("the check has exactly five questions, one compute question, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 2, 0, 3]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the correct option is never more than 1.25 times the mean length of the other three (the option-length rule)", () => {
    subject.check.forEach((q, n) => {
      const others = q.options.filter((_, j) => j !== q.answer).map((o) => o.length);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(q.options[q.answer].length / mean, `check ${n}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, n) => {
      const vals = q.compute ? withInput(values) : values;
      expect(() => fill(q.q, vals), `check ${n}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${n} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${n} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.firstSense\}\}/);
  });

  it("the calc steps have no stray digit outside {{}} or TeX sub/superscripts", () => {
    // Single digits (the "/ 2" of the idiom step) are allowed; multi-digit or decimal literals must sit inside {{}}.
    subject.workItOut.steps.forEach((st, n) => {
      const bare = st.calc.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      const digits = bare.match(/\d+(?:\.\d+)?/g) ?? [];
      expect(digits.filter((d) => d.length > 1), `step ${n}`).toEqual([]);
    });
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
  });

  it("seeIt has five captions", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(50);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? withInput(values) : values;
      const out = fill(t.s, vals);
      // "}}" is legal inside $...$; braces are checked outside maths.
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN|Infinity/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? withInput(values) : values;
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
    expect(maths).toBeGreaterThanOrEqual(9); // writer self-check counted 9 maths pieces
  });

  it("the calc steps fill exactly as written: the two senses, the blend and the idiom mean", () => {
    const calc0 = fill(subject.workItOut.steps[0].calc, values);
    expect(calc0).toContain("finance sense = [0.9, 0, 0.4, 0]");
    expect(calc0).toContain("river sense = [0, 0.9, 0, 0.4]");
    const calc2 = fill(subject.workItOut.steps[2].calc, values);
    expect(calc2).toContain("[0.45, 0.45, 0.2, 0.2]");
    const calc5 = fill(subject.workItOut.steps[5].calc, values);
    expect(calc5).toContain("[0.5, 0.5, 0, 0, 0, 0]");
    expect(calc5).toContain("$\\cos$(mean, die) = 0");
  });

  it("no wording claims a tolerance or a rounding gap (R40)", () => {
    for (const t of texts(subject)) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("corrected claims", () => {
  it("Q4 wrong option says the cosine divides by the lengths of both vectors, not 'its length'", () => {
    const why = fill(subject.check[4].why[2], { ...values, input: compute.input });
    expect(why).toContain("The cosine divides the dot product by the lengths of both vectors");
    expect(why).not.toMatch(/divided by its length/);
  });

  it("the later-units sentence on bias and fairness is true: the curriculum has fairness topics in Units 8 and 9", () => {
    expect(subject.theory.flatMap((t) => t.pitfalls ?? []).some((p) => p.text.includes("Bias and fairness are covered in the later units on responsible AI"))).toBe(true);
    const curriculum = readFileSync(join(process.cwd(), "js/curriculum.js"), "utf8");
    expect(curriculum).toContain("Fairness and transparency");
    expect(curriculum).toContain("Bias and fairness in language models");
  });
});

describe("forbidden wording (patterns.js)", () => {
  // Every visible string: theory, intuition, workItOut, seeIt, check, after fill with the bound values.
  const visible = () => {
    const out = [];
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      out.push(fill(t.s, /^s\.check\.4\./.test(t.path) ? withInput(values) : values));
    }
    return out.join("\n");
  };
  const shown = () => {
    // Display strings from bind() that the figures print directly (the Flow labels, the caption and the figure text in src).
    return [...texts(subject)].map((t) => t.s).join("\n");
  };

  it("no visible string matches SLIDE_REF (slide, lecture, class material wording)", () => {
    expect(visible()).not.toMatch(SLIDE_REF);
  });

  it("no visible string matches EXAM_REF", () => {
    expect(visible()).not.toMatch(EXAM_REF);
  });

  it("no visible string carries raw TeX outside $...$ (RAW_TEX)", () => {
    expect(visible().replace(/\$[^$]*\$/g, " ")).not.toMatch(RAW_TEX);
  });

  it("the figure sources carry no SLIDE_REF wording in what they print (the 'Slide the weight' draft is gone)", () => {
    // Code comments are not visible: strip // and block comments, then match the rest of the source.
    const code = (f) => src(f).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
    for (const f of ["app/src/figures/u2/u2-6-2-intuition.jsx", "app/src/figures/u2/u2-6-2-see.jsx"]) {
      expect(code(f), f).not.toMatch(SLIDE_REF);
    }
    expect(shown()).not.toMatch(SLIDE_REF);
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match. Sign is part of the literal.
const TYPED = [
  ["0.9", ["finance.0", "river.1"], 1],
  ["0.4", ["finance.2", "river.3"], 1],
  ["0.45", ["blend.0", "blend.1"], 2],
  ["0.2", ["blend.2", "blend.3"], 1],
  ["0.7071", ["blendFin", "blendRiv"], 4],
  ["0.5", ["idiomMean.0", "idiomMean.1"], 1],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => !t.path.startsWith("s.check.4."));
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.includes(".") ? lit.split(".")[1].length : 0;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("the 50-50 share in the theory is the bound share (50 percent) and the intuition default", () => {
    expect(joined).toContain("50-50");
    expect(values.share * 100).toBe(50);
    expect(joined).toContain("half the time");
  });

  it("the 'close to neither' claim is true: the blend is at 0.7071 from both senses, and four sense neighbours land in 0.6715 to 0.7018", () => {
    const four = ["money", "loan", "river", "shore"].map((w) => values.near[w]);
    expect(Math.min(...four)).toBeGreaterThanOrEqual(0.6715 - 5e-5);
    expect(Math.max(...four)).toBeLessThanOrEqual(0.7018 + 5e-5);
    expect(values.blendFin).toBeCloseTo(0.7071, 4);
  });

  it("the theory's figure-free worked numbers are present in the new calc text too", () => {
    expect(joined).toContain("[0.45, 0.45, 0.2, 0.2]");
    expect(joined).toContain("[0.5, 0.5, 0, 0, 0, 0]");
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-6-2.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-6-2.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u2-6-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u2-6-2");
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-6-2.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-6-2.js");
    const { computeLabelErrors, labelOf } = await import("../../../js/shared/compute-labels.js");
    const { compute: c } = bindLabels(subj);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    expect(computeLabelErrors(c)).toEqual([]);
    for (const k of Object.keys(c.input)) {
      expect(labelOf(c, k)).toBe(c.labels[k]);
      expect(c.labels[k]).toMatch(/^[A-Za-z0-9, -]+$/);
    }
  });
});
