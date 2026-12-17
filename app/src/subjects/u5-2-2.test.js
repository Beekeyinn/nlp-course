// 5.2.2 GPT: bind values (re-derived here), content rules, typed-literal guard (R38, R40), Unit 5 extras. No exam, no Practise.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { FAM_VEC, FAM_WORDS, LM_CORPUS } from "../../../js/core/lm.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u5/text/u5-2-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { expectRegistryWired } from "../test/wiring.js";
import { isDisplayKey, rawLeaves, texts } from "../test/subjectContract.js";
import { bind } from "./u5-2-2.js";

const bound = bind(subject);
const { values, compute } = bound;
const f = values.f;
// Every string, compute question (check index 3) filled with its input. A failed fill is kept as error, not thrown,
// so the "every string fills" test names the path.
const filled = texts(subject).map((t) => {
  const vals = /^s\.check\.3\./.test(t.path) ? { ...values, input: compute.input } : values;
  const base = { path: t.path, key: t.key, display: isDisplayKey(t.key), error: null };
  try {
    return { ...base, filled: fill(t.s, vals) };
  } catch (e) {
    return { ...base, filled: t.s, error: e.message };
  }
});
const visible = filled.filter((t) => !t.display);
const joined = visible.map((t) => t.filled).join("\n");
// Sentence = text up to . ! ? or a line break; a semicolon joins clauses inside one sentence.
const sentencesOf = (s) =>
  s
    .split(/(?<=[.!?])\s+|\n/)
    .map((x) => x.trim())
    .filter(Boolean);
const fix4 = (x) => x.toFixed(4);
const r4 = (x) => Number(x.toFixed(4));
const sum = (v) => v.reduce((a, b) => a + b, 0);
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const softmax = (z) => {
  const m = Math.max(...z);
  const e = z.map((x) => Math.exp(x - m));
  const s = sum(e);
  return e.map((x) => x / s);
};
// Option length of check question i as the page shows it: compute questions show their numbers, others their filled text.
const shownOptions = (q, i) => (q.compute ? compute.options.map((n) => fix4(n)) : q.options.map((o) => fill(o, values)));
const optionRatio = (q, i) => {
  const len = shownOptions(q, i).map((s) => s.length);
  const others = len.filter((_, j) => j !== q.answer);
  return len[q.answer] / (sum(others) / others.length);
};

// Bigram toy recounted here from the corpus strings, add-0.1 smoothing (not js/core/lm.js).
const K = 0.1;
const SENTS = LM_CORPUS.map((s) => ["<s>", ...s.split(" ")]);
const VOCAB = [...new Set(LM_CORPUS.flatMap((s) => s.split(" ")))];
const V = VOCAB.length;
const uni = (a) => SENTS.reduce((t, s) => t + s.slice(0, -1).filter((w) => w === a).length, 0);
const bi = (a, b) => SENTS.reduce((t, s) => t + s.slice(0, -1).filter((w, i) => w === a && s[i + 1] === b).length, 0);
const pBi = (a, b) => (bi(a, b) + K) / (uni(a) + K * V);
const topAfter = (a) => VOCAB.reduce((b, w) => (pBi(a, w) > pBi(a, b) ? w : b));

