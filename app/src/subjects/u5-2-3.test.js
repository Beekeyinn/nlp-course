// 5.2.3 T5 and LLaMA: bind values (closed forms re-derived here), content rules, typed-literal guard (R38, R40), Unit 5 extras. Exam on, no trainer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { FAM_VEC, FAM_W, FAM_WORDS } from "../../../js/core/lm.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u5/text/u5-2-3.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { expectRegistryWired } from "../test/wiring.js";
import { filledTexts, rawLeaves, texts } from "../test/subjectContract.js";
import { bind } from "./u5-2-3.js";

// ---- closed forms, written here (not imported from js/core) ----
const thousands = (n) => n.toLocaleString("en-US");
const sumSq = (x) => x.reduce((t, v) => t + v * v, 0);
const softmax = (z) => {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
};
const dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0);
const times = (x, M) => M[0].map((_, j) => x.reduce((t, v, i) => t + v * M[i][j], 0));

// RMSNorm [3, 4], eps 1e-6; LayerNorm [3, 4], eps 1e-5 (the app's defaults).
const RMS34 = Math.sqrt(12.5 + 1e-6);
const RMS_OUT = [3 / RMS34, 4 / RMS34];
const LN_SD = Math.sqrt(0.25 + 1e-5);
const LN_OUT = [-0.5 / LN_SD, 0.5 / LN_SD];
// RoPE on [1, 0] at positions 1 and 2 (unit frequency: angle = position).
const ROPE_1 = [Math.cos(1), Math.sin(1)];
const ROPE_2 = [Math.cos(2), Math.sin(2)];
// Score for query [1, 2], key [3, 1] at (5, 2) and (7, 4): the angle difference is pi/4 exactly, the gap is 3.
const GAP_SCORE = Math.sqrt(50) * Math.cos(Math.PI / 4 + 3);
// Independent turned query [1, 2] and key [3, 1] for the two position pairs, and the score from them cut to four decimals first.
const turnPair = ([a, b], t) => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)];
const cut4 = (v) => Number(v.toFixed(4));
const TURNED = [[5, 2], [7, 4]].map(([m, n]) => ({ q: turnPair([1, 2], m), k: turnPair([3, 1], n) }));
const HAND = TURNED.map(({ q, k }) => cut4(q[0]) * cut4(k[0]) + cut4(q[1]) * cut4(k[1]));

// LLaMA-7B: 32 layers, d 4096, d_ff 11008, vocab 32000, untied tables.
const L7 = { L: 32, D: 4096, DFF: 11008, V: 32000 };
const ATT = 4 * L7.D * L7.D; // 67,108,864
const FF = 3 * L7.D * L7.DFF; // 135,266,304
const LAYER = ATT + FF; // 202,375,168
const BODY = L7.L * LAYER; // 6,476,005,376
const EMB = L7.V * L7.D; // 131,072,000
const TOT = BODY + 2 * EMB; // 6,738,149,376
const FF_TWO = 2 * L7.D * L7.DFF; // 90,177,536 (two-matrix slip)

// T5-base: 12 + 12 layers, d 768, d_ff 3072, vocab 32128, tied embeddings.
const T = { L: 12, D: 768, DFF: 3072, V: 32128 };
const T_ATT = 4 * T.D * T.D; // 2,359,296
const T_FF = 2 * T.D * T.DFF; // 4,718,592
const T_ENC = T.L * (T_ATT + T_FF); // 84,934,656
const T_DEC = T.L * (2 * T_ATT + T_FF); // 113,246,208
const T_EMB = T.V * T.D; // 24,674,304
const T_TOT = T_ENC + T_DEC + T_EMB; // 222,855,168

// Compute question: RMSNorm of [1, 7], second entry; the three slips.
const ALT_OPTS = [7 / 25, 7 / Math.sqrt(50), 3 / Math.sqrt(9 + 1e-5), 7 / Math.sqrt(25 + 1e-6)];

// Span corruption on the T5 paper's sentence (hand-written strings).
const SPAN_INPUT = "Thank you <X> me to your party <Y> week .";
const SPAN_TARGET = "<X> for inviting <Y> last <Z>";

