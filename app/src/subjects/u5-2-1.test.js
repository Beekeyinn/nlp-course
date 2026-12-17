// 5.2.1 BERT and RoBERTa: bind values (re-derived here), content rules, typed-literal guard (R38, R40), Unit 5 extras. No exam or trainer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { FAM_VEC, FAM_WORDS, MASK_VEC } from "../../../js/core/lm.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u5/text/u5-2-1.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { expectRegistryWired } from "../test/wiring.js";
import { filledTexts, rawLeaves, texts } from "../test/subjectContract.js";
import { bind } from "./u5-2-1.js";

// Toy forward pass, recomputed: sin/cos rows, scaled dot-product attention, readout.
const D = 4;
const TOKENS = ["the", "cat", "sat", "on", "the", "mat"];
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const softmax = (z) => {
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const posRow = (p) =>
  Array.from({ length: D }, (_, k) => {
    const a = p / 10000 ** ((2 * Math.floor(k / 2)) / D);
    return k % 2 === 0 ? Math.sin(a) : Math.cos(a);
  });
function toyForward() {
  const n = TOKENS.length;
  const X = TOKENS.map((w, i) => (i === n - 1 ? MASK_VEC : FAM_VEC[w]));
  const Xp = X.map((r, p) => r.map((x, k) => x + posRow(p)[k]));
  const W = Xp.map((q) => softmax(Xp.map((k) => dot(q, k) / Math.sqrt(D))));
  const O = W.map((row) => Array.from({ length: D }, (_, k) => row.reduce((t, w, j) => t + w * Xp[j][k], 0)));
  const h = O[n - 1];
  const logits = FAM_WORDS.map((w) => dot(h, FAM_VEC[w]));
  const probs = softmax(logits);
  return { W, h, logits, probs, best: FAM_WORDS[probs.indexOf(Math.max(...probs))] };
}
const toy = toyForward();
const fix4 = (x) => x.toFixed(4);
const vecFix4 = (v) => `[${v.map(fix4).join(", ")}]`;

// BERT-base by hand: 4 d^2 attention, 2 d dff feed-forward, vocab x d embeddings.
const ATTN = 4 * 768 * 768; // 2,359,296
const FF = 2 * 768 * 3072; // 4,718,592
const PER_LAYER = ATTN + FF; // 7,077,888
const BODY = 12 * PER_LAYER; // 84,934,656
const EMB = 30522 * 768; // 23,440,896
const TOTAL = BODY + EMB; // 108,375,552

const bound = bind(subject);
const { values, compute } = bound;
const filled = filledTexts(subject, bound); // every string, compute question filled with its input
const visible = filled.filter((t) => !t.display);
const visibleText = visible.map((t) => t.filled);
const joined = visibleText.join("\n");
// Sentence = text up to . ! ? or a line break; a semicolon joins clauses inside one sentence.
const sentencesOf = (s) =>
  s
    .split(/(?<=[.!?])\s+|\n/)
    .map((x) => x.trim())
    .filter(Boolean);
// Option length, in characters, of check question i with its input filled.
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

  it("BERT-base counts match the closed forms: attention, feed-forward, per layer, body, embeddings, total", () => {
    expect(values.attn).toBe(ATTN);
    expect(values.ff).toBe(FF);
    expect(values.perLayer).toBe(PER_LAYER);
    expect(values.body).toBe(BODY);
    expect(values.emb).toBe(EMB);
    expect(values.total).toBe(TOTAL);
    expect(values.total).toBe(108375552);
    expect(values.c.total).toBe("108,375,552");
    expect(values.c.attn).toBe("2,359,296");
    expect(values.c.perLayer).toBe("7,077,888");
  });

  it("head width 768 / 12 = 64; published sizes 110 and 340 million; layers, width and heads for base", () => {
    expect(values.headWidth).toBe(64);
    expect(values.f.headWidth).toBe("64");
    expect(values.publishedMillions).toEqual({ base: 110, large: 340 });
    expect(values.dModel).toBe(768);
    expect(values.heads).toBe(12);
    expect(values.layers).toBe(12);
  });

  it("worked input vector is token + segment + position = [3, 3, 2, 4]", () => {
    const sum = [2, 0, 1, 3].map((t, i) => t + [1, 1, 0, 0][i] + [0, 2, 1, 1][i]);
    expect(sum).toEqual([3, 3, 2, 4]);
    expect(values.x).toEqual(sum);
    expect(values.s.x).toBe("[3, 3, 2, 4]");
  });

  it("toy sentence: six tokens, last swapped for [MASK]; 36 reads in the full grid; mask row at index 5", () => {
    expect(values.n).toBe(6);
    expect(values.pairs).toBe(36);
    expect(values.maskAt).toBe(5);
    expect(values.fam.headRow).toBe(5);
    expect(values.fam.kind).toBe("bert");
    expect(values.fam.words).toEqual(FAM_WORDS);
    expect(values.toyWidth).toBe(4);
    expect(values.famVocab).toBe(7);
    expect(values.fam.tokens).toEqual(TOKENS);
    expect(values.s.sentence).toBe("the cat sat on the [MASK]");
  });

  it("toy forward pass matches the recomputation: weights, output row, logits, probabilities, best word", () => {
    expect(values.fam.att.weights).toHaveLength(6);
    values.fam.att.weights.forEach((row, i) => {
      expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      row.forEach((w, j) => expect(w).toBeCloseTo(toy.W[i][j], 12));
    });
    toy.h.forEach((x, k) => expect(values.fam.hidden[k]).toBeCloseTo(x, 12));
    toy.logits.forEach((x, i) => expect(values.fam.logits[i]).toBeCloseTo(x, 12));
    toy.probs.forEach((x, i) => expect(values.fam.probs[i]).toBeCloseTo(x, 12));
    expect(values.fam.best).toBe(toy.best);
    expect(values.fam.best).toBe("mat");
    expect(values.bestLogit).toBeCloseTo(Math.max(...toy.logits), 12);
    expect(values.pBest).toBeCloseTo(Math.max(...toy.probs), 12);
  });

  it("printed toy numbers are the 4-dp strings of the recomputed values", () => {
    expect(values.f.bestLogit).toBe("2.2716");
    expect(values.f.pBest).toBe("0.3597");
    expect(values.s.maskWeights).toBe(vecFix4(toy.W[5]));
    expect(values.s.maskWeights).toBe("[0.1629, 0.1308, 0.1571, 0.1464, 0.1153, 0.2875]");
    expect(values.s.hidden).toBe(vecFix4(toy.h));
    expect(values.s.hidden).toBe("[0.3902, 0.4240, 0.4358, 1.2022]");
  });

  it("values.f holds plain integers and 4-decimal strings only; no value prints 0.0000 or a missing mark", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?(\d+|\d+\.\d{4})$/);
    for (const s of strings) if (/\./.test(s)) expect(Number.isInteger(Number(s))).toBe(false);
    expect(strings).not.toContain("0.0000");
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|∞|—/);
  });

  it("compute input 1024 and 8; options 8, 128, 1024, 8192; 128 (1024 / 8) at index 1", () => {
    expect(compute.input).toEqual({ width: 1024, heads: 8 });
    expect(compute.options).toEqual([8, 1024 / 8, 1024, 1024 * 8]);
    const at4 = compute.options.map((n) => fix4(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "128.0000")).toHaveLength(1);
    expect(subject.check[2].answer).toBe(1);
    expect(compute.options[subject.check[2].answer]).toBe(compute.input.width / compute.input.heads);
  });

  it("alt values: width 1024, heads 8, head width 128, product 8192 (width times heads, not plus)", () => {
    expect(values.alt).toEqual({ width: 1024, heads: 8, headWidth: 128, product: 8192 });
    expect(values.alt.product).toBe(compute.input.width * compute.input.heads);
    expect(values.alt.product).not.toBe(compute.input.width + compute.input.heads);
  });

  it("compute labels are plain words and cover exactly the input keys", () => {
    expect(validateCompute(compute, "u5-2-1")).toEqual([]);
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    for (const v of Object.values(compute.labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("check: five questions, one compute at index 2, answers [2, 3, 1, 0, 2], four options and four why each", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, true, false, false]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 3, 1, 0, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("option-length rule (correct at most 1.25 times the mean of the other three) holds for check 1, 2, 4 and 5", () => {
    for (const i of [0, 1, 3, 4]) expect(optionRatio(subject.check[i], i), `check ${i + 1}`).toBeLessThanOrEqual(1.25);
  });

  it("compute check 3: correct option 'The width divided by the heads' (index 1) is not a length tell", () => {
    expect(subject.check[2].options[1]).toBe("The width divided by the heads");
    expect(subject.check[2].answer).toBe(1);
    expect(optionRatio(subject.check[2], 2)).toBeLessThanOrEqual(1.25);
  });

  it("workItOut: calc kind, nine steps; seeIt: six captions, one per FamilyFlow stage", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(9);
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("no exam and no trainer: Exam and Practise tabs stay out", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("every string field fills with no leftover braces, undefined or NaN", () => {
    expect(texts(subject).length).toBeGreaterThan(60);
    // TeX group braces (E_{\text{token}}) are not placeholders: only display maths drops the }} check.
    for (const t of filled) expect(t.filled, t.path).not.toMatch(t.display ? /\{\{|undefined|NaN/ : /\{\{|\}\}|undefined|NaN/);
  });

  it("check questions fill: compute with its input; a missing input throws", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
    });
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value for \{\{input\.width\}\}/);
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
    expect(maths).toBeGreaterThanOrEqual(6);
  });

  it("no visible string keeps a stray dollar sign or raw TeX outside its maths", () => {
    for (const t of visible) {
      const plain = t.filled.replace(/\$[^$]*\$/g, "");
      expect(plain, t.path).not.toMatch(/\$/);
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });
});

describe("forbidden wording and sources", () => {
  it("no authored or bound string names class slides, lectures, class materials or the sample exam", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    for (const t of visible) {
      expect(t.filled, t.path).not.toMatch(SLIDE_REF);
      expect(t.filled, t.path).not.toMatch(EXAM_REF);
    }
  });

  it("facts carry value and cite; no cite appears in any visible string", () => {
    for (const [key, f] of Object.entries(values.facts)) {
      expect(f.value, key).toBeDefined();
      expect(typeof f.cite, key).toBe("string");
      expect(f.cite.length, key).toBeGreaterThan(0);
      expect(joined, `${key} cite`).not.toContain(f.cite);
    }
    expect(joined).not.toMatch(/arXiv|1810\.04805|Devlin/);
  });

  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(readFileSync(join(process.cwd(), "app/src/subjects/u5-2-1.js"), "utf8")).not.toMatch(/units\/u5\/text/);
  });

  it("registry loads { subject, bind } for u5-2-1 and wires its lazy intuition and see figures", async () => {
    await expectRegistryWired("u5-2-1");
  });
});