// Illustrative next-word distribution, from the text data.
const { context, probs: NEXT } = subject.data.nextToken;
const P = NEXT.map(([, p]) => p);
// Softmax of ln p over temperature T, recomputed: p^(1/T) normalised.
const tempP = (T) => {
  const e = P.map((p) => p ** (1 / T));
  const s = sum(e);
  return e.map((x) => x / s);
};

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined, c: undefined, s: undefined });
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("chain rule over the bigram toy: probabilities recounted from the corpus, rounded to 4 dp", () => {
    const expP = ["the", "cat", "sat", "on"].map((w, i) => r4(pBi(i ? ["the", "cat", "sat", "on"][i - 1] : "<s>", w)));
    expect(expP).toEqual([0.7798, 0.1903, 0.2386, 0.6029]);
    expect(values.chain.map((c) => c.p)).toEqual(expP);
    expect(values.chain.map((c) => c.word)).toEqual(["the", "cat", "sat", "on"]);
    expect(values.chain.map((c) => c.left)).toEqual(["start", "the", "cat", "sat"]);
    values.chain.forEach((c, i) => expect(f.chain[i].p, `p ${i}`).toBe(fix4(expP[i])));
  });

  it("losses from the printed probabilities, their sum 3.8469, their mean over 4 words 0.9617, and the product 0.0213", () => {
    const losses = [0.7798, 0.1903, 0.2386, 0.6029].map((p) => r4(-Math.log(p)));
    expect(losses).toEqual([0.2487, 1.6592, 1.433, 0.506]);
    values.chain.forEach((c, i) => expect(f.chain[i].loss, `loss ${i}`).toBe(fix4(losses[i])));
    expect(r4(sum(losses))).toBe(3.8469);
    expect(f.chainLossSum).toBe("3.8469");
    expect(values.chainCount).toBe(4);
    expect(f.chainLossMean).toBe("0.9617");
    expect(f.chainProduct).toBe("0.0213");
    expect(r4([0.7798, 0.1903, 0.2386, 0.6029].reduce((t, p) => t * p, 1))).toBe(0.0213);
  });

  it("greedy loop from the: cat, sat, on, the, then cat again (the run repeats)", () => {
    const path = [];
    let cur = "the";
    for (let i = 0; i < 4; i++) {
      const w = topAfter(cur);
      path.push([cur, w, r4(pBi(cur, w))]);
      cur = w;
    }
    expect(path).toEqual([
      ["the", "cat", 0.1903],
      ["cat", "sat", 0.2386],
      ["sat", "on", 0.6029],
      ["on", "the", 0.4559],
    ]);
    expect(topAfter(cur)).toBe("cat");
    expect(values.greedy.map((g) => [g.from, g.word])).toEqual(path.map(([a, b]) => [a, b]));
    expect(values.greedySentence).toBe("the cat sat on the");
    expect(values.greedyEnd).toBe("the");
    expect(values.greedyNext).toBe("cat");
    expect(f.greedy.map((g) => g.p)).toEqual(path.map(([, , p]) => fix4(p)));
  });

  it("illustrative distribution: create 0.62, its loss 0.4780; analyze 0.04, its loss 3.2189; top word create", () => {
    expect(NEXT.map(([w]) => w)).toEqual(["create", "generate", "produce", "analyze", "other"]);
    expect(sum(P).toFixed(2)).toBe("1.00");
    expect(context).toBe("Generative AI can");
    expect(values.topWord).toBe("create");
    expect(f.topP).toBe("0.6200");
    expect(f.p.create).toBe("0.6200");
    expect(f.loss.create).toBe(fix4(-Math.log(0.62)));
    expect(f.loss.create).toBe("0.4780");
    expect(f.loss.analyze).toBe(fix4(-Math.log(0.04)));
    expect(f.loss.analyze).toBe("3.2189");
  });

  it("temperature: the slider's range (0.5 to 2) prints the recomputed distributions; T = 0.5 and 2 match the text", () => {
    expect(tempP(0.5).map(fix4)).toEqual(["0.8756", "0.0911", "0.0276", "0.0036", "0.0021"]);
    expect(tempP(2).map(fix4)).toEqual(["0.4060", "0.2306", "0.1710", "0.1031", "0.0893"]);
    expect(tempP(1).map(fix4)).toEqual(["0.6200", "0.2000", "0.1100", "0.0400", "0.0300"]);
    expect(values.tempStart).toBe(1);
  });

  it("GPT-2 small counted by the core formula: 123,532,032; the closed forms agree", () => {
    const d = 768;
    const attn = 4 * d * d;
    const ff = 2 * d * 3072;
    const perLayer = attn + ff;
    const body = 12 * perLayer;
    const emb = 50257 * d;
    const total = body + emb;
    expect(attn).toBe(2359296);
    expect(ff).toBe(4718592);
    expect(perLayer).toBe(7077888);
    expect(body).toBe(84934656);
    expect(emb).toBe(38597376);
    expect(total).toBe(123532032);
    expect(values.gpt2.total).toBe(total);
    expect(values.gpt2.attn).toBe(attn);
    expect(values.gpt2.ff).toBe(ff);
    expect(values.gpt2.perLayer).toBe(perLayer);
    expect(values.gpt2.body).toBe(body);
    expect(values.gpt2.emb).toBe(emb);
    expect(values.c.gpt2Total).toBe("123,532,032");
    expect(values.c.gpt2Attn).toBe("2,359,296");
    expect(values.c.gpt2Ff).toBe("4,718,592");
    expect(values.c.gpt2PerLayer).toBe("7,077,888");
    expect(values.c.gpt2Body).toBe("84,934,656");
    expect(values.c.gpt2Emb).toBe("38,597,376");
    expect(values.c.gpt2Vocab).toBe("50,257");
    expect(values.s.gpt2TotalM).toBe("123.5");
  });

  it("published and recounted sizes come from the facts: model card 124 million, GPT-3 175 billion", () => {
    expect(values.facts.gpt2Published.value).toBe(124e6);
    expect(values.s.gpt2PubM).toBe("124");
    expect(values.facts.gpt3Params.value).toBe(175e9);
    expect(values.s.gpt3B).toBe("175");
    expect(values.facts.bertMaskShare.value).toBe(0.15);
  });

  it("compute input p = 0.3; options 0.3, -log10 0.3, 0.7, -ln 0.3; the correct -ln 0.3 appears once, at index 3", () => {
    expect(compute.input).toEqual({ p: 0.3 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const expected = [0.3, -Math.log10(0.3), 0.7, -Math.log(0.3)];
    expect(compute.options.map(fix4)).toEqual(expected.map(fix4));
    expect(compute.options.map(fix4)).toEqual(["0.3000", "0.5229", "0.7000", "1.2040"]);
    expect(new Set(compute.options.map(fix4)).size).toBe(4);
    const right = -Math.log(compute.input.p);
    expect(compute.options.filter((n) => fix4(n) === fix4(right))).toHaveLength(1);
    expect(compute.options.findIndex((n) => fix4(n) === fix4(right))).toBe(subject.check[3].answer);
    expect(subject.check[3].answer).toBe(3);
  });

  it("compute labels are plain words and cover exactly the input keys; no validation errors", () => {
    expect(validateCompute(compute, "u5-2-2")).toEqual([]);
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    for (const v of Object.values(compute.labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });

  it("check Q2 three-factor combinations match the recomputation: product 0.0354, sum 1.2087, min 0.1903, mean 0.4029", () => {
    const first3 = [0.7798, 0.1903, 0.2386];
    expect(f.q2.product).toBe(fix4(first3.reduce((t, p) => t * p, 1)));
    expect(f.q2.product).toBe("0.0354");
    expect(f.q2.sum).toBe(fix4(sum(first3)));
    expect(f.q2.sum).toBe("1.2087");
    expect(f.q2.min).toBe("0.1903");
    expect(f.q2.mean).toBe(fix4(sum(first3) / 3));
    expect(f.q2.mean).toBe("0.4029");
  });

  it("alt compute values for the distractor text: 1 - p = 0.7, log10 at 0.3 = 0.5229", () => {
    expect(values.alt.p).toBe(0.3);
    expect(values.alt.right).toBeCloseTo(-Math.log(0.3), 12);
    expect(values.alt.log10).toBeCloseTo(-Math.log10(0.3), 12);
    expect(values.alt.oneMinus).toBeCloseTo(0.7, 12);
    expect(f.alt.right).toBe("1.2040");
    expect(f.alt.log10).toBe("0.5229");
    expect(f.alt.oneMinus).toBe("0.7000");
  });
});

describe("See-it toy: hand-set GPT forward pass recomputed here", () => {
  const TOK = ["the", "cat", "sat", "on", "the"];
  const D = 4;
  const posRow = (p) =>
    Array.from({ length: D }, (_, k) => {
      const a = p / 10000 ** ((2 * Math.floor(k / 2)) / D);
      return k % 2 === 0 ? Math.sin(a) : Math.cos(a);
    });
  const X = TOK.map((w) => FAM_VEC[w]);
  const Xp = X.map((r, p) => r.map((x, k) => x + posRow(p)[k]));
  const W = Xp.map((q, i) => softmax(Xp.map((k, j) => (j <= i ? dot(q, k) / Math.sqrt(D) : -Infinity))));
  const O = W.map((row) => Array.from({ length: D }, (_, k) => row.reduce((t, w, j) => t + w * Xp[j][k], 0)));
  const h = O[TOK.length - 1];
  const logits = FAM_WORDS.map((w) => dot(h, FAM_VEC[w]));
  const probs = softmax(logits);
  const best = FAM_WORDS[probs.indexOf(Math.max(...probs))];

  it("fam tokens: the cat sat on the; 5 tokens, width 4, 7 words, best mat at 0.4373", () => {
    expect(subject.data.examples.fam.tokens).toEqual(TOK);
    expect(values.fam.tokens).toEqual(TOK);
    expect(values.famN).toBe(5);
    expect(values.famN1).toBe(6);
    expect(values.famDim).toBe(4);
    expect(values.famV).toBe(7);
    expect(values.fam.kind).toBe("gpt");
    expect(values.fam.best).toBe(best);
    expect(best).toBe("mat");
    expect(values.famBestP).toBeCloseTo(Math.max(...probs), 12);
    expect(f.famBestP).toBe(fix4(Math.max(...probs)));
    expect(f.famBestP).toBe("0.4373");
  });

  it("causal weights, output row, logits and probabilities match the recomputation; blocked cells are exactly 0", () => {
    W.forEach((row, i) => row.forEach((w, j) => expect(values.fam.att.weights[i][j], `w ${i}${j}`).toBeCloseTo(w, 12)));
    h.forEach((x, k) => expect(values.fam.hidden[k]).toBeCloseTo(x, 12));
    logits.forEach((x, i) => expect(values.fam.logits[i]).toBeCloseTo(x, 12));
    probs.forEach((x, i) => expect(values.fam.probs[i]).toBeCloseTo(x, 12));
    expect(values.fam.att.weights[0][1]).toBe(0);
  });

  it("the See-it captions carry the bound numbers and name the toy", () => {
    const cap = subject.seeIt.steps.map((s) => fill(s.caption, values));
    expect(subject.seeIt.steps).toHaveLength(8);
    expect(cap[0]).toBe("Look up the toy vector of each of the 5 tokens, giving X of size 5×4.");
    expect(cap[5]).toBe("Softmax turns the 7 logits into probabilities; the highest is mat at 0.4373 in this hand-set toy.");
    expect(cap[6]).toBe("Pick the highest-probability word, mat, and append it to the tokens.");
    expect(cap[7]).toBe("The text is now 6 tokens long and goes through the same stack again for the next word.");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("check: five questions, one compute at index 3, answers [2, 0, 1, 3, 2], four options and four why each", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, true, false]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 1, 3, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("option-length rule (correct at most 1.25 times the mean of the other three) holds for every check question", () => {
    subject.check.forEach((q, i) => expect(optionRatio(q, i), `check ${i + 1}`).toBeLessThanOrEqual(1.25));
  });

  // Keyed text per question, pinned exactly (Q2 filled with its bound product).
  it("keyed option text is pinned per question: the answer index points at this text", () => {
    const keyed = subject.check.map((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      return fill(q.options[q.answer], vals);
    });
    expect(keyed).toEqual([
      "A causal mask that blocks every position to its right",
      "0.0354, the three multiplied",
      "Each word is picked from earlier words, which must exist first",
      "The negative natural log of the probability",
      "It continues the text with likely next words, answer or not",
    ]);
  });

  // Pairing: why[j] must answer options[j]. Each pin is a word only that option's why carries.
  // Swapping two why entries moves the word, so the test fails (Q4 included).
  it("each why[j] answers options[j]: distinct words per option, and Correct or Not correct by key", () => {
    const pins = [
      [0, ["full grid", "[MASK] token", "right of the diagonal", "dropping one word"]],
      [1, ["multiplies one next-word chance", "adding gives", "the smallest factor", "describes a typical word"]],
      [2, ["causal mask stays on", "until each one has been picked", "KV cache", "the same network writes the reply"]],
      [3, ["not its loss", "negated log to base ten", "one minus the probability", "costs more"]],
      [4, ["Following a request", "no refusal step", "Instruction tuning and alignment", "retrieval and tools"]],
    ];
    for (const [i, words] of pins) {
      const q = subject.check[i];
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const why = q.why.map((w) => fill(w, vals));
      words.forEach((word, j) => expect(why[j], `check ${i + 1} why[${j}]`).toContain(word));
      why.forEach((w, j) => expect(w.startsWith(j === q.answer ? "Correct:" : "Not correct:"), `check ${i + 1} why[${j}] key`).toBe(true));
    }
  });

  it("the correct option is never a hedge word: none of the keyed options contains 'may', 'might' or 'could'", () => {
    subject.check.forEach((q, i) => {
      expect(shownOptions(q, i)[q.answer], `check ${i + 1}`).not.toMatch(/\b(may|might|could)\b/i);
    });
  });

  it("workItOut: calc kind, eight steps; seeIt: eight captions, one per stage", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(8);
    expect(subject.seeIt.steps).toHaveLength(8);
  });

  it("no exam and no trainer: Exam and Practise tabs stay out", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });

  it("every string field fills with no leftover braces, undefined or NaN", () => {
    expect(texts(subject).length).toBeGreaterThan(60);
    expect(filled.filter((t) => t.error).map((t) => `${t.path}: ${t.error}`)).toEqual([]);
    for (const t of filled) expect(t.filled, t.path).not.toMatch(t.display ? /\{\{|undefined|NaN/ : /\{\{|\}\}|undefined|NaN/);
  });

  it("check questions fill: compute with its input; a missing input throws", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
    });
    expect(() => fill(subject.check[3].q, values)).toThrow(/missing value for \{\{input\.p\}\}/);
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
    expect(maths).toBeGreaterThanOrEqual(10);
  });

  it("no visible string keeps a stray dollar sign or raw TeX outside its maths", () => {
    for (const t of visible) {
      const plain = t.filled.replace(/\$[^$]*\$/g, "");
      expect(plain, t.path).not.toMatch(/\$/);
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });

  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(readFileSync(join(process.cwd(), "app/src/subjects/u5-2-2.js"), "utf8")).not.toMatch(/units\/u5\/text/);
  });

  it("registry loads { subject, bind } for u5-2-2 and wires its lazy intuition and see figures", async () => {
    await expectRegistryWired("u5-2-2");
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
    for (const [key, fact] of Object.entries(values.facts)) {
      expect(fact.value, key).toBeDefined();
      expect(typeof fact.cite, key).toBe("string");
      expect(fact.cite.length, key).toBeGreaterThan(0);
      expect(joined, `${key} cite`).not.toContain(fact.cite);
    }
    expect(joined).not.toMatch(/arXiv|2005\.14165|Brown et al|Hugging Face|model card for gpt2/i);
  });

  it("the 124 million figure is labelled 'model card', never 'published'", () => {
    const sents = visible.flatMap((t) => sentencesOf(t.filled));
    const hits = sents.filter((s) => /124 million/.test(s));
    expect(hits.length).toBeGreaterThan(0);
    for (const s of hits) {
      expect(s, s).not.toMatch(/published/i);
      expect(s, s).toMatch(/model card/i);
    }
  });
});

