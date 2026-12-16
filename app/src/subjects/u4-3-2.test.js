// 4.3.2 causal attention: binding values (plain-Math reference), content rules, exam checks, typed-literal guard and forbidden wording (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-3-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { RAW_TEX, refHits, refLines } from "../../../tests/lib/patterns.js";
import { bind } from "./u4-3-2.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain Math, not js/core): causal attention on the three-token example.
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const softmax = (xs) => {
  const finite = xs.filter((x) => x !== -Infinity);
  const m = Math.max(...finite);
  const e = xs.map((x) => (x === -Infinity ? 0 : Math.exp(x - m)));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const attn = (Q, K, V, { causal = false, roundW = 0 } = {}) => {
  const dk = Q[0].length;
  const scaled = Q.map((q, i) => K.map((k, j) => (causal && j > i ? -Infinity : dot(q, k) / Math.sqrt(dk))));
  const W = scaled.map((r) => softmax(r)).map((r) => (roundW ? r.map((w) => Number(w.toFixed(roundW))) : r));
  const Z = W.map((r) => V[0].map((_, c) => r.reduce((t, w, j) => t + w * V[j][c], 0)));
  return { scaled, W, Z };
};
const round4 = (x) => Number(x.toFixed(4));
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs (data.steps is checked separately).

const bound = bind(subject);
const { values, compute } = bound;
const EX = subject.data.examples;
const TRI = attn(EX.tri.Q, EX.tri.K, EX.tri.V, { causal: true });
const TRI_FREE = attn(EX.tri.Q, EX.tri.K, EX.tri.V);
const EDIT_CAUSAL = attn(EX.edit.Q, EX.edit.K, EX.edit.V, { causal: true });
const EDIT_FREE = attn(EX.edit.Q, EX.edit.K, EX.edit.V);
const ALICE = attn(EX.alice.Q, EX.alice.K, EX.alice.V, { causal: true });
const ALICE_FREE = attn(EX.alice.Q, EX.alice.K, EX.alice.V);
const TRI_HAND = attn(EX.tri.Q, EX.tri.K, EX.tri.V, { causal: true, roundW: 4 });

describe("bind(subject): raw values against the plain-Math reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite (no -Infinity is bound); the only string raw value is the tokens list", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(80);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(values.tokens).toEqual(["I", "like", "NLP"]);
    expect(values.n).toBe(3);
    expect(values.dk).toBe(2);
    expect(values.sqrtDk).toBeCloseTo(Math.SQRT2, 12);
  });

  it("the causal weights and outputs match the reference exactly (worked example, three tokens)", () => {
    values.triWeights.forEach((row, i) => row.forEach((w, j) => expect(w, `W ${i}${j}`).toBeCloseTo(TRI.W[i][j], 12)));
    values.triOutput.forEach((row, i) => row.forEach((x, j) => expect(x, `Z ${i}${j}`).toBeCloseTo(TRI.Z[i][j], 12)));
    expect(values.triWeights[0]).toEqual([1, 0, 0]);
    expect(values.triWeights[1][2]).toBe(0);
  });

  it("the unmasked weights and the free outputs (row 1 at 1.2033, 1.1978) match the reference", () => {
    values.triWeightsFree.forEach((row, i) => row.forEach((w, j) => expect(w).toBeCloseTo(TRI_FREE.W[i][j], 12)));
    values.triFreeOutput.forEach((row, i) => row.forEach((x, j) => expect(x).toBeCloseTo(TRI_FREE.Z[i][j], 12)));
    expect(round4(values.triFreeOutput[0][0])).toBe(1.2033);
    expect(round4(values.triFreeOutput[0][1])).toBe(1.1978);
    expect(values.triScaledFree[1][2]).toBeCloseTo(1 / Math.SQRT2, 12);
  });

  it("the hand output (weights rounded to 4 dp before V) matches the reference, row 2 = [0.3302, 1.3396]", () => {
    values.triOutputHand.forEach((row, i) => row.forEach((x, j) => expect(x).toBeCloseTo(TRI_HAND.Z[i][j], 9)));
    expect(round4(values.triOutputHand[1][0])).toBe(0.3302);
    expect(round4(values.triOutputHand[1][1])).toBe(1.3396);
  });

  it("the score grid is QKᵀ: [[1,0,1],[0,1,1],[1,1,2]], and row sums are 1", () => {
    expect(values.triScores).toEqual([
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, 2],
    ]);
    values.rowSums.forEach((s) => expect(s).toBeCloseTo(1, 12));
  });

  it("row 2 softmax parts: exps [1, 2.0281], sum 3.0281 (keys one and two only)", () => {
    expect(values.row2Exps[0]).toBeCloseTo(1, 12);
    expect(values.row2Exps[1]).toBeCloseTo(Math.exp(1 / Math.SQRT2), 12);
    expect(values.row2ExpSum).toBeCloseTo(1 + Math.exp(1 / Math.SQRT2), 12);
  });

  it("the edit: with the mask rows 1 and 2 are unchanged, row 3 is about [4.9350, 4.9242]; without it row 1 is [3.8468, 3.8443]", () => {
    values.editedCausalOutput.forEach((row, i) => row.forEach((x, j) => expect(x).toBeCloseTo(EDIT_CAUSAL.Z[i][j], 12)));
    values.editedFreeOutput.forEach((row, i) => row.forEach((x, j) => expect(x).toBeCloseTo(EDIT_FREE.Z[i][j], 12)));
    expect(values.editedCausalOutput[0]).toEqual(values.triOutput[0]);
    expect(values.editedCausalOutput[1]).toEqual(values.triOutput[1]);
    expect(round4(values.editedCausalOutput[2][0])).toBe(4.935);
    expect(round4(values.editedCausalOutput[2][1])).toBe(4.9242);
    expect(round4(values.editedFreeOutput[0][0])).toBe(3.8468);
    expect(round4(values.editedFreeOutput[0][1])).toBe(3.8443);
    expect(values.editQ3).toEqual([3, 0]);
    expect(values.editV3).toEqual([5, 5]);
  });

  it("pair counts: 3 tokens 6 visible, 9 full, 3 blocked; 4 tokens 10 of 16; 5 tokens 15 visible, 10 blocked, 25 full, 20 off the diagonal", () => {
    const visible = (n) => (n * (n + 1)) / 2;
    expect(values.visible3).toBe(visible(3));
    expect(values.full3).toBe(9);
    expect(values.blocked3).toBe(9 - visible(3));
    expect(values.pairs4).toBe(visible(4));
    expect(values.pairs4Full).toBe(16);
    expect(values.countN).toBe(5);
    expect(values.pairsVisible).toBe(visible(5));
    expect(values.pairsBlocked).toBe(25 - visible(5));
    expect(values.pairsFull).toBe(25);
    expect(values.pairsOffDiagonal).toBe(5 * 4);
  });

  it("KV cache at step 4 with d_k = 64: 4 products with the cache, 10 without, 2 * 4 * 64 = 512 floats", () => {
    expect(values.cacheStep).toBe(4);
    expect(values.cacheWith).toBe(4);
    expect(values.cacheWithout).toBe(1 + 2 + 3 + 4);
    expect(values.cachedFloats).toBe(2 * 4 * EX.count.dk);
    expect(EX.count.dk).toBe(64);
  });

  it("Alice (two tokens, causal): weights [[1,0],[0.3302,0.6698]], Z = [[2,0],[0.6605,2.6790]] exact, unmasked row 1 [1.3395, 1.3210]", () => {
    values.aliceWeights.forEach((row, i) => row.forEach((w, j) => expect(w).toBeCloseTo(ALICE.W[i][j], 12)));
    values.aliceOut.forEach((row, i) => row.forEach((x, j) => expect(x).toBeCloseTo(ALICE.Z[i][j], 12)));
    values.aliceFreeOut.forEach((row, i) => row.forEach((x, j) => expect(x).toBeCloseTo(ALICE_FREE.Z[i][j], 12)));
    expect(round4(values.aliceOut[1][0])).toBe(0.6605);
    expect(round4(values.aliceOut[1][1])).toBe(2.679);
    expect(round4(values.aliceFreeOut[0][1])).toBe(1.321);
  });

  it("the check keys point at the right numbers: row 2 weights, row 2 output, the visible pairs and the scores", () => {
    expect(values.rows23Weights[0]).toEqual(values.triWeights[1].slice(0, 2));
    expect(values.rows23Weights[1]).toEqual(values.triWeights[2]);
    expect(values.triOutputRow2).toEqual(values.triOutput[1]);
    expect(values.pairsPair).toEqual([values.pairsVisible, values.pairsBlocked]);
    expect(values.askIndex).toBe(1);
  });

  it("compute example: the second token's scaled scores [2, 1] with d_k = 4 (divide by sqrt 4 = 2)", () => {
    expect(values.alt.sqrtDk).toBe(2);
    expect(values.alt.scaled).toEqual([2, 1]);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for the printed numbers, including integers (1.0000, 0.0000)", () => {
    expect(values.f.triWeights[1]).toEqual(["0.3302", "0.6698", "0.0000"]);
    expect(values.f.triWeightsFree[0]).toEqual(["0.4011", "0.1978", "0.4011"]);
    expect(values.f.rowSums).toEqual(["1.0000", "1.0000", "1.0000"]);
    expect(values.f.triOutput[1]).toEqual(["0.3302", "1.3395"]);
    expect(values.f.triOutputHand[1]).toEqual(["0.3302", "1.3396"]);
    expect(values.f.sqrtDk).toBe("1.4142");
    expect(values.f.row2ExpSum).toBe("3.0281");
    expect(values.f.alt.noMask).toBe("0.2447");
    expect(values.f.alt.right).toBe("0.7311");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash placeholder or infinity (tokens are the only exception)", () => {
    const { tokens, ...rest } = values.f;
    expect(tokens).toEqual(["I", "like", "NLP"]);
    expect(rawLeaves(rest)).toHaveLength(0); // numbers would be counted here by mistake
    const strings = strLeaves(rest);
    expect(strings.length).toBeGreaterThan(60);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the raw integer placeholders used in prose are whole numbers, so fill() prints them without decimals", () => {
    const placeholders = texts(subject).flatMap((t) => [...t.s.matchAll(/\{\{\s*([^{}]*?)\s*\}\}/g)].map((m) => m[1]));
    const raw = placeholders.filter((p) => !p.startsWith("f.") && !p.startsWith("alt.") && !p.startsWith("input.") && p !== "tokens" && !/^tokens\./.test(p));
    expect(raw.length).toBeGreaterThan(20);
    for (const p of raw) {
      const v = at(values, p);
      if (typeof v === "number") expect(Number.isInteger(v), p).toBe(true);
    }
  });

  it("compute input is the alternative example (scores [4, 2, 6], d_k 4) and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ scores: [4, 2, 6], dk: 4 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and three named mistakes, sorted ascending, each matching the reference", () => {
    const s = compute.input.scores;
    const dk = compute.input.dk;
    const right = softmax([s[0] / Math.sqrt(dk), s[1] / Math.sqrt(dk)])[0];
    const noMask = softmax(s.map((x) => x / Math.sqrt(dk)))[0];
    const byDk = softmax([s[0] / dk, s[1] / dk])[0];
    const noScale = softmax([s[0], s[1]])[0];
    const expected = [noMask, byDk, right, noScale].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options[2]).toBeCloseTo(right, 9);
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.2447", "0.6225", "0.7311", "0.8808"]);
  });

  it("compute options are distinct at 4 decimals and the correct value 0.7311 appears exactly once, at index check[4].answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.7311")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.7311");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers [1, 0, 2, 3, 2]", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 0, 2, 3, 2]);
    expect(subject.check.every((q) => q.options.length === 4 && q.why.length === 4)).toBe(true);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("the correct text answer is the count of visible pairs (15 of 25 for n = 5) and the first token's row is [1, 0, 0]", () => {
    const vals = values;
    expect(fill(subject.check[0].options[subject.check[0].answer], vals)).toBe("15");
    expect(fill(subject.check[1].options[0], vals)).toBe("[1, 0, 0]: it sees only itself, because every later key is blocked.");
  });

  it("the correct option of each text question is not the strictly longest by more than 25% of the others' mean (R, option length rule)", () => {
    subject.check.forEach((q, i) => {
      if (q.compute) return;
      const lens = q.options.map((o) => fill(o, values).length);
      const c = lens[q.answer];
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((t, x) => t + x, 0) / others.length;
      expect(c, `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.scores\.0\}\}/);
  });

  it("the compute explanation uses the alternative example numbers (the wrong option is 0.2447, the scaled pair is 2 and 1)", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[0], vals)).toContain("0.2447");
    expect(fill(subject.check[4].why[2], vals)).toContain("2 and 1");
    expect(fill(subject.check[4].why[2], vals)).toContain("0.7311");
    expect(fill(subject.check[4].why[3], vals)).toContain("0.8808");
    expect(fill(subject.check[4].q, vals)).toContain("[4, 2, 6]");
  });

  it("the Check and Practise text is consistent with the bound weights (row 2 is 0.3302, 0.6698, 0)", () => {
    const w = fill("{{f.triWeights.1.0}}, {{f.triWeights.1.1}}, {{triWeights.1.2}}", values);
    expect(w).toBe("0.3302, 0.6698, 0");
  });

  it("seeIt has five captions and workItOut has six calc steps (the Check strip keeps its own five questions)", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("the calc steps fill with the real numbers: step 1 shows 1.4142 and step 6 shows 0.3302 and 1.3396", () => {
    expect(fill(subject.workItOut.steps[1].calc, values)).toContain("= 1.4142");
    expect(fill(subject.workItOut.steps[1].calc, values)).toContain("0.0000");
    const last = fill(subject.workItOut.steps[5].calc, values);
    expect(last).toContain("0.3302·1 + 0.6698·0 = 0.3302");
    expect(last).toContain("0.3302·0 + 0.6698·2 = 1.3396");
    expect(last).toContain("[0.3302, 1.3395]");
  });

  it("the intuition text states the blocked weight 0, the open pair summing to 1.0000 and the free share 0.4011", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("like reads only I and itself");
    expect(out).toContain("NLP is blocked and gets a weight of exactly 0");
    expect(out).toContain("The two open weights, 0.3302 and 0.6698, still add up to 1.0000.");
    expect(out).toContain("NLP would take 0.4011 of the attention.");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals);
      // "}}" is legal inside $...$ (for example \mathrm{model}}); braces are checked outside maths.
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      // The compute question is filled with its input, as Check does.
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
    expect(maths).toBeGreaterThanOrEqual(30); // 34 maths pieces in this subject at writing time
  });

  it("no visible plain text keeps raw TeX: after math is split out there are no $, backslash or caret left", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      for (const p of splitMath(fill(t.s, vals))) {
        if (!p.math) expect(p.text, t.path).not.toMatch(/[$\\]/);
      }
      expect(fill(t.s, vals).replace(/\$[^$]*\$/g, ""), t.path).not.toMatch(RAW_TEX);
    }
  });
});

describe("forbidden wording (tests/lib/patterns.js)", () => {
  it("no visible string of the subject (theory, intuition, workItOut, seeIt, check, exam, trainer, data.steps) matches the slide or exam reference patterns", () => {
    const parts = texts(subject).map((t) => fill(t.s, t.path.startsWith("s.check.4.") ? { ...values, input: compute.input } : values));
    for (const st of subject.data.steps) parts.push(st.caption, st.label, st.highlight);
    const joined = parts.join("\n");
    expect(refHits(joined), refLines(joined).join(" | ")).toEqual([]);
  });

  it("the bind header and the figure file names carry no slide wording either (author-facing, but kept clean)", () => {
    expect(refHits(src("app/src/subjects/u4-3-2.js").replace(/\/\/.*$/gm, ""))).toEqual([]);
  });
});

describe("probability, loss and KV cache examples (O4)", () => {
  // Hand-derived constants (tables of ln), not js/core.
  const LN2 = 0.6931471805599453;
  const LN25 = 0.9162907318741551; // -ln 0.4
  const LN4 = 1.3862943611198906;

  it("lm: P = 0.5 * 0.4 * 0.25, losses -ln p, total, mean and perplexity 20^(1/3)", () => {
    const l = values.lm;
    expect(l.prob).toBeCloseTo(0.05, 12);
    expect(l.nll[0]).toBeCloseTo(LN2, 12);
    expect(l.nll[1]).toBeCloseTo(LN25, 12);
    expect(l.nll[2]).toBeCloseTo(LN4, 12);
    expect(l.total).toBeCloseTo(-Math.log(0.05), 12); // sum of -ln p = -ln of the product
    expect(l.mean).toBeCloseTo(l.total / 3, 12);
    expect(l.pp).toBeCloseTo(20 ** (1 / 3), 12); // (1 / 0.05)^(1/3)
    expect(values.f.lm.pp).toBe("2.7144");
    expect(values.f.lm.total).toBe("2.9957");
  });

  it("kv: step 6 needs 6 dot products with the cache and 21 without; totals 21 and 56; 48 cached numbers at d_k 4", () => {
    const k = values.kv;
    expect(k.last).toEqual({ withCache: 6, withoutCache: 21, cachedFloats: 48 });
    expect(k.totalWith).toBe(1 + 2 + 3 + 4 + 5 + 6);
    expect(k.totalWithout).toBe(1 + 3 + 6 + 10 + 15 + 21);
    expect(k.perStep).toHaveLength(6);
    expect(values.kvFloats).toBe(2 * 6 * 4);
  });

  it("the new exam prompts sum to their stated 10 marks", () => {
    for (const p of subject.exam) {
      const stated = Number(/\((\d+) marks\)/.exec(p.prompt)?.[1]);
      expect(p.parts.reduce((t, x) => t + x.marks, 0), p.prompt).toBe(stated);
    }
  });

  it("theory has the two worked groups, Remember last with 3 to 5 bullets, every item at most 60 words", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels).toContain("Worked example: probability and loss of a text");
    expect(labels.at(-1)).toBe("Remember");
    const w = (t) => t.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;
    for (const t of subject.theory) expect(t.points.reduce((n, p) => n + w(p), 0), t.label).toBeLessThanOrEqual(60);
    const n = subject.theory.at(-1).points.length;
    expect(n).toBeGreaterThanOrEqual(3);
    expect(n).toBeLessThanOrEqual(5);
  });
});

describe("exam checks", () => {
  // Expected keys and tolerances per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "triScores"],
    ["0.2", "rows23Weights"],
    ["0.3", "triOutputRow2"],
    ["1.0", "pairsPair"],
    ["2.0", "aliceWeights"],
    ["2.1", "aliceOut"],
    ["3.0", "lmProb"],
    ["3.1", "lmLosses"],
    ["3.2", "lmMeanPp"],
    ["4.0", "kvLast"],
    ["4.1", "kvTotals"],
    ["4.2", "kvFloats"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the twelve numeric parts carry the expected keys; item 2 part 2 is the Alice output and carries its own numeric check", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key holds the right count of numbers: 9, 5, 2, 2, 4, 4", () => {
    expect(flat(values.triScores)).toHaveLength(9);
    expect(flat(values.rows23Weights)).toHaveLength(5);
    expect(flat(values.triOutputRow2)).toHaveLength(2);
    expect(flat(values.pairsPair)).toHaveLength(2);
    expect(flat(values.aliceWeights)).toHaveLength(4);
    expect(flat(values.aliceOut)).toHaveLength(4);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass every numeric part (the Alice output is typed as its unrounded 4 dp values)", () => {
    const TYPED = {
      triScores: "1, 0, 1, 0, 1, 1, 1, 1, 2",
      rows23Weights: "0.3302, 0.6698, 0.2483, 0.2483, 0.5035",
      triOutputRow2: "0.3302, 1.3395",
      pairsPair: "15, 10",
      aliceWeights: "1, 0, 0.3302, 0.6698",
      aliceOut: "2, 0, 0.6605, 2.6790",
      lmProb: "0.05",
      lmLosses: "0.6931, 0.9163, 1.3863, 2.9957",
      lmMeanPp: "0.9986, 2.7144",
      kvLast: "6, 21",
      kvTotals: "21, 56",
      kvFloats: "48",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("the hand-rounded row 2 output [0.3302, 1.3396] is also accepted at the 1e-3 default (both readings are in the answer)", () => {
    expect(checkAnswer("0.3302, 1.3396", flat(values.triOutputRow2)).ok).toBe(true);
  });

  it("the Alice hand pair [0.6604, 2.6792] (rounded weights) is within 1e-3 of the unrounded row, so both readings are accepted", () => {
    expect(checkAnswer("2, 0, 0.6604, 2.6792", flat(values.aliceOut)).ok).toBe(true);
    expect(checkAnswer("2, 0, 0.6604, 2.6792", flat(values.aliceOut), 1e-4).ok).toBe(false);
  });

  it("a wrong count is named, and a value one digit off is rejected", () => {
    expect(checkAnswer("0.3302, 0.6698", flat(values.rows23Weights))).toMatchObject({ ok: false, error: "Expected 5 numbers, got 2." });
    expect(checkAnswer("0.3302, 1.3495", flat(values.triOutputRow2)).ok).toBe(false);
  });

  it("the exam text reworded for Alice z2: the new wording is present and the false old equation is gone", () => {
    const z2 = subject.exam[2].parts[1].answer;
    expect(z2).toContain("with the unrounded weights this is [0.6605, 2.6790]");
    expect(z2).toContain("with the weights rounded to 4 decimals first it is [0.6604, 2.6792]");
    expect(z2).not.toContain("0.6698·[0,4] = [0.6605, 2.6790]");
    expect(0.3302 * 2).toBeCloseTo(0.6604, 4);
    expect(0.6698 * 4).toBeCloseTo(2.6792, 4);
  });

  it("the exam step text fills with the real numbers (row 2 scaled by sqrt 2 = 1.4142; the Alice row 1 copies V's first row)", () => {
    const steps2 = subject.exam[0].parts[2].check.steps;
    expect(fill(steps2[0], values)).toContain("= 1.4142");
    expect(fill(subject.exam[2].parts[0].check.steps[0], values)).toContain("exactly 1");
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match. Sign is part of the literal.
const TYPED = [
  ["0.3302", ["triWeights.1.0", "rows23Weights.0.0", "triOutputRow2.0", "aliceWeights.1.0"], 4],
  ["0.6698", ["triWeights.1.1", "rows23Weights.0.1", "aliceWeights.1.1"], 4],
  ["0.2483", ["triWeights.2.0", "rows23Weights.1.0"], 4],
  ["0.5035", ["triWeights.2.2", "rows23Weights.1.2"], 4],
  ["1.3395", ["triOutput.1.1", "triOutputRow2.1"], 4],
  ["1.3396", ["triOutputHand.1.1"], 4],
  ["1.5035", ["triOutput.2.1"], 4],
  ["1.2552", ["triOutput.2.0"], 4],
  ["1.2033", ["triFreeOutput.0.0"], 4],
  ["1.1978", ["triFreeOutput.0.1"], 4],
  ["3.8468", ["editedFreeOutput.0.0"], 4],
  ["3.8443", ["editedFreeOutput.0.1"], 4],
  ["0.4011", ["triWeightsFree.0.0", "triWeightsFree.0.2"], 4],
  ["0.7071", ["triScaledFree.1.1", "triScaledFree.0.0"], 4],
  ["1.4142", ["triScaledFree.2.2"], 4],
  ["4.9350", ["editedCausalOutput.2.0"], 4],
  ["4.9242", ["editedCausalOutput.2.1"], 4],
  ["0.6605", ["aliceOut.1.0"], 4],
  ["2.6790", ["aliceOut.1.1"], 4],
  ["1.3210", ["aliceFreeOut.0.1"], 4],
];
// Hand-rounded values the subject prints but js/core does not bind: rebuilt here from the rounded weights.
const HAND = { "0.6604": 0.3302 * 2, "2.6792": 0.6698 * 4 };

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1].length;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
    for (const [lit, v] of Object.entries(HAND)) expect(v.toFixed(4), lit).toBe(lit);
  });

  it("every decimal typed in the prose is in the table or the hand table", () => {
    const known = new Set([...TYPED.map(([lit]) => lit), ...Object.keys(HAND)]);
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

  it("every table literal still appears in the filled prose, so the table is not stale", () => {
    const filled = prose.map((t) => fill(t.s, t.path.startsWith("s.check.4.") ? { ...values, input: compute.input } : values)).join("\n");
    for (const [lit] of TYPED) expect(filled.includes(lit), lit).toBe(true);
    for (const lit of Object.keys(HAND)) expect(filled.includes(lit), lit).toBe(true);
  });

  it("integer literals in the prose match their bound values: 10 and 16 pairs, 15 and 25, 512 cached floats, 64 for d_k", () => {
    expect(values.pairs4).toBe(10);
    expect(values.pairs4Full).toBe(16);
    expect(values.pairsVisible).toBe(15);
    expect(values.pairsFull).toBe(25);
    expect(values.cachedFloats).toBe(512);
    expect(joined).toContain("512");
    expect(joined).toContain("64");
    expect(joined).toContain("16");
  });

  it("the count claim is numerically true: 10 of 16 pairs at 4 tokens, and n(n+1)/2 of n squared", () => {
    expect(values.pairs4 / values.pairs4Full).toBe(10 / 16);
    const n = values.countN;
    expect((n * (n + 1)) / 2).toBe(values.pairsVisible);
  });

  it("no sentence claims a tolerance or a rounding gap; any such claim must be checked numerically (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u4-3-2.js");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u4/text/u4-3-2.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u4-3-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-3-2");
  });
});

describe("compute labels", () => {
  it("labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});