// R38: typed numbers in the prose match the bound values at the printed digits.
describe("typed-literal guard (R38)", () => {
  const TYPED_PROSE = [
    "BERT-base has 12 layers, width 768 and 12 attention heads, so each head has width 64.",
    "Counting attention, feed-forward and word embeddings gives 108,375,552 numbers.",
    "That count leaves out biases, norm weights, the position and segment tables and the pooler. The published size is about 110 million.",
    "BERT-large has 24 layers, width 1024 and 16 heads, about 340 million.",
    "Masked language modelling hides about 15% of tokens and predicts them",
    "The BERT paper searched a small range of learning rates and 2 to 4 epochs.",
    "Input is at most 512 tokens.",
    "Base is 12 layers, 768 wide, 12 heads, about 110 million. Large is 24, 1024, 16, about 340 million. Do not swap them.",
    "The 512-token limit is real.",
    "In its paper, it scores higher on the same benchmarks.",
    "DistilBERT is a smaller, faster model distilled from BERT;",
  ];

  it("each typed fragment is printed as written", () => {
    for (const frag of TYPED_PROSE) expect(joined.includes(frag), frag).toBe(true);
  });

  it("typed numbers equal the bound values they stand for", () => {
    expect(subject.data.base).toEqual({ layers: 12, dModel: 768, heads: 12, dff: 3072, vocab: 30522 });
    expect(subject.data.large).toEqual({ layers: 24, dModel: 1024, heads: 16 });
    expect(values.c.total).toBe("108,375,552");
    expect(values.publishedMillions.base).toBe(110);
    expect(values.publishedMillions.large).toBe(340);
    expect(subject.data.facts.maskShare.value * 100).toBe(15);
    expect(subject.data.facts.maxTokens.value).toBe(512);
    expect(subject.data.maxTokens).toBe(512);
  });

  it("learning-rate and epoch search match BERT appendix A.3 (2e-5 to 5e-5, 2 to 4 epochs)", () => {
    expect(subject.data.facts.learningRateSearch.value).toEqual([2e-5, 5e-5]);
    expect(subject.data.facts.epochsSearch.value).toEqual([2, 4]);
    expect(subject.data.facts.learningRateSearch.cite).toMatch(/appendix A\.3/);
  });

  it("old wrong wordings are gone and the reworded claims are present", () => {
    expect(joined).not.toMatch(/typical setup is a learning rate near 2e-5/);
    expect(joined).not.toMatch(/It scores higher on the same benchmarks\./);
    expect(joined).not.toMatch(/DistilBERT is a smaller, faster copy/);
    expect(joined).toContain("In its paper, it scores higher on the same benchmarks.");
    expect(joined).toContain("DistilBERT is a smaller, faster model distilled from BERT;");
  });

  it("Work it out prints the bound numbers at the digits shown", () => {
    const all = subject.workItOut.steps.map((s) => fill(s.calc, values)).join("\n");
    for (const frag of [
      "token row: [2, 0, 1, 3]",
      "segment row: [1, 1, 0, 0]",
      "position row: [0, 2, 1, 1]",
      "2 + 1 + 0 = 3",
      "0 + 1 + 2 = 3",
      "1 + 0 + 1 = 2",
      "3 + 0 + 1 = 4",
      "input vector $x_i$ = [3, 3, 2, 4]",
      "Full grid: 6 × 6 = 36 reads, so no cell is blocked.",
      "values from the toy run: attention weights of token 6 = [0.1629, 0.1308, 0.1571, 0.1464, 0.1153, 0.2875]",
      "values from the toy run: output row $h_i$ = [0.3902, 0.4240, 0.4358, 1.2022]",
      "$x_1$ = [0.5000, 1.0000, 0.0000, 1.0000]",
      "$x_6$ = [-0.5589, 0.6837, 0.4500, 1.3988], the [MASK] row",
      "score for token 1: $x_6 \\cdot x_1$ / √4 = 1.8030 / 2 = 0.9015",
      "largest score: mat = 2.2716",
      "mat: 0.3597",
      "$d_{\\mathrm{head} }$ = 768 / 12 = 64",
      "attention: 4·768·768 = 2,359,296",
      "feed-forward: 2·768·3072 = 4,718,592",
      "one layer: 2,359,296 + 4,718,592 = 7,077,888",
      "12 layers: 12·7,077,888 = 84,934,656",
      "word embeddings: 30,522·768 = 23,440,896",
      "counted total: 84,934,656 + 23,440,896 = 108,375,552",
      "published size, about 110 million",
    ]) {
      expect(all.includes(frag), frag).toBe(true);
    }
  });

  it("See-it captions print the bound numbers", () => {
    const see = subject.seeIt.steps.map((s) => fill(s.caption, values));
    expect(see[0]).toBe("Each of the 6 tokens becomes a row of 4 numbers, and the last token is swapped for the [MASK] row.");
    expect(see[1]).toBe("Add the position row to each token row; the shape stays 6 by 4.");
    expect(see[2]).toBe("Every token reads every token, giving a 6 by 6 grid of weights; the [MASK] row weights are [0.1629, 0.1308, 0.1571, 0.1464, 0.1153, 0.2875].");
    expect(see[3]).toBe("Take the [MASK] row of the attention output: h = [0.3902, 0.4240, 0.4358, 1.2022].");
    expect(see[4]).toBe("Dot h with each of the 7 word vectors; the largest score is mat at 2.2716.");
    expect(see[5]).toBe("Softmax turns the scores into probabilities; in this toy the highest is mat at 0.3597.");
  });

  it("the compute why names the worked division 1024 / 8 = 128", () => {
    expect(fill(subject.check[2].why[1], { ...values, input: compute.input })).toBe("Correct: the width is split evenly across the heads, 1024 / 8 = 128.");
  });

  it("every decimal typed in visible prose is a printed bound value or a theory number", () => {
    const rowNumbers = values.s.rows.join(" ").match(/-?\d+\.\d+/g).map((x) => x.replace("-", ""));
    const known = new Set(["0.1629", "0.1308", "0.1571", "0.1464", "0.1153", "0.2875", "0.3902", "0.4240", "0.4358", "1.2022", "2.2716", "0.3597", "0.15", values.s.dot1, values.s.score1, ...rowNumbers]);
    const found = new Set();
    for (const t of visible) {
      const bare = t.filled.replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d+\.\d+/g)) found.add(m[0]);
    }
    expect([...found].filter((x) => !known.has(x))).toEqual([]);
  });
});