// Toy LLaMA layer on "the cat sat on the" (shared sentence): RMSNorm, RoPE on Q and K, causal attention, skip, SwiGLU, skip, readout.
const TOY = ["the", "cat", "sat", "on", "the"];
const rmsN = (x) => {
  const r = Math.sqrt(sumSq(x) / x.length + 1e-6);
  return x.map((v) => v / r);
};
const turn = (x, p) => {
  const out = [];
  for (let i = 0; i < x.length; i += 2) {
    const a = p / 10000 ** (i / x.length); // pair exponent 2k/d with i = 2k
    const c = Math.cos(a);
    const s = Math.sin(a);
    out.push(x[i] * c - x[i + 1] * s, x[i] * s + x[i + 1] * c);
  }
  return out;
};
function llamaToy() {
  const emb = TOY.map((w) => FAM_VEC[w]);
  const n = emb.length;
  const norm1 = emb.map(rmsN);
  const Q = norm1.map((r, i) => turn(r, i));
  const W = Q.map((q, i) => [...softmax(Q.slice(0, i + 1).map((k) => dot(q, k) / Math.sqrt(q.length))), ...Array(n - i - 1).fill(0)]);
  const att = W.map((w) => norm1[0].map((_, k) => w.reduce((t, wj, j) => t + wj * norm1[j][k], 0)));
  const res1 = emb.map((r, i) => r.map((v, k) => v + att[i][k]));
  const norm2 = res1.map(rmsN);
  const ffo = norm2.map((r) => {
    const g = times(r, FAM_W.Wg);
    const u = times(r, FAM_W.Wu);
    return times(
      g.map((v, i) => (v / (1 + Math.exp(-v))) * u[i]),
      FAM_W.Wd,
    );
  });
  const res2 = res1.map((r, i) => r.map((v, k) => v + ffo[i][k]));
  const h = res2[n - 1];
  const probs = softmax(FAM_WORDS.map((w) => dot(h, FAM_VEC[w])));
  const best = FAM_WORDS[probs.indexOf(Math.max(...probs))];
  return { emb, norm1, W, att, res1, norm2, res2, h, probs, best, rmsLast1: Math.sqrt(sumSq(emb[n - 1]) / 4 + 1e-6), rmsLast2: Math.sqrt(sumSq(res1[n - 1]) / 4 + 1e-6) };
}
const toy = llamaToy();
const fix4 = (x) => fmt(x);
const vecFix4 = (v) => `[${v.map(fix4).join(", ")}]`;

const bound = bind(subject);
const { values, compute } = bound;
const filled = filledTexts(subject, bound); // every string, compute question filled with its input
const visible = filled.filter((t) => !t.display);
const joined = visible.map((t) => t.filled).join("\n");
const sentencesOf = (s) =>
  s
    .split(/(?<=[.!?])\s+|\n/)
    .map((x) => x.trim())
    .filter(Boolean);
