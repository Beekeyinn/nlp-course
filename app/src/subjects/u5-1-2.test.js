// 5.1.2 masked and autoregressive modelling: binding values, content rules, exam checks and the typed-literal guard (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt, fmtAny } from "../../../js/ui/format.js";
import { LM_CORPUS } from "../../../js/core/lm.js";
import { subject } from "../../../js/units/u5/text/u5-1-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u5-1-2.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent toy bigram (add-k smoothing), written here so the golden values never come from js/core/lm.js.
// The corpus is already lower case, one space between tokens, "." as its own token.
function toyBigram(sentences, k = 0.1) {
  const uni = new Map();
  const bi = new Map();
  const vocab = new Set();
  for (const s of sentences) {
    const words = s.split(" ");
    words.forEach((w) => vocab.add(w));
    const seq = ["<s>", ...words];
    for (let i = 0; i + 1 < seq.length; i += 1) {
      uni.set(seq[i], (uni.get(seq[i]) ?? 0) + 1);
      const key = `${seq[i]}|${seq[i + 1]}`;
      bi.set(key, (bi.get(key) ?? 0) + 1);
    }
  }
  const V = vocab.size;
  const P = (left, w) => ((bi.get(`${left}|${w}`) ?? 0) + k) / ((uni.get(left) ?? 0) + k * V);
  return { P, words: [...vocab] };
}

// One hidden word: masked view scores each candidate by its left and right neighbour, next-word view by its left neighbour.
function hiddenWord(tokens, t, model) {
  const left = t > 0 ? tokens[t - 1] : "<s>";
  const right = t + 1 < tokens.length ? tokens[t + 1] : null;
  const score = (w) => model.P(left, w) * (right === null ? 1 : model.P(w, right));
  const z = model.words.reduce((a, w) => a + score(w), 0);
  const pMLM = score(tokens[t]) / z;
  const pAR = model.P(left, tokens[t]);
  return { pMLM, pAR, lossMLM: -Math.log(pMLM), lossAR: -Math.log(pAR) };
}