// R38: typed numbers in the prose match the bound values at the digits they print.
describe("typed-literal guard (R38)", () => {
  const TYPED_PROSE = [
    "In an illustrative distribution, create has probability 62% after Generative AI can.", // l35
    "If the true word is create the loss is -ln 0.62 = 0.4780; if it is analyze (4%), -ln 0.04 = 3.2189.", // l36
    "A probability of 0.62 gives loss 0.4780; 0.04 gives 3.2189. Do not use the raw probability as the loss.", // l41
    "The formula on this page counts 123.5 million parameters for GPT-2 small. Its model card lists about 124 million.", // l61
    "GPT-3 (2020) has 175 billion.", // l62
    "BERT reads both sides and learns from about 15% of positions; GPT reads the left side and learns from every position.", // l72
  ];

  it("each typed fragment is printed as written, built from the bound values", () => {
    expect(`${Math.round(P[0] * 100)}%`).toBe("62%");
    expect(`${Math.round(P[3] * 100)}%`).toBe("4%");
    expect(P[0].toFixed(2)).toBe("0.62");
    expect(P[3].toFixed(2)).toBe("0.04");
    expect(`${(values.gpt2.total / 1e6).toFixed(1)} million`).toBe("123.5 million");
    expect(`about ${values.s.gpt2PubM} million`).toBe("about 124 million");
    expect(`${values.s.gpt3B} billion`).toBe("175 billion");
    expect(`${Math.round(subject.data.facts.bertMaskShare.value * 100)}%`).toBe("15%");
    for (const frag of TYPED_PROSE) expect(joined.includes(frag), frag).toBe(true);
  });

  it("the typed loss values equal -ln of the typed probability at 4 dp", () => {
    expect(Number((-Math.log(0.62)).toFixed(4))).toBe(0.478);
    expect(Number((-Math.log(0.04)).toFixed(4))).toBe(3.2189);
    expect(f.loss.create).toBe("0.4780");
    expect(f.loss.analyze).toBe("3.2189");
  });

  it("Work it out prints the bound numbers at the digits shown", () => {
    const all = subject.workItOut.steps.map((s) => fill(s.calc, values)).join("\n");
    for (const frag of [
      "Words: the cat sat on",
      "P(the | start) · P(cat | the) · P(sat | cat) · P(on | sat)",
      "P(the | start) = 0.7798",
      "P(cat | the) = 0.1903",
      "P(sat | cat) = 0.2386",
      "P(on | sat) = 0.6029",
      "0.7798 · 0.1903 · 0.2386 · 0.6029 = 0.0213",
      "$-\\ln$ 0.7798 = 0.2487",
      "$-\\ln$ 0.1903 = 1.6592",
      "$-\\ln$ 0.2386 = 1.4330",
      "$-\\ln$ 0.6029 = 0.5060",
      "Sum = 3.8469, mean over 4 words = 0.9617",
      "after the: cat 0.1903 (top), then dog 0.1157",
      "after cat: sat 0.2386 (top), then . 0.1250",
      "after sat: on 0.6029 (top), then the 0.0147",
      "after on: the 0.4559 (top), then a 0.1618",
      "Text so far: the cat sat on the",
      "After Generative AI can, create has probability 0.6200: $-\\ln$ 0.6200 = 0.4780",
      "analyze has probability 0.0400: $-\\ln$ 0.0400 = 3.2189",
      "Attention per layer: 4 · 768 · 768 = 2,359,296",
      "Feed-forward per layer: 2 · 768 · 3072 = 4,718,592",
      "Per layer: 2,359,296 + 4,718,592 = 7,077,888",
      "12 layers: 12 · 7,077,888 = 84,934,656",
      "Token table: 50,257 · 768 = 38,597,376",
      "Total: 84,934,656 + 38,597,376 = 123,532,032",
      "Counted by the formula: 123,532,032",
      "Listed on the model card for GPT-2 small: about 124 million",
    ]) {
      expect(all.includes(frag), frag).toBe(true);
    }
  });

  it("Check Q2 and the compute why print the bound values", () => {
    const q2 = fill(subject.check[1].why[0], values);
    expect(q2).toBe("Correct: the chain rule multiplies one next-word chance per word, so the three give 0.0354.");
    expect(fill(subject.check[3].why[3], { ...values, input: compute.input })).toBe(
      "Correct: $-\\ln$ 0.3000 = 1.2040. A word that got a small probability costs more, and a probability of one costs nothing.",
    );
  });

  it("every decimal typed in visible prose is a printed bound value or a typed literal from the list", () => {
    // 0.62, 0.04: typed in theory l36/l41. 123.5: bound s.gpt2TotalM. 0.3: compute input (check Q4 stem).
    const known = new Set(["0.62", "0.04", "123.5", "0.3"]);
    const walk = (v) => {
      if (typeof v === "string") {
        if (/\d\.\d/.test(v)) for (const m of v.matchAll(/\d+\.\d+/g)) known.add(m[0]);
      } else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    const found = new Set();
    for (const t of visible) {
      const bare = t.filled.replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d+\.\d+/g)) found.add(m[0]);
    }
    expect([...found].filter((x) => !known.has(x))).toEqual([]);
  });
});