// Option length (characters) ratio: correct over the mean of the other three, with the compute input filled.
const optionRatio = (q, i) => {
  const vals = q.compute ? { ...values, input: compute.input } : values;
  const len = q.options.map((o) => fill(o, vals).length);
  const others = len.filter((_, j) => j !== q.answer);
  return len[q.answer] / (others.reduce((a, b) => a + b, 0) / others.length);
};

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined, c: undefined, s: undefined, fam: undefined });
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    for (const n of rawLeaves(values.fam)) expect(Number.isFinite(n)).toBe(true);
  });

  it("RMSNorm and LayerNorm on [3, 4] match the closed forms (raw and 4-dp strings)", () => {
    expect(values.rmsX).toEqual([3, 4]);
    expect(values.rms).toBeCloseTo(RMS34, 12);
    expect(values.rmsOut[0]).toBeCloseTo(RMS_OUT[0], 12);
    expect(values.rmsOut[1]).toBeCloseTo(RMS_OUT[1], 12);
    expect(values.meanX).toBe(3.5);
    expect(values.stdX).toBeCloseTo(0.5, 12);
    expect(values.lnOut[0]).toBeCloseTo(LN_OUT[0], 12);
    expect(values.lnOut[1]).toBeCloseTo(LN_OUT[1], 12);
    expect(values.meanSq).toBe(12.5);
    expect(values.f.rms).toBe("3.5355");
    expect(values.f.rmsOut).toEqual(["0.8485", "1.1314"]);
    expect(values.f.lnOut).toEqual(["-1.0000", "1.0000"]);
  });

  it("RoPE on [1, 0]: position 1 gives [cos 1, sin 1], position 2 gives [cos 2, sin 2]", () => {
    expect(values.ropePair).toEqual([1, 0]);
    expect(values.ropePos).toBe(1);
    expect(values.ropeOut[0]).toBeCloseTo(ROPE_1[0], 12);
    expect(values.ropeOut[1]).toBeCloseTo(ROPE_1[1], 12);
    expect(values.ropeOut2[0]).toBeCloseTo(ROPE_2[0], 12);
    expect(values.ropeOut2[1]).toBeCloseTo(ROPE_2[1], 12);
    expect(values.f.ropeOut).toEqual(["0.5403", "0.8415"]);
    expect(values.f.ropeOut2).toEqual(["-0.4161", "0.9093"]);
  });

  it("RoPE score: both gap-3 pairs equal the closed form -5.6556 and the gap is 3", () => {
    expect(fmt(GAP_SCORE)).toBe("-5.6556");
    for (const r of values.rs) {
      expect(r.gap).toBe(3);
      expect(r.score).toBeCloseTo(GAP_SCORE, 9);
    }
    expect(values.f.rs[0].score).toBe("-5.6556");
    expect(values.f.rs[1].score).toBe("-5.6556");
  });

  it("LLaMA-7B counts match the closed forms (raw and thousands strings)", () => {
    expect(values.attn).toBe(ATT);
    expect(values.ff).toBe(FF);
    expect(values.perLayer).toBe(LAYER);
    expect(values.body).toBe(BODY);
    expect(values.emb).toBe(EMB);
    expect(values.head).toBe(EMB);
    expect(values.total).toBe(TOT);
    expect(values.total).toBe(6738149376);
    expect(values.c.attn).toBe("67,108,864");
    expect(values.c.ff).toBe("135,266,304");
    expect(values.c.perLayer).toBe("202,375,168");
    expect(values.c.body).toBe("6,476,005,376");
    expect(values.c.emb).toBe("131,072,000");
    expect(values.c.total).toBe("6,738,149,376");
  });

  it("the two-matrix slip is 2 · 4096 · 11008 = 90,177,536 and is not the SwiGLU count", () => {
    expect(values.ffTwo).toBe(FF_TWO);
    expect(values.c.ffTwo).toBe("90,177,536");
    expect(FF_TWO).not.toBe(FF);
  });

  it("T5-base counts match the closed forms: encoder, decoder with cross-attention, tied table, total", () => {
    expect(values.t5Attn).toBe(T_ATT);
    expect(values.t5Ff).toBe(T_FF);
    expect(values.t5Enc).toBe(T_ENC);
    expect(values.t5DecBody).toBe(T_DEC);
    expect(values.t5Emb).toBe(T_EMB);
    expect(values.t5Total).toBe(T_TOT);
    expect(values.t5Total).toBe(222855168);
    expect(values.c.t5Total).toBe("222,855,168");
    expect(values.c.t5Enc).toBe("84,934,656");
    expect(values.c.t5DecBody).toBe("113,246,208");
    // The three parts the calc line adds must equal the total (bind also throws on a mismatch).
    expect(values.t5Enc + values.t5DecBody + values.t5Emb).toBe(values.t5Total);
  });

  it("exam checker keys: llamaLayer, llamaBody and llamaTotals match the closed forms", () => {
    expect(values.llamaLayer).toEqual([ATT, FF]);
    expect(values.llamaBody).toBe(BODY);
    expect(values.llamaTotals).toEqual([2 * EMB, TOT]);
  });

  it("published sizes stay separate from the counts: 220 million and 6.7 billion as strings, raw values in facts", () => {
    expect(values.facts.t5BasePublished.value).toBe(220e6);
    expect(values.facts.llama7bPublished.value).toBe(6.7e9);
    expect(values.s.t5Pub).toBe("220 million");
    expect(values.s.llamaPub).toBe("6.7 billion");
    expect(values.facts.t5BasePublished.value).toBe(220e6);
    expect(values.facts.llama7bPublished.value).toBe(6.7e9);
  });

  it("span corruption on the T5 sentence: 11 tokens, hidden spans 'for inviting' and 'last', input 10 and target 6 tokens", () => {
    expect(values.spanN).toBe(11);
    expect(values.spanInputLen).toBe(10);
    expect(values.spanTargetLen).toBe(6);
    expect(values.spanCount).toBe(2);
    expect(values.spanHiddenN).toBe(3);
    expect(values.spanHidden).toEqual(["for inviting", "last"]);
    expect(values.s.spanFull).toBe("Thank you for inviting me to your party last week .");
    expect(values.s.spanInput).toBe(SPAN_INPUT);
    expect(values.s.spanTarget).toBe(SPAN_TARGET);
    expect(values.s.spanKept).toBe("Thank you me to your party week .");
    expect(values.s.spanWords).toBe("for inviting last");
  });

  it("toy LLaMA pass matches the closed-form recomputation: sizes, last-row rms, weights, skips, readout", () => {
    const fam = values.fam;
    expect(fam.kind).toBe("llama");
    expect(values.famN).toBe(5);
    expect(values.famDk).toBe(4);
    expect(values.famWide).toBe(6);
    expect(values.famV).toBe(7);
    expect(values.famLast.pos).toBe(4);
    expect(values.famLast.rms1).toBeCloseTo(toy.rmsLast1, 12);
    expect(values.famLast.rms2).toBeCloseTo(toy.rmsLast2, 12);
    toy.W.forEach((row, i) => row.forEach((w, j) => expect(fam.att.weights[i][j], `w ${i}${j}`).toBeCloseTo(w, 12)));
    toy.res1.forEach((row, i) => row.forEach((x, k) => expect(fam.res1[i][k], `res1 ${i}${k}`).toBeCloseTo(x, 12)));
    toy.res2.forEach((row, i) => row.forEach((x, k) => expect(fam.res2[i][k], `res2 ${i}${k}`).toBeCloseTo(x, 12)));
    toy.probs.forEach((p, i) => expect(fam.probs[i]).toBeCloseTo(p, 12));
    expect(fam.best).toBe(toy.best);
    expect(toy.best).toBe("cat");
    expect(values.s.famBest).toBe("cat");
    expect(values.f.famBestProb).toBe(fmt(Math.max(...toy.probs)));
  });

  it("compute question: input [1, 7]; options in ascending order are the four closed forms; the correct one sits at index 3", () => {
    expect(compute.input).toEqual({ x: [1, 7] });
    expect(compute.labels).toEqual({ x: "vector" });
    expect(compute.options).toHaveLength(4);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(ALT_OPTS[i], 12));
    expect(compute.options[3]).toBeCloseTo(7 / Math.sqrt(25 + 1e-6), 12);
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.2800", "0.9899", "1.0000", "1.4000"]);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
    expect(subject.check[2].answer).toBe(3);
    expect(compute.options[subject.check[2].answer]).toBeCloseTo(7 / Math.sqrt(25 + 1e-6), 12);
  });
});

