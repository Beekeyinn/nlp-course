// 4.4.3 computational advantages: binding values recomputed with plain Math, content rules, exam checks and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-4-3.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { SLIDE_REF, EXAM_REF, RAW_TEX } from "../../../tests/lib/patterns.js";
import { bind } from "./u4-4-3.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain Math, not js/core).
const attnOps = (n, d) => n * n * d;
const recOps = (n, d) => n * d * d;
const scoreBytes = (n, h, b) => n * n * h * b;
const kvBytes = (L, n, dm, b) => 2 * L * n * dm * b;
const GiB = 2 ** 30;
const MiB = 2 ** 20;

const D = 512;
const N_SHORT = 100;
const N_LONG = 4096;
const MEM = { n: 4096, heads: 32, layers: 32, dModel: 4096, bytes: 2 };
const SMALL = { n: 1024, heads: 8, layers: 6, dModel: 512, bytes: 2 };
const ALT = { n: 96, d: 64 };

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const group = (x) => x.toLocaleString("en-US");

// Every string the app fills or renders, with its path. figure is an author note, not shown.

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values recomputed independently", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves in f and c are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(25);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(10);
  });

  it("the worked example: d 512, n 100 and 4096, path 99, 10,000 pair scores", () => {
    expect(values.d).toBe(D);
    expect(values.nShort).toBe(N_SHORT);
    expect(values.nLong).toBe(N_LONG);
    expect(values.pathShort).toBe(N_SHORT - 1);
    expect(values.pairsShort).toBe(N_SHORT * N_SHORT);
  });

  it("operation counts match the independent reference at n 100 and n 4096", () => {
    expect(values.attnShort).toBe(attnOps(N_SHORT, D));
    expect(values.recShort).toBe(recOps(N_SHORT, D));
    expect(values.attnLong).toBe(attnOps(N_LONG, D));
    expect(values.recLong).toBe(recOps(N_LONG, D));
    expect(values.attnShort).toBe(5120000);
    expect(values.recShort).toBe(26214400);
    expect(values.attnLong).toBe(8589934592);
    expect(values.recLong).toBe(1073741824);
  });

  it("ratio at n 4096 is 8 (n over d); recurrence over attention at n 100 is 5.12", () => {
    expect(values.ratioLong).toBeCloseTo(N_LONG / D, 12);
    expect(values.ratioLong).toBe(8);
    expect(values.invShort).toBeCloseTo(recOps(N_SHORT, D) / attnOps(N_SHORT, D), 12);
    expect(values.invShort).toBeCloseTo(5.12, 12);
  });

  it("costShort is the exam key pair: attention first, then recurrence", () => {
    expect(values.costShort).toEqual([attnOps(N_SHORT, D), recOps(N_SHORT, D)]);
  });

  it("memory: score tables and KV cache match the independent reference (1 GiB, 2 GiB)", () => {
    expect(values.memN).toBe(MEM.n);
    expect(values.memHeads).toBe(MEM.heads);
    expect(values.memLayers).toBe(MEM.layers);
    expect(values.memDModel).toBe(MEM.dModel);
    expect(values.memBytes).toBe(MEM.bytes);
    expect(values.scoreBytesBig).toBe(scoreBytes(MEM.n, MEM.heads, MEM.bytes));
    expect(values.scoreGiBBig).toBeCloseTo(scoreBytes(MEM.n, MEM.heads, MEM.bytes) / GiB, 12);
    expect(values.scoreGiBBig).toBe(1);
    expect(values.scoreBytesBigDoubled).toBe(scoreBytes(2 * MEM.n, MEM.heads, MEM.bytes));
    expect(values.scoreGiBBigDoubled).toBe(4);
    expect(values.kvBytesBig).toBe(kvBytes(MEM.layers, MEM.n, MEM.dModel, MEM.bytes));
    expect(values.kvGiBBig).toBe(2);
  });

  it("exam 2 (n 1024, 8 heads, 2 bytes): 16 MiB, doubled to 64 MiB, factor 4", () => {
    expect(values.scoreBytesSmall).toBe(scoreBytes(SMALL.n, SMALL.heads, SMALL.bytes));
    expect(values.scoreBytesSmall).toBe(16777216);
    expect(values.scoreMiBSmall).toBeCloseTo(scoreBytes(SMALL.n, SMALL.heads, SMALL.bytes) / MiB, 12);
    expect(values.scoreMiBSmall).toBe(16);
    expect(values.scoreBytesDoubled).toBe(scoreBytes(2 * SMALL.n, SMALL.heads, SMALL.bytes));
    expect(values.scoreBytesDoubled).toBe(67108864);
    expect(values.scoreMiBDoubled).toBe(64);
    expect(values.doubleFactor).toBe(4);
  });

  it("compute example (n 96, d 64): attention 589,824, recurrence 393,216, ratio 1.5", () => {
    expect(values.alt.attn).toBe(attnOps(ALT.n, ALT.d));
    expect(values.alt.rec).toBe(recOps(ALT.n, ALT.d));
    expect(values.alt.ratio).toBeCloseTo(1.5, 12);
    expect(values.alt.inverse).toBeCloseTo(2 / 3, 12);
    expect(values.alt.squared).toBeCloseTo(2.25, 12);
    expect(values.alt.steps).toBe(ALT.n);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds fixed-decimal strings; integers print plain", () => {
    expect(values.f.invShort).toBe("5.1200");
    expect(values.p.invShort).toBe("5.12");
    expect(values.f.scoreGiBBig).toBe("1");
    expect(values.f.scoreGiBBigDoubled).toBe("4");
    expect(values.f.alt.ratio).toBe("1.5000");
    expect(values.f.alt.inverse).toBe("0.6667");
    expect(values.f.alt.squared).toBe("2.2500");
    expect(values.f.costShort).toEqual(["5120000", "26214400"]);
  });

  it("values.c holds thousands-separated strings for every count of 10000 or more", () => {
    const expect_c = {
      pairsShort: group(N_SHORT * N_SHORT),
      attnShort: group(attnOps(N_SHORT, D)),
      recShort: group(recOps(N_SHORT, D)),
      attnLong: group(attnOps(N_LONG, D)),
      recLong: group(recOps(N_LONG, D)),
      scoreBytesBig: group(scoreBytes(MEM.n, MEM.heads, MEM.bytes)),
      scoreBytesBigDoubled: group(scoreBytes(2 * MEM.n, MEM.heads, MEM.bytes)),
      kvBytesBig: group(kvBytes(MEM.layers, MEM.n, MEM.dModel, MEM.bytes)),
      scoreBytesSmall: group(scoreBytes(SMALL.n, SMALL.heads, SMALL.bytes)),
      scoreBytesDoubled: group(scoreBytes(2 * SMALL.n, SMALL.heads, SMALL.bytes)),
      altAttn: group(ALT.n * ALT.n * ALT.d),
      altRec: group(ALT.n * ALT.d * ALT.d),
      fullShort: group(attnOps(N_SHORT, D) + recOps(N_SHORT, D)),
      fullLong: group(attnOps(N_LONG, D) + recOps(N_LONG, D)),
      kvBytes: ["2,147,483,648", "536,870,912", "67,108,864"],
      kvMiB: ["2,048", "512", "64"],
      layerAttn: "4,194,304",
      layerDense: "1,048,576",
      layerTotal: "5,242,880",
      kvExBytes: ["8,192,000", "2,048,000", "1,024,000"],
    };
    expect(values.c).toEqual(expect_c);
    expect(values.c.attnShort).toBe("5,120,000");
    expect(values.c.recShort).toBe("26,214,400");
    expect(values.c.attnLong).toBe("8,589,934,592");
    expect(values.c.recLong).toBe("1,073,741,824");
    expect(values.c.pairsShort).toBe("10,000");
  });

  it("every f leaf is a string with no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    for (const s of strLeaves(values.f)) expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("compute options are four numbers (the right value and three named mistakes), sorted ascending", () => {
    expect(compute.input).toEqual(ALT);
    expect(compute.options).toHaveLength(4);
    const expected = [2 / 3, 1.5, 2.25, ALT.n].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.6667", "1.5000", "2.2500", "96.0000"]);
  });

  it("the compute options are distinct at 4 decimals and the correct value 1.5 sits at check[4].answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "1.5000")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("1.5000");
    const recomputed = attnOps(ALT.n, ALT.d) / recOps(ALT.n, ALT.d);
    expect(fmt(recomputed)).toBe(at4[subject.check[4].answer]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 3, 0, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.n\}\}/);
  });

  it("the correct option is never the strictly longest by more than the 25% rule (filled text)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const opts = q.options.map((o) => fill(o, vals));
      const others = opts.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, s) => a + s.length, 0) / others.length;
      expect(opts[q.answer].length, `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("the compute question's explanations use the alternative numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[1], vals)).toContain("589,824");
    expect(fill(subject.check[4].why[1], vals)).toContain("393,216");
    expect(fill(subject.check[4].why[1], vals)).toContain("1.5000");
    expect(fill(subject.check[4].why[0], vals)).toContain("0.6667");
  });

  it("seeIt has five captions and workItOut has ten steps of kind calc (seven for the costs, three for efficient attention)", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(10);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check.4."));
    expect(all.length).toBeGreaterThan(40);
    for (const t of all) {
      if (t.key === "formula") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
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
    expect(maths).toBeGreaterThanOrEqual(25);
  });

  it("the forbidden-wording patterns find nothing in any visible string (fills included)", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = t.key === "formula" ? t.s : fill(t.s, vals);
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
      // Visible text = what remains after maths is rendered: no stray $ and no raw TeX pair.
      const visible = splitMath(out)
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(visible, t.path).not.toContain("$");
      expect(visible, t.path).not.toMatch(RAW_TEX);
    }
  });
});

describe("exam checks", () => {
  // Expected keys and default tolerance, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "costShort"],
    ["1.0", "scoreBytesSmall"],
    ["1.1", "scoreBytesDoubled"],
    ["2.0", "winKey"],
    ["2.1", "layerKey"],
    ["2.2", "kvExBytes"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("the six numeric parts carry the expected keys; no other part has a numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n * 1.01 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed exam answers pass: 5120000 and 26214400, 16777216, 67108864", () => {
    expect(checkAnswer("5120000, 26214400", flat(values.costShort)).ok).toBe(true);
    expect(checkAnswer("26214400, 5120000", flat(values.costShort)).ok).toBe(false);
    expect(checkAnswer("16777216", values.scoreBytesSmall).ok).toBe(true);
    expect(checkAnswer("16777215", values.scoreBytesSmall).ok).toBe(false);
    expect(checkAnswer("67108864", values.scoreBytesDoubled).ok).toBe(true);
    expect(checkAnswer("33554432", values.scoreBytesDoubled).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const steps0 = subject.exam[0].parts[1].check.steps;
    expect(fill(steps0[0], values)).toBe("Attention costs n·n·d = 100·100·512. Recurrence costs n·d·d = 100·512·512.");
    const steps1 = subject.exam[1].parts[0].check.steps;
    expect(steps1[0]).not.toMatch(/\{\{/);
  });
});

// Every decimal and multi-digit typed in the prose, with the bound value and digit count it must match.
const TYPED = [
  ["5,120,000", ["attnShort"]],
  ["26,214,400", ["recShort"]],
  ["8,589,934,592", ["attnLong"]],
  ["1,073,741,824", ["recLong"]],
  ["1.0 GiB", ["scoreGiBBig"]],
  ["2.0 GiB", ["kvGiBBig"]],
  ["10,000", ["pairsShort"]],
  ["16,777,216", ["scoreBytesSmall"]],
  ["67,108,864", ["scoreBytesDoubled"]],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed count in the prose equals the bound value it stands for (filled text shows it)", () => {
    const filled = prose.map((t) => fill(t.s, t.path.includes("check.4") ? { ...values, input: compute.input } : values)).join("\n");
    const bindOf = (k) => (k === "scoreGiBBig" || k === "kvGiBBig" ? at(values, k).toFixed(1) + " GiB" : group(at(values, k)));
    for (const [lit, [key]] of TYPED) {
      expect(filled.includes(lit), `${lit} not printed`).toBe(true);
      expect(lit, `${lit} vs ${bindOf(key)}`).toBe(bindOf(key));
    }
  });

  it("every multi-digit or decimal number in the prose is in the table or a known structural number", () => {
    const known = new Set([...TYPED.map(([lit]) => lit.split(" ")[0]), "100", "4096", "512", "1024", "2048", "99", "96", "64", "8", "32", "16", "4", "10", "1.5", "1.0", "2.0", "5.12", "0.6667", "2.25", "1024"]);
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d[\d,]*(?:\.\d+)?/g)) {
        const lit = m[0].replace(/,$/, "");
        if (lit.replace(/[^\d]/g, "").length < 2 && !lit.includes(".")) continue;
        if (!found.has(lit)) found.set(lit, t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit) && !known.has(lit.replace(/,/g, "")) && !/^(5,120,000|26,214,400|8,589,934,592|1,073,741,824|10,000|16,777,216|67,108,864)$/.test(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the old false claim is absent and the corrected wording is present", () => {
    // A writer correction: "8 times" must match the ratio 8, not a different factor.
    expect(joined).toContain("8 times");
    expect(joined).not.toMatch(/\b(16|4) times more/);
  });
});

describe("efficient attention (optimised content)", () => {
  it("a full layer: n 100 gives 31,334,400 with attention 16.3%; n 4096 gives 9,663,676,416 with attention 88.9% (8/9); typed by hand", () => {
    expect(values.fullShort).toBe(5120000 + 26214400);
    expect(values.shareShort).toBeCloseTo(100 / 612, 12);
    expect(values.pctShort).toBe(16.3);
    expect(values.fullLong).toBe(8589934592 + 1073741824);
    expect(values.fullLong).toBe(9663676416);
    expect(values.shareLong).toBeCloseTo(8 / 9, 12);
    expect(values.pctLong).toBe(88.9);
    expect(values.f.shareShort).toBe("0.1634");
  });

  it("the share is n over n plus d at both lengths", () => {
    expect(values.shareShort).toBeCloseTo(N_SHORT / (N_SHORT + D), 12);
    expect(values.shareLong).toBeCloseTo(N_LONG / (N_LONG + D), 12);
  });

  it("the causal window of 3 on 8 tokens reads 1,2,3,3,3,3,3,3 = 21; full causal is 36, full is 64; the key is [21, 36]", () => {
    expect(values.winN).toBe(8);
    expect(values.winW).toBe(3);
    expect(values.winRows).toEqual([1, 2, 3, 3, 3, 3, 3, 3]);
    expect(values.winPairs).toBe(21);
    expect(values.winCausal).toBe((8 * 9) / 2);
    expect(values.winFull).toBe(64);
    expect(values.winKey).toEqual([21, 36]);
    expect(values.winTableW).toBe(128);
  });

  it("the key-value cache with 32, 8 and 1 sets (L 32, n 4096, key width 128, 2 bytes) is 2 GiB, 512 MiB, 64 MiB; the 32-set value equals the old full-attention cache", () => {
    expect(values.kvGroups).toEqual([32, 8, 1]);
    expect(values.kvHeadDim).toBe(128);
    expect(values.kvBytes).toEqual([2 * 32 * 4096 * 32 * 128 * 2, 2 * 32 * 4096 * 8 * 128 * 2, 2 * 32 * 4096 * 1 * 128 * 2]);
    expect(values.kvBytes[0]).toBe(values.kvBytesBig);
    expect(values.kvMiB).toEqual([2048, 512, 64]);
    expect(values.kvBytes[0] / values.kvBytes[1]).toBe(32 / 8);
  });

  it("the exam full layer n 256, d 64: 4,194,304 + 1,048,576 = 5,242,880, attention share 0.8 = 256 / 320", () => {
    expect(values.layerKey).toEqual([256 * 256 * 64, 256 * 64 * 64, 256 * 256 * 64 + 256 * 64 * 64, 0.8]);
    expect(values.layerSum).toBe(320);
    expect(values.layerShare).toBeCloseTo(256 / 320, 12);
  });

  it("the exam cache for L 4, n 1000, key width 64, 2 bytes with 8, 2 and 1 sets is 8,192,000, 2,048,000, 1,024,000", () => {
    expect(values.kvExBytes).toEqual([2 * 4 * 1000 * 8 * 64 * 2, 2 * 4 * 1000 * 2 * 64 * 2, 2 * 4 * 1000 * 1 * 64 * 2]);
    expect(values.kvExBytes).toEqual([8192000, 2048000, 1024000]);
  });

  it("typed exam answers pass the three new parts", () => {
    expect(checkAnswer("21, 36", flat(values.winKey)).ok).toBe(true);
    expect(checkAnswer("4194304, 1048576, 5242880, 0.8", flat(values.layerKey)).ok).toBe(true);
    expect(checkAnswer("4194304, 1048576, 5242880, 0.5", flat(values.layerKey)).ok).toBe(false);
    expect(checkAnswer("8192000, 2048000, 1024000", flat(values.kvExBytes)).ok).toBe(true);
    expect(checkAnswer("8192000, 2048000, 2048000", flat(values.kvExBytes)).ok).toBe(false);
  });

  it("Theory has the four efficient-attention groups and ends with Remember (3 to 5 bullets)", () => {
    const labels = subject.theory.map((t) => t.label);
    for (const want of [
      "The cost of a full layer",
      "Cheaper attention: sliding window and sparse",
      "Cheaper attention: linear attention",
      "Smaller key-value cache: multi-query and grouped-query",
      "FlashAttention: exact and IO-aware",
    ]) {
      expect(labels, want).toContain(want);
    }
    expect(labels.at(-1)).toBe("Remember");
    expect(subject.theory.at(-1).points.length).toBeGreaterThanOrEqual(3);
    expect(subject.theory.at(-1).points.length).toBeLessThanOrEqual(5);
  });

  it("every exam model answer is written mark by mark, and the marks it names add up to the part's marks", () => {
    for (const [i, p] of subject.exam.entries()) {
      let total = 0;
      for (const [j, pt] of p.parts.entries()) {
        const named = [...pt.answer.matchAll(/(\d+) marks?:/g)].reduce((a, m) => a + Number(m[1]), 0);
        expect(named, `exam ${i}.${j}`).toBe(pt.marks);
        total += pt.marks;
      }
      expect(total, `exam ${i}`).toBe(10);
    }
  });

  it("the exactness question puts FlashAttention first and its explanations fill with the window and group numbers", () => {
    const q = subject.check[3];
    expect(q.answer).toBe(0);
    expect(fill(q.why[1], values)).toContain("w = 3");
    expect(fill(q.why[1], values)).toContain("21 of the 36");
    expect(fill(q.why[3], values)).toContain("8 key-value sets where full attention has 32");
  });

  it("FlashAttention is described as exact and not an approximation, and the arithmetic stays quadratic", () => {
    const flash = subject.theory.find((t) => t.label.startsWith("FlashAttention"));
    expect(flash.points.join(" ")).toMatch(/same output as full attention/);
    expect(flash.pitfalls[0].lead).toBe("FlashAttention is not an approximation.");
    expect(flash.pitfalls[0].text).toMatch(/quadratic/);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u4-4-3.js")).not.toMatch(/units\/u4\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u4/text/u4-4-3.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u4-4-3 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-4-3");
  });
});

describe("wording fixes", () => {
  const checkQ1 = () => JSON.stringify(subject);
  it("Check Q1 why[2] prints the ratio to 2 dp (5.12 times), as the Intuition verdict does", () => {
    const why = subject.check.find((c) => c.why?.some((w) => w.includes("{{p.invShort}}"))).why[2];
    expect(fill(why, values)).toContain("Recurrence does 5.12 times as many operations.");
    expect(checkQ1()).not.toContain("{{f.invShort}}");
  });
  it("the FlashAttention answer says same result up to rounding, not identical", () => {
    const text = checkQ1();
    expect(text).toContain("same result, up to floating-point rounding");
    expect(text).not.toMatch(/output is identical/i);
  });
});

describe("compute labels", () => {
  it("labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});

describe("Work it out question and step asks (R117, R119)", () => {
  const steps = subject.workItOut.steps;
  it("the question asks for the ratio attention : recurrence and ends with the parts that follow", () => {
    const q = fill(subject.workItOut.question, values);
    expect(q).toContain("give the ratio attention : recurrence. Further parts follow.");
    expect(q).not.toMatch(/each states its givens/);
  });
  it("steps 7, 9 and 10 carry an ask with their givens; the others none", () => {
    steps.forEach((st, i) => expect(st.ask === undefined, `step ${i + 1}`).toBe(![6, 8, 9].includes(i)));
    expect(fill(steps[6].ask, values)).toContain("$n$ = 4096 tokens, $h$ = 32 heads and $b$ = 2 bytes");
    expect(fill(steps[8].ask, values)).toContain("$n$ = 8 tokens and window $w$ = 3");
    expect(fill(steps[9].ask, values)).toContain("$L$ = 32 layers, $n$ = 4096, $d_k$ = 128 and $b$ = 2, with 32, 8 and 1 key-value sets");
  });
  it("step 7 names n, h and b before it multiplies them", () => {
    expect(fill(steps[6].calc, values)).toMatch(/^\$n\$ = 4096, \$h\$ = 32 heads, \$b\$ = 2 bytes per number\n/);
  });
});