it("intuition text prints the top word and its probability, and the grid's last row feeds them", () => {
  const txt = fill(subject.intuition.text, values);
  expect(txt).toContain("the last row, can, feeds the next-word probabilities");
  expect(txt).toContain("the top word, create, has 0.6200.");
});

// Task 6 rewordings (writer fixes): new wording present, old wording absent.
describe("reworded claims (Task 6)", () => {
  const all = visible.map((t) => t.filled).join("\n");
  it("5.2.2 l35: the 62% is an illustrative distribution, not model output", () => {
    expect(all).toContain("In an illustrative distribution, create has probability 62% after Generative AI can.");
    expect(all).not.toContain("After Generative AI can, create has probability 62%.");
  });

  it("5.2.2 l61: counted and model-card sizes are two labelled figures; the old 'about 124 million parameters' sentence is gone", () => {
    expect(all).toContain("The formula on this page counts 123.5 million parameters for GPT-2 small. Its model card lists about 124 million.");
    expect(all).not.toContain("Counting with the core formula");
    expect(all).not.toContain("GPT-2 small has about 124 million parameters; the core formula gives 123.5 million.");
  });

  it("chain product: the printed factors are rounded before multiplying; the old 'taken here at four decimals' is gone", () => {
    const step3 = subject.workItOut.steps[2].why;
    expect(step3).toContain("rounded to four decimals before multiplying");
    expect(JSON.stringify(subject)).not.toContain("taken here at four decimals");
  });
});

