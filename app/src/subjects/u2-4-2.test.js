// 2.4.2 Word2Vec CBOW and skip-gram: binding values (independent recompute), compute question, fill, KaTeX, exam checks, typed-literal guard, wording (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u2/text/u2-4-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u2-4-2.js";
import { rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain JS, not js/core): skip-gram pairs by word position, window C each side, stop at edges.
const pairsOf = (tokens, C) => {
  const out = [];
  tokens.forEach((_, i) => {
    for (let j = Math.max(0, i - C); j <= Math.min(tokens.length - 1, i + C); j += 1) if (j !== i) out.push([i, j]);
  });
  return out;
};
const SENT = "the cat sat on the mat".split(" ");
const FOX = "the quick brown fox jumps over the lazy dog".split(" ");
const ALT = "i read a good book".split(" ");
const sig = (x) => 1 / (1 + Math.exp(-x));
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.
function texts(v, key = "", path = "s", out = []) {
  if (typeof v === "string") {
    if (key !== "figure" && key !== "computed" && key !== "source") out.push({ path, key, s: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data") texts(x, k, `${path}.${k}`, out);
  }
  return out;
}

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values re-derived from plain JS", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.s).length).toBeGreaterThan(5);
  });

  it("window and sentence counts: C 2, window length 5, sat at word 3, six CBOW examples", () => {
    expect(values.C).toBe(2);
    expect(values.windowLen).toBe(2 * 2 + 1);
    expect(values.windowLen).toBe(5);
    expect(values.satPos).toBe(3);
    expect(values.cbow).toBe(SENT.length);
    expect(values.cbow).toBe(6);
  });

  it("pair counts for the sentence: window 1 gives 10, window 2 gives 18, per-target arrays match", () => {
    expect(values.pairs1).toBe(pairsOf(SENT, 1).length);
    expect(values.pairs2).toBe(pairsOf(SENT, 2).length);
    expect(values.pairs1).toBe(10);
    expect(values.pairs2).toBe(18);
    expect(values.perTarget2).toEqual(SENT.map((_, i) => pairsOf(SENT, 2).filter(([c]) => c === i).length));
    expect(values.perTarget2).toEqual([2, 3, 4, 4, 3, 2]);
    expect(values.perTarget1).toEqual([1, 2, 2, 2, 2, 1]);
  });

  it("sat context and distractors: 4 context words, 3 unique, window of one gives 2", () => {
    const ctx = pairsOf(SENT, 2).filter(([c]) => c === 2).map(([, x]) => SENT[x]);
    expect(ctx).toEqual(["the", "cat", "on", "the"]);
    expect(values.satCount).toBe(ctx.length);
    expect(values.satCount).toBe(4);
    expect(values.satUnique).toBe(new Set(ctx).size);
    expect(values.satUnique).toBe(3);
    expect(values.sat1).toBe(pairsOf(SENT, 1).filter(([c]) => c === 2).length);
    expect(values.sat1).toBe(2);
  });

  it("fox sentence: fox has four context words (quick, brown, jumps, over) at window 2", () => {
    expect(values.foxCount).toBe(pairsOf(FOX, 2).filter(([c]) => c === 3).length);
    expect(values.foxCount).toBe(4);
  });

  it("table sizes: M 50,000 by N 300 gives 15,000,000 per table and 30,000,000 for both; sum 50,300 is a distractor", () => {
    expect(values.M).toBe(50000);
    expect(values.N).toBe(300);
    expect(values.one).toBe(50000 * 300);
    expect(values.both).toBe(2 * 50000 * 300);
    expect(values.sumMN).toBe(50000 + 300);
  });

  it("SGNS update from the reference formulas: scores 1 and -0.75, probs, loss, gradient and new e", () => {
    const e = [1, 0.5];
    const up = [0.5, 1];
    const un = [-1, 0.5];
    const lr = 0.5;
    const s = [dot(e, up), dot(e, un)];
    const p = s.map(sig);
    const loss = -Math.log(p[0]) - Math.log(1 - p[1]);
    const g = [p[0] - 1, p[1]];
    const gE = [0, 1].map((k) => g[0] * up[k] + g[1] * un[k]);
    const newE = e.map((x, k) => x - lr * gE[k]);
    expect(values.scores[0]).toBeCloseTo(s[0], 12);
    expect(values.scores[1]).toBeCloseTo(s[1], 12);
    expect(values.scores[1]).toBeCloseTo(-0.75, 12);
    values.probs.forEach((x, k) => expect(x).toBeCloseTo(p[k], 9));
    expect(values.loss).toBeCloseTo(loss, 9);
    values.g.forEach((x, k) => expect(x).toBeCloseTo(g[k], 9));
    values.gE.forEach((x, k) => expect(x).toBeCloseTo(gE[k], 9));
    values.newE.forEach((x, k) => expect(x).toBeCloseTo(newE[k], 9));
    expect(values.e).toEqual(e);
    expect(values.uPos).toEqual(up);
    expect(values.uNeg).toEqual(un);
    expect(values.lr).toBe(lr);
  });

  it("alternative compute example: right 3, window of one 2, no edge 4, full window 5", () => {
    const ai = ALT.indexOf("read");
    const right = pairsOf(ALT, 2).filter(([c]) => c === ai).length;
    const one = pairsOf(ALT, 1).filter(([c]) => c === ai).length;
    expect(values.alt.right).toBe(right);
    expect(values.alt.one).toBe(one);
    expect(values.alt.noEdge).toBe(2 * 2);
    expect(values.alt.full).toBe(2 * 2 + 1);
    expect(values.alt).toEqual({ right: 3, one: 2, noEdge: 4, full: 5 });
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the probabilities, loss and gradient", () => {
    expect(values.f.probs).toEqual(["0.7311", "0.3208"]);
    expect(values.f.loss).toBe("0.7001");
    expect(values.f.g).toEqual(["-0.2689", "0.3208"]);
    expect(values.f.gE).toEqual(["-0.4553", "-0.1085"]);
    expect(values.f.newE).toEqual(["1.2276", "0.5543"]);
  });

  it("values.f leaves are all 4-decimal strings with no NaN, undefined or dash placeholder", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(10);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("values.c holds thousands strings: 50,000, 15,000,000, 30,000,000 and 50,300", () => {
    expect(values.c).toEqual({ M: "50,000", one: "15,000,000", both: "30,000,000", sumMN: "50,300" });
  });

  it("values.s holds the sentence, target, window, context and pair strings", () => {
    expect(values.s.sentence).toBe("the cat sat on the mat");
    expect(values.s.target).toBe("sat");
    expect(values.s.window).toBe("the cat sat on the");
    expect(values.s.satContext).toBe("the, cat, on, the");
    expect(values.s.satPairs).toBe("(sat, the), (sat, cat), (sat, on), (sat, the)");
    expect(values.s.foxContext).toBe("quick, brown, jumps, over");
    expect(values.s.altPairs).toBe("(read, i), (read, a), (read, good)");
  });
});