describe("Unit 5 extras", () => {
  // Rule: a counted total and a published size may not share a sentence. Size now puts them in separate items and sentences.
  it("theory Size: the counted total and the published size never share a sentence (u5-2-1.js theory 'Size')", () => {
    const bad = visible.flatMap((t) => sentencesOf(t.filled).filter((s) => /108,375,552/.test(s) && /published|about 110 million/.test(s)));
    expect(bad).toEqual([]);
  });

  it("counted and published figures never share a Work it out calc block line", () => {
    for (const s of subject.workItOut.steps) {
      const lines = fill(s.calc, values).split("\n");
      for (const line of lines) expect(/108,375,552/.test(line) && /published/.test(line), line).toBe(false);
    }
  });

  it("the learned-parameter count is never called attention weights", () => {
    for (const t of visible) {
      if (/108,375,552|2,359,296|7,077,888|84,934,656/.test(t.filled)) expect(t.filled, t.path).not.toMatch(/attention weights/);
    }
  });

  it("toy honesty: no sentence about the toy says it learned, trained or understands; the only other hits are reviewed", () => {
    const toySentences = visibleText.flatMap((s) => sentencesOf(s)).filter((s) => /\btoy\b/i.test(s));
    expect(toySentences.length).toBeGreaterThan(2);
    for (const s of toySentences) {
      if (/\bnot\b/i.test(s)) continue; // negated mention allowed
      expect(s, s).not.toMatch(/\b(learned|trained|understands?)\b/i);
    }
  });

  it("no e-notation in visible prose (no e- / e+ rule); the learning-rate range is not printed in theory (u5-2-1.js theory 'Fine-tuning', points[3])", () => {
    expect(visibleText.filter((s) => /\b\d+(\.\d+)?e[-+]\d+\b/.test(s))).toEqual([]);
  });

  it("no printed toy weight is 0.0000 or below 0.1 in the mask row", () => {
    for (const w of values.fam.att.weights[5]) expect(w).toBeGreaterThan(0.1);
    expect(values.s.maskWeights).not.toMatch(/0\.0000/); // the toy input rows may hold a 0.0000 entry; weights may not
  });

  it("thousands strings: body, embeddings, vocab", () => {
    expect(values.c.body).toBe("84,934,656");
    expect(values.c.emb).toBe("23,440,896");
    expect(values.c.vocab).toBe("30,522");
  });
});