// Unit 5 extras.
describe("Unit 5 extras", () => {
  // Counted value and published size must sit in separate sentences (fixed: was one joined sentence, D2).
  it("theory 'Scale and prompting' point 1 keeps the counted 123.5 million and the model-card 124 million in separate sentences (u5-2-2.js theory[4].points[0])", () => {
    const point = subject.theory[4].points[0];
    expect(point).toBe("The formula on this page counts 123.5 million parameters for GPT-2 small. Its model card lists about 124 million.");
    const bad = visible.flatMap((t) => sentencesOf(t.filled).filter((s) => /123\.5 million/.test(s) && /about 124 million/.test(s)));
    expect(bad).toEqual([]);
  });

  it("counted and published sizes never share a sentence in the work-it-out steps (separate lines)", () => {
    const steps = subject.workItOut.steps.map((s) => fill(s.calc, values) + "\n" + fill(s.why, values));
    const bad = steps.flatMap((t) => sentencesOf(t).filter((s) => /123,532,032|123\.5 million/.test(s) && /124 million/.test(s)));
    expect(bad).toEqual([]);
  });

  // l124 rounding note: the printed product 0.0213 is rounded, so its minus log (chainProductLoss) differs from the sum.
  it("chain product note (l124) prints the rounded product's minus log, 3.8490, against the sum 3.8469", () => {
    const why = subject.workItOut.steps.map((s) => fill(s.why, values)).find((w) => w.includes("up to rounding"));
    expect(why).toContain(
      "The four losses add to minus the log of the product, up to rounding: the printed product 0.0213 is itself rounded, and minus the log of it is 3.8490, against the sum 3.8469.",
    );
    expect(f.chainProductLoss).toBe("3.8490");
    expect(values.chainProductLoss).toBeCloseTo(-Math.log(r4(values.chainProduct)), 12);
  });

  it("toy honesty: no sentence about a toy or illustrative distribution says learned, understands or trained without a negation", () => {
    const bad = visible
      .flatMap((t) => sentencesOf(t.filled))
      .filter((s) => /\b(toy|hand-set|illustrative)\b/i.test(s) && /\b(learned|learns|understands|trained)\b/i.test(s) && !/\bnot\b/i.test(s));
    expect(bad).toEqual([]);
  });

  it("number display: no printed 0.0000 and no e+ or e- notation in any visible string", () => {
    for (const t of visible) {
      expect(t.filled, t.path).not.toContain("0.0000");
      expect(t.filled, t.path).not.toMatch(/\d[eE][-+]\d/);
    }
    expect(JSON.stringify(f)).not.toContain("0.0000");
  });

  it("the temperature range never prints a zero for a nonzero probability (0.5 to 2 in steps of 0.1)", () => {
    for (let k = 5; k <= 20; k++) {
      const T = k / 10;
      expect(tempP(T).map(fix4).join(" "), `T=${T}`).not.toContain("0.0000");
    }
  });

  it("the See-it toy is named as hand-set in its caption; the bigram table is named a toy in Work it out", () => {
    expect(fill(subject.seeIt.steps[5].caption, values)).toContain("hand-set toy");
    expect(subject.workItOut.steps[0].why).toContain("toy table");
  });
});

describe("cleanup pass wording (temperature pointer)", () => {
  it("the Intuition says Unit 6 returns to temperature", () => {
    expect(subject.intuition.text).toContain("high values flatten it; Unit 6 returns to it.");
  });
});