const bound = bind(subject);
const { values, compute } = bound;
const TOKENS = subject.data.tokens;
const MODEL = toyBigram(LM_CORPUS);
const IND = TOKENS.map((_, t) => hiddenWord(TOKENS, t, MODEL));
const fullPairs = (n) => n * n;
const causalPairs = (n) => (n * (n + 1)) / 2;
// Every text the app fills or renders, with its path. Formula keys are included on purpose: TeX must fill too.
const ALL = texts(subject);
const valsFor = (path) => valsForPath(path, subject, bound);

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined, facts: undefined });
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the toy probabilities and losses for hidden word 2 (bank) match an independent recount: p to 4 dp, loss = minus ln of that p, gap of the printed losses", () => {
    expect(values.hiddenNo).toBe(2);
    expect(values.pMLM).toBe(Number(IND[1].pMLM.toFixed(4)));
    expect(values.pAR).toBe(Number(IND[1].pAR.toFixed(4)));
    expect(values.lossMLM).toBeCloseTo(-Math.log(Number(IND[1].pMLM.toFixed(4))), 12);
    expect(values.lossAR).toBeCloseTo(-Math.log(Number(IND[1].pAR.toFixed(4))), 12);
    expect(values.lossGap).toBeCloseTo(1.4932, 12);
    expect(values.lossPair).toEqual([values.lossMLM, values.lossAR]);
  });

  it("the printed golden values are 0.5150, 0.1157, 0.6636, 2.1568 and the gap 1.4932", () => {
    expect(values.pMLM).toBe(0.515);
    expect(values.pAR).toBe(0.1157);
    expect(values.lossMLM.toFixed(6)).toBe("0.663588");
    expect(values.lossAR.toFixed(6)).toBe("2.156755");
    expect(fmt(values.pMLM)).toBe("0.5150");
    expect(fmt(values.pAR)).toBe("0.1157");
    expect(fmt(values.lossMLM)).toBe("0.6636");
    expect(fmt(values.lossAR)).toBe("2.1568");
    expect(fmt(values.lossGap)).toBe("1.4932");
  });

  it("byWord holds every hidden word's four numbers, matching the independent recount under the same printed-p policy", () => {
    expect(values.byWord).toHaveLength(TOKENS.length);
    values.byWord.forEach((w, i) => {
      const pM = Number(IND[i].pMLM.toFixed(4));
      const pA = Number(IND[i].pAR.toFixed(4));
      expect(w.pMLM, `word ${i + 1}`).toBe(pM);
      expect(w.pAR, `word ${i + 1}`).toBe(pA);
      expect(w.lossMLM, `word ${i + 1}`).toBeCloseTo(-Math.log(pM), 12);
      expect(w.lossAR, `word ${i + 1}`).toBeCloseTo(-Math.log(pA), 12);
    });
    // The last word has no right neighbour, so both views read the same words and print the same numbers.
    expect(values.byWord[5].pMLM).toBeCloseTo(values.byWord[5].pAR, 12);
  });

  it("pair counts for 4 and 6 words match n x n (full) and n(n+1)/2 (causal), computed here", () => {
    expect(values.nMask).toBe(4);
    expect(values.nExam).toBe(6);
    expect(values.pairs4).toEqual([fullPairs(4), causalPairs(4)]);
    expect(values.pairs4).toEqual([16, 10]);
    expect(values.pairs6).toEqual([fullPairs(6), causalPairs(6)]);
    expect(values.pairs6).toEqual([36, 21]);
    expect(values.pairs6Share[2]).toBeCloseTo(21 / 36, 12);
    expect(values.strictPairs6).toBe((6 * 5) / 2);
  });

  it("the masking recipe: 15% of 1000 tokens is 150, split 120 / 15 / 15 (expected counts)", () => {
    expect(values.maskShare).toBe(0.15);
    expect(values.maskPct).toBe(15);
    expect(values.splitPct).toEqual([80, 10, 10]);
    expect(values.recipeTokens).toBe(1000);
    expect(values.recipe.chosen).toBeCloseTo(150, 9);
    expect(values.recipe.mask).toBeCloseTo(120, 9);
    expect(values.recipe.random).toBeCloseTo(15, 9);
    expect(values.recipe.keep).toBeCloseTo(15, 9);
  });

  it("compute alternative: 2000 tokens give 300 chosen, 240 [MASK], 60 other, 1600 for the whole-text mistake", () => {
    expect(values.alt).toEqual({ tokens: 2000, chosen: 300, mask: 240, other: 60, whole: 1600 });
    expect(0.15 * 2000 * 0.8).toBeCloseTo(values.alt.mask, 9);
    expect(0.15 * 2000 - values.alt.chosen).toBeCloseTo(0, 9);
  });

  it("the loss question's p = 0.25 gives -ln p = 1.3863, -log10 p = 0.6021 and 1/p = 4", () => {
    expect(values.lossQ.p).toBe(0.25);
    expect(values.lossQ.ln).toBeCloseTo(-Math.log(0.25), 12);
    expect(values.lossQ.log10).toBeCloseTo(-Math.log10(0.25), 12);
    expect(values.lossQ.recip).toBe(4);
    expect(values.f.lossQ).toEqual({ p: "0.2500", ln: "1.3863", log10: "0.6021", recip: "4" });
  });

  it("values.s: the sentence, the masked view, the cut view and the neighbours of word 2", () => {
    expect(values.s.sentence).toBe("the bank approved the loan.");
    expect(values.s.masked).toBe("the [MASK] approved the loan.");
    expect(values.s.cut).toBe("the ?");
    expect(values.s.truth).toBe("bank");
    expect(values.s.left).toBe("the");
    expect(values.s.right).toBe("approved");
    expect(values.s.names[1]).toBe("2. bank");
    expect(values.s.names[5]).toBe("6. full stop");
    expect(values.s.said).toHaveLength(TOKENS.length);
  });

  it("the context and view counts used by the See figure: two neighbours masked, one on the causal side", () => {
    expect(values.hiddenNo).toBe(2);
    expect(values.leftCount).toBe(1);
    expect(values.ctxM).toBe(2);
    expect(values.ctxA).toBe(1);
  });
});