describe("content rules", () => {
  it("validateSubject, validateLegacy and validateCompute report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
    expect(validateCompute(compute, "u5-2-3")).toEqual([]);
  });

  it("theory labels in order; every point at most 60 words; every formula has In words", () => {
    expect(subject.theory.map((t) => t.label)).toEqual([
      "Three families",
      "T5: everything is text to text",
      "T5 pretraining: span corruption",
      "LLaMA: an open decoder-only family",
      "RMSNorm against LayerNorm",
      "RoPE: position as a rotation",
      "Counting LLaMA-7B",
    ]);
    for (const t of subject.theory) {
      for (const p of t.points) expect(p.trim().split(/\s+/).length, p).toBeLessThanOrEqual(60);
      if (t.formula) expect(t.inWords, t.label).toBeTruthy();
    }
  });

  it("intuition text is at most 80 words excluding inline maths and prints the bound RMSNorm and RoPE values", () => {
    const t = fill(subject.intuition.text, values);
    expect(t.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).length).toBeLessThanOrEqual(80);
    expect(t).toContain("3.5355 for [3, 4]");
    expect(t).toContain("at position 1, [1, 0] becomes [0.5403, 0.8415]");
  });

  // Calc templates with {{ }} and $ $ maths removed; "span 1"/"span 2" and model names (T5, LLaMA-7B) are labels, not computed numbers.
  const bareCalc = (s) =>
    s.calc
      .replace(/\{\{[^}]*\}\}/g, "")
      .replace(/\$[^$]*\$/g, "")
      .replace(/span [12]\b/g, "span")
      .replace(/LLaMA-7B|T5/g, "model");

  it("workItOut: calc kind, ten steps; no typed digit in any calc", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(10);
    const typed = subject.workItOut.steps.flatMap((s) => (bareCalc(s).match(/\d+/g) ?? []).map((d) => `${d} in ${s.label}`));
    expect(typed).toEqual([]);
  });

  it("workItOut step 8 takes the decoder's attention count from the bound t5DecAttn, not a typed 2", () => {
    const s8 = subject.workItOut.steps.find((s) => s.calc.includes("{{t5DecAttn}}"));
    expect(s8, "step with the decoder placeholder").toBeDefined();
    expect(s8.label).toBe("Count the T5 baseline");
    expect(s8.calc).toContain("{{t5DecAttn}}·{{c.t5Attn}}");
    expect(fill(s8.calc, values)).toContain("decoder: 12·(2·2,359,296 + 4,718,592) = 113,246,208");
  });

  it("workItOut step 3 keeps the LayerNorm line with both entries filled", () => {
    const all = subject.workItOut.steps.map((s) => fill(s.calc, values)).join("\n");
    for (const frag of [
      "mean = (3 + 4) / 2 = 3.5",
      "standard deviation = 0.5",
      "(3 - 3.5) / 0.5 = -1.0000",
      "(4 - 3.5) / 0.5 = 1.0000",
      "position 1: [1·cos 1 - 0·sin 1, 1·sin 1 + 0·cos 1] = [0.5403, 0.8415]",
      "position 2: [1·cos 2 - 0·sin 2, 1·sin 2 + 0·cos 2] = [-0.4161, 0.9093]",
      "positions 5 and 2, gap 3: turned $q$ = [2.2015, -0.3916], turned $k$ = [-2.1577, 2.3117]",
      "dot product = 2.2015·(-2.1577) + (-0.3916)·2.3117 = -5.6556 (exact)",
      "positions 7 and 4, gap 3: score = -5.6556",
      "attention = 4·$d^2$ = 4·4096·4096 = 67,108,864",
      "SwiGLU = 3·$d$·$d_{\\mathrm{ff} }$ = 3·4096·11,008 = 135,266,304",
      "32 layers: 32·202,375,168 = 6,476,005,376",
      "total = 6,476,005,376 + 131,072,000 + 131,072,000 = 6,738,149,376",
      "encoder: 12·(2,359,296 + 4,718,592) = 84,934,656",
      "decoder: 12·(2·2,359,296 + 4,718,592) = 113,246,208",
      "total = 84,934,656 + 113,246,208 + 24,674,304 = 222,855,168",
      "LLaMA-7B, counted: 6,738,149,376",
      "LLaMA-7B, published (the LLaMA paper's table row for the smallest model): about 6.7 billion",
      "T5 baseline, published (the T5 paper's baseline model): about 220 million",
    ]) {
      expect(all.includes(frag), frag).toBe(true);
    }
  });

  it("seeIt: nine captions, one per FamilyFlow llama stage", () => {
    expect(subject.seeIt.steps).toHaveLength(9);
  });

  it("seeIt captions print the closed-form toy numbers (last row rms, weights, skips, readout)", () => {
    const cap = subject.seeIt.steps.map((s) => fill(s.caption, values));
    expect(cap[0]).toBe("The tokens the cat sat on the become 5 rows of 4 numbers each, a 5 by 4 grid.");
    expect(cap[1]).toContain(`for the last row that is ${fmt(toy.rmsLast1)}.`);
    expect(cap[2]).toContain("the last row's first pair turns by 4 radians.");
    expect(cap[3]).toContain(`the last row's weights over the 5 rows are ${vecFix4(toy.W[4])}.`);
    expect(cap[4]).toContain(`so the last row becomes ${vecFix4(toy.res1[4])}.`);
    expect(cap[5]).toContain(`before it is ${fmt(toy.rmsLast2)}.`);
    expect(cap[6]).toContain("give 6 numbers per row, and the down matrix maps them back to 4.");
    expect(cap[7]).toContain(`so the last row becomes ${vecFix4(toy.res2[4])}.`);
    expect(cap[8]).toContain(`the highest probability is cat at ${fmt(Math.max(...toy.probs))}.`);
  });

  it("check: five questions, one compute at index 2, answers [2, 1, 3, 0, 2], four options and four why each", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, true, false, false]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each check reason starts Correct at the keyed option and Not correct at every other", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} keyed`).toMatch(/^Correct:/);
        else expect(w, `check ${i} option ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("option-length rule (correct at most 1.25 times the mean of the other three) holds for every check question", () => {
    subject.check.forEach((q, i) => expect(optionRatio(q, i), `check ${i + 1}`).toBeLessThanOrEqual(1.25));
  });

  it("check questions fill: compute with its input; a missing input throws", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
    });
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value for \{\{input\.x\.0\}\}/);
  });

  it("the compute question's rendered options are the four numbers, distinct at 4 dp, and the correct one is the RMSNorm value", () => {
    const rendered = compute.options.map((n) => fmt(n));
    expect(rendered).toEqual(["0.2800", "0.9899", "1.0000", "1.4000"]);
    expect(rendered.filter((s) => s === "1.4000")).toHaveLength(1);
    expect(rendered[subject.check[2].answer]).toBe("1.4000");
  });

  // Keyed option per non-compute Check question (question index, answer already in the data): exact filled text.
  const KEYED = [
    [0, "Encoder-decoder: the decoder cross-attends to the encoder's output."],
    [1, `"<X> for inviting <Y> last <Z>", each hidden span after its sentinel`],
    [3, "It turns each query and key pair by an angle, so scores depend on the gap."],
    [4, "135,266,304, from 3 matrices of 4096 by 11,008 numbers each"],
  ];
  it.each(KEYED)("check %i keyed option is pinned to its exact text", (i, want) => {
    const q = subject.check[i];
    expect(fill(q.options[q.answer], values)).toBe(want);
  });

  it("compute question: all four filled reasons print the bound slips, the mean square, the root and the length", () => {
    const cv = { ...values, input: compute.input };
    const why = subject.check[2].why.map((w) => fill(w, cv));
    expect(values.f.alt.l2).toBe("7.0711");
    expect(why[0]).toBe("Not correct: 0.2800 is 7 divided by the mean square 25. RMSNorm divides by the root of the mean square, 5.0000.");
    expect(why[1]).toBe("Not correct: 0.9899 divides by the length 7.0711, the root of the sum of squares. RMSNorm divides by the root of the mean of the squares, 5.0000, which is smaller.");
    expect(why[2]).toBe("Not correct: 1.0000 is LayerNorm, which first subtracts the mean 4 and divides by the standard deviation 3. RMSNorm does not subtract the mean.");
    expect(why[3]).toBe("Correct: the mean square is 25, its root is 5.0000, and 7 / 5.0000 = 1.4000.");
  });

  it("Q2 why[2] prints the 3 hidden words and the 6-token target against the 11-token sentence", () => {
    expect(fill(subject.check[1].why[2], values)).toBe("Not correct: the target holds only the 3 hidden words and the sentinels, 6 tokens in all, not the whole sentence of 11 tokens.");
  });

  it("Q5 why[0] prints the two-matrix slip 90,177,536 = 2 × 4096 × 11,008", () => {
    expect(fill(subject.check[4].why[0], values)).toBe("Not correct: 90,177,536 is 2 × 4096 × 11,008, the count for a plain feed-forward layer. SwiGLU has a third matrix, the gate.");
  });

  it("every string field fills with no leftover braces, undefined or NaN", () => {
    expect(texts(subject).length).toBeGreaterThan(100);
    // TeX groups end in }} (for example {\mathrm{ff}}); only placeholders count, so maths is cut out before the }} check.
    for (const t of filled) {
      const plain = t.display ? t.filled : t.filled.replace(/\$[^$]*\$/g, "");
      expect(plain, t.path).not.toMatch(t.display ? /\{\{|undefined|NaN/ : /\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every $...$ segment and formula renders with throwOnError and speaks as words (no backslash)", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    let maths = 0;
    for (const t of filled) {
      if (t.display) {
        expect(() => render(t.filled, true), t.path).not.toThrow();
        expect(speakTex(t.filled).length, t.path).toBeGreaterThan(0);
        maths += 1;
        continue;
      }
      for (const p of splitMath(t.filled)) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
        const spoken = speakTex(p.text);
        expect(spoken.length, `${t.path} speaks: ${p.text}`).toBeGreaterThan(0);
        expect(spoken, `${t.path} speaks: ${p.text}`).not.toContain("\\");
      }
    }
    expect(maths).toBeGreaterThanOrEqual(12); // scan finds the maths; the exact count is not pinned
  });

  it("no visible string keeps a stray dollar sign or raw TeX outside its maths", () => {
    for (const t of visible) {
      const plain = t.filled.replace(/\$[^$]*\$/g, "");
      expect(plain, t.path).not.toMatch(/\$/);
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });

  it("no trainer and no Practise tab: subject has an exam only", () => {
    expect(subject.trainer).toBeUndefined();
    expect(subject.exam).toHaveLength(2);
  });
});

describe("exam", () => {
  it("two exam questions, each five marks; parts sum to their stated marks", () => {
    expect(subject.exam.map((p) => p.marks)).toEqual([5, 5]);
    for (const p of subject.exam) expect(p.parts.reduce((t, x) => t + x.marks, 0), p.title).toBe(5);
  });

  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the three checked parts carry the expected keys, and each key exists in values", () => {
    expect(checked.map((x) => [x.at, x.pt.check.expectedKey])).toEqual([
      ["1.0", "llamaLayer"],
      ["1.1", "llamaBody"],
      ["1.2", "llamaTotals"],
    ]);
    for (const x of checked) expect(values, x.pt.check.expectedKey).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each checked part accepts its true numbers and rejects a changed number or a swapped pair", () => {
    for (const x of checked) {
      const want = [values[x.pt.check.expectedKey]].flat(Infinity);
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 1 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
    expect(checkAnswer("67108864, 135266304", [ATT, FF]).ok).toBe(true);
    expect(checkAnswer("135266304, 67108864", [ATT, FF]).ok).toBe(false);
    expect(checkAnswer("262144000, 6738149376", [2 * EMB, TOT]).ok).toBe(true);
    expect(checkAnswer("6738149376", [2 * EMB, TOT]).ok).toBe(false);
  });

  it("check labels are plain words outside maths, and each keeps its steps", () => {
    for (const x of checked) {
      expect(x.pt.check.label.replace(/\$[^$]*\$/g, "").trim().length, x.pt.check.label).toBeGreaterThan(0);
      expect(x.pt.check.steps.length, x.at).toBeGreaterThan(0);
    }
  });

  it("exam answers print the closed-form numbers", () => {
    expect(subject.exam[1].parts[0].answer).toContain("67,108,864");
    expect(subject.exam[1].parts[0].answer).toContain("135,266,304");
    expect(subject.exam[1].parts[1].answer).toBe("32 × 202,375,168 = 6,476,005,376.");
    expect(subject.exam[1].parts[2].answer).toContain("262,144,000");
    expect(subject.exam[1].parts[2].answer).toContain("6,738,149,376");
  });
});

// R38: every decimal and every 2+ digit number in visible prose is a bound or closed value at the digits it prints.
describe("typed-literal guard (R38)", () => {
  const LIT = /(?<![\w.])[-−]?\d+(?:,\d{3})*(?:\.\d+)?/g; // thousands groups only: "2023, LLaMA" ends at 2023
  const asNum = (lit) => Number(lit.replace(/−/g, "-").replace(/,/g, ""));
  const found = [];
  for (const t of visible) for (const m of t.filled.matchAll(LIT)) found.push({ lit: m[0], path: t.path });
  const multi = found.filter((f) => /\./.test(f.lit) || f.lit.replace(/[-−,]/g, "").length >= 2);

  // Every closed value this subject prints, with the toy numbers recomputed above.
  const CLOSED = [
    RMS34, ...RMS_OUT, ...LN_OUT, 3.5, 0.5, 12.5, 3, 4, 9, 16, 25, 50, 7, 1, 2, 11, 6, 5, 4, 10, 12, 16, 32, 25,
    ...ROPE_1, ...ROPE_2, GAP_SCORE, ...TURNED.flatMap(({ q, k }) => [...q, ...k]), ...HAND, 4096, 11008, 32000, 32128, 768, 3072, 6.7, 220, 6.738,
    ATT, FF, LAYER, BODY, EMB, TOT, 2 * EMB, FF_TWO, T_ATT, T_FF, T_ENC, T_DEC, T_EMB, T_TOT,
    ...ALT_OPTS, Math.sqrt(50), Math.sqrt(25 + 1e-6), 3.0000017, 1.4, 0.28, 5, 7.0710678,
    ...toy.W.flat(), ...toy.res1.flat(), ...toy.res2.flat(), ...toy.probs, ...toy.norm1.flat(), toy.rmsLast1, toy.rmsLast2,
    Math.max(...toy.probs), 1.527, 2.4327, 0.8893, 0.2500,
  ];
  const YEARS = ["2020", "2023"]; // Raffel et al. 2020 and the LLaMA release year, prose only

  it("every multi-digit or decimal number in visible prose matches a closed value at its printed digits, or is a year", () => {
    const bad = multi.filter((f) => {
      if (YEARS.includes(f.lit)) return false;
      const d = (f.lit.split(".")[1] ?? "").length;
      const v = Math.abs(asNum(f.lit));
      return !CLOSED.some((x) => Math.abs(Math.abs(x) - v) <= 0.5 * 10 ** -d + 1e-9);
    });
    expect(bad.map((b) => `${b.lit} in ${b.path}`)).toEqual([]);
  });

  // Decimals the prose types: each must equal the closed value formatted the same way.
  const TYPED_DECIMAL = [
    ["3.5355", fmt(RMS34)],
    ["0.8485", fmt(RMS_OUT[0])],
    ["1.1314", fmt(RMS_OUT[1])],
    ["3.5", String(3.5)],
    ["0.5", String(0.5)],
    ["-1.0000", fmt(LN_OUT[0])],
    ["1.0000", fmt(LN_OUT[1])],
    ["0.5403", fmt(ROPE_1[0])],
    ["0.8415", fmt(ROPE_1[1])],
    ["-0.4161", fmt(ROPE_2[0])],
    ["0.9093", fmt(ROPE_2[1])],
    ["-5.6556", fmt(GAP_SCORE)],
    ["0.2500", fmt(toy.rmsLast1)],
    ["0.8893", fmt(toy.rmsLast2)],
    ["0.4660", fmt(Math.max(...toy.probs))],
  ];
  it("each typed decimal equals its closed value at the printed digits and appears in the prose", () => {
    for (const [lit, want] of TYPED_DECIMAL) {
      expect(lit, lit).toBe(want);
      expect(joined.includes(lit), lit).toBe(true);
    }
  });

  // Integers the prose types with thousands separators: each equals its closed count exactly.
  const TYPED_COUNT = [
    ["67,108,864", ATT],
    ["135,266,304", FF],
    ["202,375,168", LAYER],
    ["6,476,005,376", BODY],
    ["131,072,000", EMB],
    ["6,738,149,376", TOT],
    ["2,359,296", T_ATT],
    ["4,718,592", T_FF],
    ["84,934,656", T_ENC],
    ["113,246,208", T_DEC],
    ["24,674,304", T_EMB],
    ["222,855,168", T_TOT],
    ["90,177,536", FF_TWO],
  ];
  it("each typed count equals its closed value and appears in the prose", () => {
    for (const [lit, n] of TYPED_COUNT) {
      expect(thousands(n), lit).toBe(lit);
      expect(joined.includes(lit), lit).toBe(true);
    }
  });

  it("the published figures are typed as 220 million and 6.7 billion, each a separate statement from any count", () => {
    expect(joined).toContain("about 220 million");
    expect(joined).toContain("about 6.7 billion");
    expect(subject.data.facts.t5BasePublished.value / 1e6).toBe(220);
    expect(subject.data.facts.llama7bPublished.value / 1e9).toBe(6.7);
  });

  it("Exam part 2 states the counted total and the published size in separate sentences, rounded wording only", () => {
    expect(joined).toContain("= 6,738,149,376, counted by the formula.");
    expect(joined).toContain("The size of this model is published as about 6.7 billion, a rounded figure.");
    expect(joined).not.toContain("about 6.74 billion");
  });

  it("wording fixes: theory line says hyperparameters, pitfall says released weights, step 10 why explains the rounding", () => {
    expect(joined).toContain("use the same model, loss and hyperparameters.");
    expect(joined).not.toMatch(/decoding/);
    expect(joined).toContain("Say released weights, and do not claim");
    expect(joined).not.toContain("Say open weights");
    expect(joined).toContain("The published sizes are rounded, and counting leaves out the small norm weights, so the two differ a little.");
  });

  it("the T5 and LLaMA structure numbers in the prose equal the presets", () => {
    expect(joined).toContain("width 4096, feed-forward width 11,008 and vocabulary 32,000");
    expect(joined).toContain("32,128·768 = 24,674,304");
    expect(joined).toContain("12·(2,359,296 + 4,718,592) = 84,934,656");
  });

});

describe("Unit 5 extras", () => {
  it("facts carry a value and a non-empty cite; no cite appears in any visible string", () => {
    for (const [key, f] of Object.entries(values.facts)) {
      expect(f.value, key).toBeDefined();
      expect(typeof f.cite, key).toBe("string");
      expect(f.cite.length, key).toBeGreaterThan(0);
      expect(joined, `${key} cite`).not.toContain(f.cite);
    }
    expect(joined).not.toMatch(/arXiv|1910\.10683|2302\.13971|Raffel et al\. 2020, arXiv/);
  });

  it("counted and published figures never share a sentence", () => {
    const counted = /6,738,149,376|222,855,168|6,476,005,376|84,934,656|113,246,208/;
    const published = /published|paper's table row|paper's baseline model|6\.7 billion|220 million/;
    const bad = visible.flatMap((t) => sentencesOf(t.filled).filter((s) => counted.test(s) && published.test(s)));
    expect(bad).toEqual([]);
  });

  it("counted and published figures never share a Work it out calc line", () => {
    for (const s of subject.workItOut.steps) {
      for (const line of fill(s.calc, values).split("\n")) {
        expect(/6,738,149,376|222,855,168/.test(line) && /published|about/.test(line), line).toBe(false);
      }
    }
  });

  it("the T5 targets line compares with corrupting tokens independently, not with predicting the whole text", () => {
    expect(joined).toContain("than their baseline of corrupting tokens independently, because of the shorter targets");
    expect(joined).not.toContain("than predicting the whole text");
    expect(joined).not.toContain("so training is cheaper");
  });

  it("the LLaMA licence wording is the reworded form, and the old open-weights wording is gone", () => {
    expect(joined).toContain("trained on publicly available data, with weights released under a licence");
    expect(joined).toContain("do not claim that every right to use or share them is free");
    expect(joined).not.toContain("trained on public data with open weights");
    expect(joined).not.toContain("do not claim the training data or every right is free");
  });

  it("the RMSNorm and LayerNorm reworded lines are present and the old direction claim is gone", () => {
    expect(joined).toContain("giving [-1, 1] to four decimals");
    expect(joined).toContain("It rescales only, so the vector keeps its direction; LayerNorm centres and then rescales.");
    expect(joined).not.toContain("Both keep the vector's direction in their own way");
  });

  it("toy honesty: no sentence about the toy says it learned, was trained or understands (negation allowed)", () => {
    const toySentences = visible.flatMap((t) => sentencesOf(t.filled)).filter((s) => /\btoy\b/i.test(s));
    expect(toySentences.length).toBeGreaterThan(0);
    for (const s of toySentences) {
      if (/\bnot\b/i.test(s)) continue;
      expect(s, s).not.toMatch(/\b(learned|trained|understands?)\b/i);
    }
  });

  it("number display: no printed 0.0000 and no e- or e+ exponent in any visible string", () => {
    expect(joined).not.toMatch(/0\.0000/);
    expect(joined).not.toMatch(/\d[eE][-+]\d/);
  });

});

describe("student-facing wording and wiring", () => {
  it("no authored or bound string names class slides, lectures, class materials or the sample exam", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    for (const t of visible) {
      expect(t.filled, t.path).not.toMatch(SLIDE_REF);
      expect(t.filled, t.path).not.toMatch(EXAM_REF);
    }
  });

  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(readFileSync(join(process.cwd(), "app/src/subjects/u5-2-3.js"), "utf8")).not.toMatch(/units\/u5\/text/);
  });

  it("registry loads { subject, bind } for u5-2-3 and wires its lazy intuition and see figures", async () => {
    await expectRegistryWired("u5-2-3");
  });
});