describe("compute question", () => {
  it("compute input is the alternative sentence, and exactly one check question is compute", () => {
    expect(compute.input).toEqual({ sentence: "i read a good book", target: "read", window: 2 });
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check[3].compute).toBe(true);
  });

  it("four options, all finite, distinct at 4 dp, sorted ascending as [2, 3, 4, 5]", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(compute.options.map((n) => fmt(n))).toEqual(["2.0000", "3.0000", "4.0000", "5.0000"]);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
  });

  it("the correct value, recomputed from the input, appears once and its index is the text answer", () => {
    const { sentence, target, window } = compute.input;
    const words = sentence.split(" ");
    const correct = pairsOf(words, window).filter(([c]) => c === words.indexOf(target)).length;
    expect(compute.options.filter((n) => n === correct)).toHaveLength(1);
    expect(compute.options.indexOf(correct)).toBe(subject.check[3].answer);
    expect(correct).toBe(3);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, one compute question at index 3, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 3, 0, 1, 2]);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, true, false]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each check question has four options and four why lines, and the correct option is not much longer than the rest", () => {
    subject.check.forEach((q, i) => {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i} why`).toHaveLength(4);
      const others = q.options.filter((_, k) => k !== q.answer).map((o) => o.length);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      const near = q.options[q.answer].length / mean;
      expect(near, `check ${i} length ratio`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
  });

  it("the compute question's explanations name the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    const why = subject.check[3].why.map((w) => fill(w, vals));
    expect(why[0]).toContain("2 pairs");
    expect(why[1]).toContain("3 pairs");
    expect(why[2]).toContain("4 assumes");
    expect(why[3]).toContain("5 is the window length");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(60);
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
      const vals = /^s\.check\.3\./.test(t.path) ? { ...values, input: compute.input } : values;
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
    expect(maths).toBeGreaterThanOrEqual(9); // 9 maths pieces in this subject
  });

  it("seeIt has six captions (one per stage of the two lanes) and workItOut has six calc steps", () => {
    expect(subject.seeIt.steps).toHaveLength(6);
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("the calc placeholders fill: the perTarget sum and the table entries", () => {
    expect(fill(subject.workItOut.steps[3].calc, values)).toContain("2 + 3 + 4 + 4 + 3 + 2 = 18");
    expect(fill(subject.workItOut.steps[4].calc, values)).toContain("50,000 × 300 = 15,000,000 entries");
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("the three numeric parts carry the expected keys: pairsCbow, windowLen, entries", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.0", "0.1", "1.2"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["pairsCbow", "windowLen", "entries"]);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("the expected keys hold the numbers the parts ask for", () => {
    expect(values.pairsCbow).toEqual([18, 6]);
    expect(values.windowLen).toBe(5);
    expect(values.entries).toEqual([15000000, 30000000]);
  });

  it("each expected value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 1 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("typed answers: 18, 6 and 5 and 15000000, 30000000 pass; a single 18 and a wrong 15000000 fail", () => {
    expect(checkAnswer("18, 6", flat(values.pairsCbow)).ok).toBe(true);
    expect(checkAnswer("5", flat(values.windowLen)).ok).toBe(true);
    expect(checkAnswer("15000000, 30000000", flat(values.entries)).ok).toBe(true);
    expect(checkAnswer("18", flat(values.pairsCbow))).toMatchObject({ ok: false, error: "Expected 2 numbers, got 1." });
    expect(checkAnswer("15000000, 30000001", flat(values.entries)).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const steps0 = subject.exam[0].parts[0].check.steps;
    expect(fill(steps0[0], values)).toContain("2, 3, 4, 4, 3 and 2");
    expect(fill(steps0[1], values)).toContain("6");
    expect(fill(subject.exam[0].parts[1].check.steps[0], values)).toContain("2 words on each side");
  });
});

// Every decimal and multi-digit literal typed in prose, with the bound value and digit count it must match.
const TYPED = [
  ["18", ["pairs2"]],
  ["10", ["pairs1"]],
  ["0.7311", ["f.probs.0"]],
  ["0.3208", ["f.probs.1"]],
  ["0.7001", ["f.loss"]],
  ["-0.2689", ["f.g.0"]],
  ["-0.4553", ["f.gE.0"]],
  ["-0.1085", ["f.gE.1"]],
  ["1.2276", ["f.newE.0"]],
  ["0.5543", ["f.newE.1"]],
  ["-0.75", ["scores.1"]],
  ["50,000", ["c.M"]],
  ["15,000,000", ["c.one"]],
  ["30,000,000", ["c.both"]],
  ["0.5", ["lr", "e.1", "uPos.0", "uNeg.1"]],
  ["300", ["N"]],
];
// Historical date: not a bound value.
const EXEMPT = new Set(["2013"]);

const resolve = (path) => {
  const v = at(values, path);
  return v;
};

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const stripped = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " "));
  const joined = stripped.join("\n");

  it("each typed literal in the table equals the bound value at the digits it prints", () => {
    for (const [lit, paths] of TYPED) {
      const dp = lit.includes(".") ? lit.split(".")[1].length : 0;
      const ok = paths.some((p) => {
        const v = resolve(p);
        if (typeof v === "string") return v === lit;
        if (lit.includes(",")) return v.toLocaleString("en-US") === lit;
        return v.toFixed(dp) === lit || String(v) === lit;
      });
      expect(ok, `${lit} vs ${paths.join("/")}`).toBe(true);
    }
  });

  it("every multi-digit or decimal literal in the prose is in the table or exempt", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    stripped.forEach((s, i) => {
      const bare = s.replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![\w])|(?<![\w.])-?\d+\.\d+(?![\w])|(?<![\w.\d])\d{2,}(?![\w.])/g)) {
        if (!found.has(m[0])) found.set(m[0], prose[i].path);
      }
    });
    const unknown = [...found].filter(([lit]) => !known.has(lit) && !EXEMPT.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("the historical year 2013 is the only non-bound literal and is not a count", () => {
    expect(joined).toContain("2013");
  });

});

describe("intuition text", () => {
  const text = fill(subject.intuition.text, values);

  it("says a pair, not a word, is one training pair, and pins the pair count to the window of 2", () => {
    expect(text).toContain("Skip-gram turns each target-context pair into one training pair");
    expect(text).not.toContain("each target and context word");
    expect(values.window2).toBe(2);
    expect(text).toContain(`with a window of 2, the 6-word example sentence gives ${pairsOf(SENT, 2).length} pairs`);
    expect(text).not.toMatch(/a window of \{\{C\}\}/);
  });
});

describe("wording rules", () => {
  it("no visible string matches SLIDE_REF, EXAM_REF or RAW_TEX", () => {
    const visible = texts(subject)
      .map((t) => t.s)
      .join("\n");
    expect(visible.match(SLIDE_REF), "slide/lecture wording").toBeNull();
    expect(visible.match(EXAM_REF), "exam reference").toBeNull();
    for (const t of texts(subject)) {
      expect(RAW_TEX.test(t.s.replace(/\$[^$]*\$/g, "")), t.path).toBe(false);
    }
  });

  it("the figure sources carry no slide or lecture wording in their text", () => {
    for (const rel of ["app/src/figures/u2/u2-4-2-intuition.jsx", "app/src/figures/u2/u2-4-2-see.jsx"]) {
      const body = src(rel).replace(/\/\/.*$/gm, "");
      expect(body.match(SLIDE_REF), rel).toBeNull();
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u2-4-2.js")).not.toMatch(/units\/u2\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u2/text/u2-4-2.js")).not.toMatch(/^import\s/m);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-4-2.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-4-2.js");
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

describe("See-it toy tables (two lanes on the one sentence)", () => {
  const E = { the: [0.2, 0.6], cat: [0.8, 0.4], sat: [1, 0.5], on: [0.4, -0.2], mat: [0.1, 0.3] };

  it("the vocabulary is the sentence's distinct words, table E has one row each and the sat row is the sgns centre vector", () => {
    expect(values.s.vocab).toEqual(["the", "cat", "sat", "on", "mat"]);
    expect(values.toy).toMatchObject({ V: 5, d: 2, satIdx: 2, satSlot: 3, ctxN: 4 });
    expect(values.toy.E).toEqual(values.s.vocab.map((w) => E[w]));
    expect(values.toy.E[values.toy.satIdx]).toEqual(values.e);
  });

  it("the CBOW context rows are the words around sat, in window order, repeats kept; the average is their mean", () => {
    expect(values.s.ctx).toEqual(["the", "cat", "on", "the"]);
    expect(values.toy.ctxSlots).toEqual([0, 1, 3, 0]);
    const rows = values.s.ctx.map((w) => E[w]);
    const mean = [0, 1].map((j) => rows.reduce((t, r) => t + r[j], 0) / rows.length);
    values.toy.avg.forEach((x, j) => expect(x).toBeCloseTo(mean[j], 12));
    expect(values.toy.avg.map((x) => x.toFixed(4))).toEqual(["0.4000", "0.3500"]);
  });

  it("CBOW scores the average against the target row and the random word's row, with the same sigmoid and loss", () => {
    const [sPos, sNeg] = [dot(values.toy.avg, values.toy.uSat), dot(values.toy.avg, values.uNeg)];
    expect(values.toy.cbScores[0]).toBeCloseTo(sPos, 12);
    expect(values.toy.cbScores[1]).toBeCloseTo(sNeg, 12);
    expect(values.toy.cbProbs[0]).toBeCloseTo(sig(sPos), 12);
    expect(values.toy.cbProbs[1]).toBeCloseTo(sig(sNeg), 12);
    expect(values.toy.cbLoss).toBeCloseTo(-Math.log(sig(sPos)) - Math.log(1 - sig(sNeg)), 12);
  });

  it("the skip-gram true word is a context word of sat and the random word is outside the window", () => {
    expect(values.s.ctx).toContain(values.s.truePos);
    expect(values.s.ctx).not.toContain(values.s.neg);
    expect(values.s.vocab).toContain(values.s.neg);
  });

  it("every See-it caption fills with no leftover braces", () => {
    for (const st of subject.seeIt.steps) expect(fill(st.caption, values)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});