describe("bind(subject): display strings, facts and compute question", () => {
  it("values.f holds 4-decimal strings for the printed decimals and plain integers for whole numbers", () => {
    expect(values.f.pMLM).toBe("0.5150");
    expect(values.f.pAR).toBe("0.1157");
    expect(values.f.lossMLM).toBe("0.6636");
    expect(values.f.lossAR).toBe("2.1568");
    expect(values.f.lossGap).toBe("1.4932");
    expect(values.f.pairs4).toEqual(["16", "10"]);
    expect(values.f.pairs6).toEqual(["36", "21"]);
    expect(values.f.pairs6Share).toEqual(["36", "21", "0.5833"]);
    expect(values.f.strictPairs6).toBe("15");
    expect(values.f.hiddenNo).toBe("2");
  });

  it("every f leaf is a string: integers plain, other numbers 4 decimals, no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(40);
    for (const s of strings) expect(s).toMatch(/^-?(\d+|\d+\.\d{4})$/);
    for (const s of strings) if (/\./.test(s)) expect(Number.isInteger(Number(s))).toBe(false);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("no printed value is 0.0000 for a nonzero quantity, and no visible string uses scientific notation", () => {
    const shown = [];
    const walk = (v) => {
      if (typeof v === "string") shown.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(shown).not.toContain("0.0000");
    for (const t of ALL) expect(fill(t.s, valsFor(t.path)), t.path).not.toMatch(/\de[-+]\d|0\.0000/);
  });

  it("facts carry a value and a non-empty cite; the cite never appears in any visible string", () => {
    for (const key of ["maskShare", "maskSplit"]) {
      const fact = values.facts[key];
      expect(fact, key).toBeDefined();
      expect(fact.value, key).toBeDefined();
      expect(typeof fact.cite, key).toBe("string");
      expect(fact.cite.trim().length, key).toBeGreaterThan(0);
      for (const t of ALL) expect(fill(t.s, valsFor(t.path)), `${t.path} cite ${key}`).not.toContain(fact.cite);
    }
    expect(values.facts.maskShare.value).toBe(0.15);
    expect(values.facts.maskSplit.value).toEqual([0.8, 0.1, 0.1]);
  });

  it("compute question: input {tokens: 2000}, four distinct options printed as integers, labels in plain words", () => {
    expect(compute.input).toEqual({ tokens: 2000 });
    expect(compute.options).toEqual([60, 240, 300, 1600]);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
    for (const n of compute.options) expect(Number.isInteger(n)).toBe(true);
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    for (const v of Object.values(compute.labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });

  it("the correct compute value, recomputed from the compute input, appears once and its index is check[4].answer", () => {
    const want = compute.input.tokens * 0.15 * 0.8;
    expect(want).toBeCloseTo(240, 9);
    const hits = compute.options.map((n, i) => [n, i]).filter(([n]) => Math.abs(n - want) < 1e-9);
    expect(hits).toEqual([[240, 1]]);
    expect(subject.check[4].answer).toBe(hits[0][1]);
    expect(subject.check[4].compute).toBe(true);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 2, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("every why begins Correct for the keyed option and Not correct for the other three", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        const fillVals = valsFor(`s.check.${i}.why.${j}`);
        const out = fill(w, fillVals);
        if (j === q.answer) expect(out, `check ${i + 1} keyed`).toMatch(/^Correct:/);
        else expect(out, `check ${i + 1} option ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("the keyed options follow from the bind values: causal pairs, minus ln of the bound p, the masked loss, and the [MASK] count", () => {
    // Q1: causal pairs for the exam sentence, from values.nExam; the keyed text prints that count.
    expect(subject.check[0].answer).toBe(2);
    expect(values.pairs6[1]).toBe(causalPairs(values.nExam));
    expect(fill(subject.check[0].options[2], valsFor("s.check.0.options.2"))).toBe(`${causalPairs(values.nExam)}, the lower triangle with the diagonal`);
    // Q2: keyed value is minus ln of the bound p (0.25 in the lossQ example).
    expect(subject.check[1].answer).toBe(0);
    expect(values.lossQ.ln).toBeCloseTo(-Math.log(values.lossQ.p), 12);
    // Q4: the masked loss is minus ln of the masked lane's printed p.
    expect(subject.check[3].answer).toBe(2);
    expect(values.lossMLM).toBeCloseTo(-Math.log(values.pMLM), 4);
    // Q5: the keyed compute option is the bound [MASK] count for its input.
    expect(subject.check[4].answer).toBe(1);
    expect(compute.options[subject.check[4].answer]).toBeCloseTo(compute.input.tokens * values.maskShare * (values.splitPct[0] / 100), 9);
  });

  // Review pins: exact printed text of each question and its keyed option, so a swapped option fails.
  it("every Check question keeps its option text and keyed text, and Q1 keeps its order", () => {
    const shown = (i, j) => fill(subject.check[i].options[j], valsFor(`s.check.${i}.options.${j}`));
    expect([0, 1, 2, 3].map((j) => shown(0, j))).toEqual([
      "6, because each word reads only itself",
      "15, the lower triangle without the diagonal",
      "21, the lower triangle with the diagonal",
      "36, every word reads every word",
    ]);
    expect(shown(0, 2)).toBe("21, the lower triangle with the diagonal");
    expect(shown(1, 0)).toBe("1.3863, minus the natural log of p");
    expect(shown(2, 3)).toBe("Each word reads its own target word, so training is easy but generation fails.");
    expect(shown(3, 2)).toBe("Only the chosen positions, using both sides");
    expect(shown(4, 1)).toBe("The chosen tokens that are replaced by [MASK]");
  });

  it("the option lengths keep the keyed answer within 1.25 times the mean of the other three", () => {
    subject.check.forEach((q, i) => {
      if (q.compute) return; // the compute options are numbers, checked below
      const lengths = q.options.map((o) => fill(o, valsFor(`s.check.${i}.options.0`)).length);
      const others = lengths.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(lengths[q.answer] / mean, `check ${i + 1}`).toBeLessThanOrEqual(1.25);
    });
    const printed = compute.options.map((n) => String(n).length);
    const others = printed.filter((_, j) => j !== subject.check[4].answer);
    expect(printed[1] / (others.reduce((a, b) => a + b, 0) / others.length)).toBeLessThanOrEqual(1.25);
  });

  it("workItOut has seven steps (one per computed claim) and seeIt has six captions", () => {
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("each worked step and each See caption prints the number it is about, after fill", () => {
    const work = subject.workItOut.steps.map((s) => fill(s.calc, values));
    const see = subject.seeIt.steps.map((s) => fill(s.caption, values));
    const wants = [
      [0, ["bank", "approved"]],
      [1, ["16", "10"]],
      [2, ["0.5150"]],
      [3, ["0.1157"]],
      [4, ["0.6636", "2.1568"]],
      [5, ["1.4932"]],
      [6, ["150", "120", "15"]],
    ];
    for (const [i, parts] of wants) for (const w of parts) expect(work[i], `work step ${i + 1} prints ${w}`).toContain(w);
    const seeWants = [
      [0, ["bank"]],
      [2, ["36", "21"]],
      [3, ["0.5150", "0.1157"]],
      [4, ["0.6636", "2.1568"]],
      [5, ["1.4932"]],
    ];
    for (const [i, parts] of seeWants) for (const w of parts) expect(see[i], `caption ${i + 1} prints ${w}`).toContain(w);
    for (const w of ["0.5150", "0.1157", "16", "10"]) {
      expect(fill(subject.intuition.text, values), `intuition prints ${w}`).toContain(w);
    }
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    expect(ALL.length).toBeGreaterThan(100);
    for (const t of ALL) {
      const out = fill(t.s, valsFor(t.path));
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("no rendered text keeps a stray dollar sign or TeX outside $...$ after fill", () => {
    for (const t of ALL) {
      if (t.key === "formula") continue;
      const out = fill(t.s, valsFor(t.path)).replace(/\$[^$]*\$/g, "");
      expect(out, t.path).not.toMatch(/\$|\\|\{\{/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError, and speaks", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of ALL) {
      const filled = fill(t.s, valsFor(t.path));
      if (t.key === "formula") {
        expect(() => render(filled, true), t.path).not.toThrow();
        expect(speakTex(filled), t.path).not.toMatch(/\\/);
        maths += 1;
        continue;
      }
      for (const p of splitMath(filled)) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
        const spoken = speakTex(p.text);
        expect(spoken.length, `${t.path}: ${p.text}`).toBeGreaterThan(0);
        expect(spoken, `${t.path}: ${p.text}`).not.toMatch(/\\/);
      }
    }
    expect(maths).toBeGreaterThan(15); // 13 inline spans and 4 formulas in this subject
  });

  it("the trainer parts carry earn text whose marks add to each part, and the trainer totals 10", () => {
    const { trainer } = subject;
    expect(trainer.marks).toBe(10);
    expect(trainer.parts.map((p) => p.marks)).toEqual([2, 2, 3, 2, 1]);
    expect(trainer.parts.reduce((n, p) => n + p.marks, 0)).toBe(10);
    // Earn marks written as "1 mark for ..." clauses. "1 mark for each loss" is one clause worth one mark per loss (two losses).
    const earnMarks = (s) => {
      let n = 0;
      for (const m of s.matchAll(/(\d+) marks? for (each loss|[^.]*)/g)) n += Number(m[1]) * (m[2].startsWith("each loss") ? 2 : 1);
      return n;
    };
    trainer.parts.forEach((p, i) => {
      expect(typeof p.earn, `part ${i}`).toBe("string");
      expect(earnMarks(p.earn), `${p.name} earn`).toBe(p.marks);
    });
  });

  it("trainer answers no longer carry a Marks sentence (the earn lines carry the marking)", () => {
    for (const p of subject.trainer.parts) expect(p.answer, p.name).not.toMatch(/Marks:/);
    for (const p of subject.exam.flatMap((e) => e.parts)) expect(p.answer).not.toMatch(/Marks:/);
  });
});

describe("exam problems", () => {
  it("problem marks are 10 and 5, and each problem's part marks add to its total", () => {
    expect(subject.exam.map((e) => e.marks)).toEqual([10, 5]);
    for (const e of subject.exam) expect(e.parts.reduce((n, p) => n + p.marks, 0), e.title).toBe(e.marks);
  });

  // Expected keys per checked part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.3", "pairs4"],
    ["1.0", "pairs6Share"],
    ["1.1", "lossPair"],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the three checked parts carry the expected keys, and each key resolves to finite numbers", () => {
    expect(checked.map((x) => [x.at, x.pt.check.expectedKey])).toEqual(EXPECTED);
    for (const x of checked) {
      const v = values[x.pt.check.expectedKey];
      expect(v, x.pt.check.expectedKey).toBeDefined();
      for (const n of [v].flat(Infinity)) expect(Number.isFinite(n), x.pt.check.expectedKey).toBe(true);
    }
  });

  it("each part's expected value is accepted at its true numbers and rejects a changed number", () => {
    const want = (key) => [values[key]].flat(Infinity);
    for (const x of checked) {
      const w = want(x.pt.check.expectedKey);
      expect(checkAnswer(w, w).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = w.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, w).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed answers pass the exam checkers: 16, 10; 36, 21, 0.5833 (0.58 fails); 0.6636, 2.1568", () => {
    expect(checkAnswer("16, 10", [values.pairs4].flat(Infinity)).ok).toBe(true);
    expect(checkAnswer("36, 21, 0.5833", [values.pairs6Share].flat(Infinity)).ok).toBe(true);
    expect(checkAnswer("36, 21, 0.58", [values.pairs6Share].flat(Infinity)).ok).toBe(false);
    expect(checkAnswer("0.6636, 2.1568", [values.lossPair].flat(Infinity)).ok).toBe(true);
    expect(checkAnswer("0.6636, 2.1", [values.lossPair].flat(Infinity)).ok).toBe(false);
  });

  // Pinned defect: Checker.jsx:115 prints fmtAny(expected), which gives "[16.0000, 10.0000]".
  // Owner: shared (Checker.jsx / js/ui/format.js fmtVec). Flips to pass once the reveal shows the typed form.
  it.fails("the exam reveal shows the answer as typed, not as a bracketed 4-decimal vector", () => {
    expect(fmtAny(values.pairs4)).toBe("16, 10");
    expect(fmtAny(values.lossPair)).toBe("0.6636, 2.1568");
  });

  it("the exam labels stay plain words outside their maths", () => {
    for (const x of checked) {
      expect(x.pt.check.label.replace(/\$[^$]*\$/g, "").trim().length, x.pt.check.label).toBeGreaterThan(0);
    }
  });
});

// R38: every decimal and every multi-digit number typed in the prose must equal the bound value it stands for.
const TYPED_DECIMALS = [
  ["0.5150", values.pMLM],
  ["0.1157", values.pAR],
  ["0.6636", values.lossMLM],
  ["2.1568", values.lossAR],
  ["0.5833", values.pairs6Share[2]],
];
// Typed multi-digit integers in prose, each with the bound value or published constant it stands for.
const TYPED_INTEGERS = {
  15: values.maskPct, // 15% chosen
  80: values.splitPct[0], // [MASK] share
  10: values.splitPct[1], // random word share (and 10 in 4 x 4 pairs below)
  85: 100 - values.maskPct, // unchosen share, derived
  16: values.pairs4[0],
  21: values.pairs6[1],
  36: values.pairs6[0],
  20: 20, // illustrative next word: generate 20% (data.nextWord)
  11: 11, // illustrative next word: produce 11% (data.nextWord)
  62: 62, // illustrative next word: create 62% (data.nextWord)
  58: Math.round(values.pairs6Share[2] * 100), // "about 58%" = 21/36
  18: 18, // Practise suggested minutes (trainer question)
  2019: 2019, // Devlin et al. citation year, author-facing prose only
};
// Typed fragments of the prose: each must appear with the bound values it carries.
const TYPED_PHRASES = [
  `For ${values.nMask} words the full grid lets ${values.nMask} × ${values.nMask} = ${values.pairs4[0]} position pairs`,
  `causal mask keeps only ${values.nMask}(${values.nMask}+1)/2 = ${values.pairs4[1]}`,
  `${values.nExam} × ${values.nExam} = ${values.pairs6[0]}`,
  `${values.nExam}(${values.nExam}+1)/2 = ${values.pairs6[1]}`,
  `21/36 = 0.5833`,
  `about 58%`,
  `-ln 0.5150 = 0.6636`,
  `-ln 0.1157 = 2.1568`,
  `0.5150 with both sides (loss 0.6636)`,
  `0.1157 with the left side only (loss 2.1568)`,
  `the word create gets 62%, generate 20%, produce 11%, analyze 4% and other 3%`,
  `The 15% rate and the 80/10/10 split`,
];

describe("typed-literal guard (R38, R40)", () => {
  // Prose = every string the app renders, with {{placeholders}} blanked so only typed literal text is checked.
  const prose = ALL.filter((t) => !t.path.startsWith("s.data"));
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ");
  const joined = prose.map((t) => bare(t.s)).join("\n");

  it("each typed decimal in the tables equals the bound value at the digits it prints", () => {
    for (const [lit, v] of TYPED_DECIMALS) {
      expect(lit.split(".")[1].length, lit).toBe(4);
      expect(v.toFixed(4), lit).toBe(lit);
    }
  });

  it("every decimal typed in the prose is in the table or is the checker tolerance", () => {
    const known = new Set(TYPED_DECIMALS.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const plain = bare(t.s).replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of plain.matchAll(/(?<![\w.])\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit) && lit !== "0.001");
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table decimal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED_DECIMALS) expect(joined.includes(lit), lit).toBe(true);
  });

  it("every multi-digit integer typed in the prose is in the table (no stray typed numbers)", () => {
    const unknown = new Map();
    for (const t of prose) {
      const plain = bare(t.s).replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of plain.matchAll(/(?<![\w.])\d{2,}(?![\d.])/g)) {
        if (!(m[0] in TYPED_INTEGERS) && !unknown.has(m[0])) unknown.set(m[0], t.path);
      }
    }
    expect([...unknown], JSON.stringify([...unknown])).toEqual([]);
  });

  it("each typed integer phrase in the prose matches its bound value", () => {
    for (const frag of TYPED_PHRASES) expect(joined.includes(frag), frag).toBe(true);
  });

  it("the data behind the illustrative next-word numbers is 62, 20, 11, 4, 3 and sums to 100", () => {
    const probs = Object.values(subject.data.nextWord.probs).map((p) => Math.round(p * 100));
    expect(probs).toEqual([62, 20, 11, 4, 3]);
    expect(probs.reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("the 124-million style counts never appear (not this subject), and the 15% figure is the published share, not a counted total", () => {
    expect(joined).not.toMatch(/108,375,552|110 million|124 million/);
  });

  it("counted and published numbers never share a sentence (no published count is printed here)", () => {
    for (const t of prose) {
      for (const sentence of bare(t.s).split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/published.*counted|counted.*published/i);
      }
    }
  });

  it("the BERT masking claims in the prose are reworded as the report says (new wording present, old absent)", () => {
    const theory = subject.theory;
    expect(theory[0].pitfalls[2].text).toContain("It is the main architectural difference between the two models; the training objectives differ as well.");
    expect(JSON.stringify(theory[0])).not.toContain("explains why one model understands");
    expect(theory[1].pitfalls[1].text).toContain("Implementations usually average this sum over the masked positions");
    expect(JSON.stringify(theory[1])).not.toContain("Another common formulation writes the MLM loss over a fixed fraction");
    expect(theory[2].points[3]).toContain("In an illustrative example, after Generative AI can, the word create gets 62%");
    expect(theory[5].points[1]).toContain("so the random and unchanged cases reduce that mismatch between pretraining and later use");
    expect(JSON.stringify(theory[5])).not.toContain("so the mix stops the model from learning to rely on it");
  });

  it("the prompting claim is hedged in the exam and the trainer: a text prefix it continues, not 'which is why it supports prompting'", () => {
    const exam3 = subject.exam[0].parts[2].answer;
    expect(exam3).toContain("a text prefix that it continues");
    expect(exam3).not.toContain("which is why it supports prompting");
    const why = subject.trainer.parts[2].answer;
    expect(why).toContain("a prompt is a text prefix it continues");
    expect(why).not.toContain("which is why it supports prompting");
    expect(JSON.stringify(subject)).not.toContain("which is why it supports prompting");
  });

  it("the recipe claim keeps 15% chosen, 80 / 10 / 10 split, and 85% unchosen (derived from 100 - 15)", () => {
    expect(subject.theory[1].points[0]).toContain("about 15%");
    expect(subject.theory[1].points[2]).toContain("85%");
    expect(subject.theory[5].points[0]).toContain("15%");
  });

  it("the typed guard names the Devlin citation year but never the full citation string", () => {
    expect(joined).toContain("Devlin et al. 2019");
    expect(joined).not.toContain(values.facts.maskShare.cite);
  });
});

describe("toy wording and forbidden text", () => {
  it("no authored or bound string names the class slides, lectures or class materials (SLIDE_REF)", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("no visible string carries exam-paper references (EXAM_REF)", () => {
    for (const t of ALL) expect(fill(t.s, valsFor(t.path)), t.path).not.toMatch(EXAM_REF);
  });

  it("a hand-set or toy model is never called learned, understands or trained in the same sentence", () => {
    for (const t of ALL) {
      for (const sentence of fill(t.s, valsFor(t.path)).split(/(?<=[.!?])\s+/)) {
        if (/\btoy\b/i.test(sentence)) expect(sentence, t.path).not.toMatch(/\b(learned|understands?|trained)\b/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u5-1-2.js");
    expect(body).not.toMatch(/units\/u5\/text/);
  });

  it("registry loads { subject, bind } for u5-1-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u5-1-2");
  });

  it("the subject has the Exam and Practise tabs (exam problems and a trainer), and both are populated", () => {
    expect(subject.exam.length).toBeGreaterThan(0);
    expect(subject.trainer.parts.length).toBe(5);
    expect(subject.trainer.question).toMatch(/10 marks/);
  });
});

// Review pins: exact printed Work it out text, so a wrong number or a swapped line fails.
describe("exact Work it out text (review pins)", () => {
  const L = (...lines) => lines.join("\n");
  const visibleOf = (path) => fill(ALL.find((t) => t.path === path).s, valsFor(path));
  const CALC = [
    L("sentence: the bank approved the loan.", "hidden word 2: “bank”", "left word: “the”, right word: “approved”"),
    L("$n$ = 4 words, a separate 4-word sentence", String.raw`full: $n \times n$ = 4 × 4 = 16`, String.raw`causal: $n(n+1)/2$ = 4·(4+1)/2 = 10`),
    L("masked model reads “the” and “approved”", "$p$ = 0.5150"),
    L("next-word model reads “the”", "$p$ = 0.1157"),
    L(String.raw`masked: $-\ln$ 0.5150 = 0.6636`, String.raw`next word: $-\ln$ 0.1157 = 2.1568`),
    "2.1568 - 0.6636 = 1.4932",
    L(
      "chosen: 1000 × 15% = 150",
      "[MASK]: 150 × 80% = 120",
      "random word: 150 × 10% = 15",
      "unchanged: 150 × 10% = 15",
    ),
  ];

  it("every Work it out step fills to its exact printed text; step 7 random-word line shows 15, not 120", () => {
    expect(subject.workItOut.steps).toHaveLength(CALC.length);
    CALC.forEach((want, i) => expect(visibleOf(`s.workItOut.steps.${i}.calc`), `step ${i + 1}`).toBe(want));
    expect(visibleOf("s.workItOut.steps.6.calc")).toContain("random word: 150 × 10% = 15\n");
    expect(visibleOf("s.workItOut.steps.6.calc")).not.toContain("random word: 150 × 10% = 120");
  });
});