describe("check questions", () => {
  it("Q1 correct (2): word, segment and position rows; the worked sum is printed in the why", () => {
    const q = subject.check[0];
    expect(q.options[q.answer]).toBe("The word row, the segment row and the position row");
    expect(fill(q.why[2], values)).toContain("as in the worked sum [2, 0, 1, 3] + [1, 1, 0, 0] + [0, 2, 1, 1] = [3, 3, 2, 4].");
  });

  it("Q2 correct (3): tagging reads each token vector", () => {
    const q = subject.check[1];
    expect(q.options[q.answer]).toBe("The vector of every token, one label per word");
  });

  it("Q4 correct (0): BERT is trained to fill blanks; the 512-token distractor is a wrong reason", () => {
    const q = subject.check[3];
    expect(q.options[q.answer]).toBe("It was trained to fill blanks, not to continue a text");
    expect(fill(q.options[3], values)).toBe("Its limit of 512 tokens is shorter than one sentence");
  });

  it("Q5 correct (2): RoBERTa keeps the encoder and changes the training recipe", () => {
    const q = subject.check[4];
    expect(q.options[q.answer]).toBe("It keeps BERT's encoder and changes the training recipe");
  });

  // Pairing: why[j] must answer options[j]. Each pin is a word only that option's why carries.
  // Swapping two why entries moves the word, so the test fails.
  it("each why[j] answers options[j]: distinct words per option, and Correct or Not correct by key", () => {
    const pins = [
      [0, ["[CLS]", "mask row", "segment says", "layer"]],
      [1, ["[CLS] vector", "[MASK]", "pointers", "each token"]],
      [2, ["how many heads", "split evenly", "whole model width", "multiplies instead of dividing"]],
      [3, ["fill hidden words", "left-only mask", "Class labels", "512 tokens"]],
      [4, ["encoder like BERT", "same self-attention encoder", "trained on more data", "drops the next-sentence task"]],
    ];
    for (const [i, words] of pins) {
      const q = subject.check[i];
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const why = q.why.map((w) => fill(w, vals));
      words.forEach((word, j) => expect(why[j], `check ${i + 1} why[${j}]`).toContain(word));
      why.forEach((w, j) => expect(w.startsWith(j === q.answer ? "Correct:" : "Not correct:"), `check ${i + 1} why[${j}] key`).toBe(true));
    }
  });

  it("keyed option text is pinned per question (Q1, Q2, Q4, Q5; Q3 is pinned by its index and why)", () => {
    expect(subject.check[0].options[subject.check[0].answer]).toBe("The word row, the segment row and the position row");
    expect(subject.check[1].options[subject.check[1].answer]).toBe("The vector of every token, one label per word");
    expect(subject.check[3].options[subject.check[3].answer]).toBe("It was trained to fill blanks, not to continue a text");
    expect(subject.check[4].options[subject.check[4].answer]).toBe("It keeps BERT's encoder and changes the training recipe");
  });

  it("options within each question are distinct once filled", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(new Set(q.options.map((o) => fill(o, vals))).size, `check ${i}`).toBe(4);
    });
  });
});

describe("theory, pitfalls and intuition", () => {
  it("theory labels in order; every point at most 60 words; every formula has In words", () => {
    expect(subject.theory.map((t) => t.label)).toEqual(["Encoder-only", "Input format", "Two pretraining tasks", "Fine-tuning", "Size", "Limits", "RoBERTa and other variants"]);
    for (const t of subject.theory) {
      for (const p of t.points) expect(p.trim().split(/\s+/).length, p).toBeLessThanOrEqual(60);
      if (t.formula) expect(t.inWords, t.label).toBeTruthy();
    }
  });

  it("intuition text is at most 80 words excluding inline maths and states the bound head split and counts", () => {
    const t = fill(subject.intuition.text, values);
    expect(t.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).length).toBeLessThanOrEqual(80);
    expect(t).toContain("12 heads leave 64 numbers each");
    expect(t).toContain("stay 2,359,296 for any head count");
    expect(t).toContain("the [MASK] row reads 6 of them, and the grid holds 36 reads in all.");
  });
});
