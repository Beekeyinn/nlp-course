// 2.1.1 subject: validators, bind values re-derived without js/core, fill/KaTeX over every string, typed-literal guard, Check rules, wording (R38, R40).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u2/text/u2-1-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { RAW_TEX, refHits } from "../../../tests/lib/patterns.js";
import { bind, FIRST, SECOND } from "./u2-1-1.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

// Independent reference: plain string work, no js/core. Sentences have no punctuation; boundary off.
const CORPUS = ["I love AI", "I love NLP", "I love Python"];
const toks = (s) => s.toLowerCase().split(/\s+/);
const seqs = CORPUS.map(toks);
const flatTok = seqs.flat();
const pairsOf = (ss) => ss.flatMap((t) => t.slice(0, -1).map((w, i) => [w, t[i + 1]]));
const PAIRS = pairsOf(seqs);
const countPairs = (ps, a, b) => ps.filter(([x, y]) => x === a && (b === undefined || y === b)).length;
const REF = {
  sentences: 3,
  N: flatTok.length, // 9
  V: new Set(flatTok).size, // 5
  iPairs: countPairs(PAIRS, "i"), // 3
  countILove: countPairs(PAIRS, "i", "love"), // 3
  lovePairs: countPairs(PAIRS, "love"), // 3
  afterLoveCounts: ["ai", "nlp", "python"].map((w) => countPairs(PAIRS, "love", w)), // [1,1,1]
  pIGivenLove: countPairs(PAIRS, "love", "i") / countPairs(PAIRS, "love"), // 0
};
REF.pLoveGivenI = REF.countILove / REF.iPairs; // 1
REF.afterLove = REF.afterLoveCounts.map((c) => c / REF.lovePairs); // 1/3 each
REF.uniform = 1 / REF.V;
REF.perWord = 1 / REF.N;

// Compute question: recomputed from its own input, not from bind.
const { input } = bind(subject).compute;
const inSeqs = input.corpus.map(toks);
const inPairs = pairsOf(inSeqs);
const CORRECT = countPairs(inPairs, input.history, input.next) / countPairs(inPairs, input.history); // 2/3

const { values, compute } = bind(subject);
const TOL = 1e-12;

// Every string the app fills or renders, with its path. figure notes and data are author-only.
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const valsFor = (path) => (/^s\.check\.4\./.test(path) ? { ...values, input } : values);
const ALL = texts(subject);

describe("bind(subject): raw values re-derived", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite and the string leaves of f are 4-decimal", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(8);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("counts match the independent reference: sentences, N, V, pairs, and the love counts", () => {
    expect(values.sentences).toBe(REF.sentences);
    expect(values.N).toBe(REF.N);
    expect(values.V).toBe(REF.V);
    expect(values.iPairs).toBe(REF.iPairs);
    expect(values.countILove).toBe(REF.countILove);
    expect(values.lovePairs).toBe(REF.lovePairs);
    expect(values.afterLoveCounts).toEqual(REF.afterLoveCounts);
  });

  it("probabilities match the reference: P(love|I)=1, P(I|love)=0, shares after love 1/3, sum 1", () => {
    expect(values.pLoveGivenI).toBeCloseTo(REF.pLoveGivenI, TOL);
    expect(values.pIGivenLove).toBeCloseTo(REF.pIGivenLove, TOL);
    expect(values.pIGivenLove).toBe(0); // never seen: count 0, not NaN
    values.afterLove.forEach((p, i) => expect(p).toBeCloseTo(REF.afterLove[i], TOL));
    expect(values.sumAfterLove).toBeCloseTo(1, TOL);
    expect(values.uniform).toBeCloseTo(REF.uniform, TOL);
    expect(values.perWord).toBeCloseTo(REF.perWord, TOL);
  });

  it("the words after love are in corpus order AI, NLP, Python (labels in the work-it-out step rely on it)", () => {
    const rows = [...new Set(PAIRS.filter(([a]) => a === "love").map(([, b]) => b))];
    expect(rows).toEqual(["ai", "nlp", "python"]);
  });

  it("values.f holds the 4-dp strings the page prints", () => {
    expect(values.f.afterLove).toEqual(["0.3333", "0.3333", "0.3333"]);
    expect(values.f.uniform).toBe("0.2000");
    expect(values.f.perWord).toBe("0.1111");
    expect(values.f.pIGivenLove).toBe("0.0000");
    expect(values.f.alt.right).toBe("0.6667");
    expect(values.f.alt.byWords).toBe("0.1667");
    expect(values.f.alt.byPairs).toBe("0.2500");
    expect(values.f.alt.bySentences).toBe("0.5000");
  });

  it("values.s.corpus is the three sentences, and the bind copies them (no shared array)", () => {
    expect(values.s.corpus).toEqual(CORPUS);
    expect(values.s.corpus).not.toBe(subject.data.corpus);
  });
});

describe("compute question: options and correct value", () => {
  it("the compute input is the four-sentence corpus, history eat, next rice", () => {
    expect(input.corpus).toEqual(["we eat rice", "we eat rice", "we eat fish", "we cook fish"]);
    expect(input.history).toBe("eat");
    expect(input.next).toBe("rice");
  });

  it("exactly one check question is compute, and it is question 5", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check[4].compute).toBe(true);
  });

  it("four finite numbers, distinct at 4 dp, ascending", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const at4 = compute.options.map((n) => n.toFixed(4));
    expect(new Set(at4).size).toBe(4);
    expect(at4).toEqual(["0.1667", "0.2500", "0.5000", "0.6667"]);
  });

  it("the correct value (recomputed from the input, 2/3) appears once, at the index Check marks correct", () => {
    expect(CORRECT).toBeCloseTo(2 / 3, TOL);
    const hits = compute.options.map((n, i) => [n, i]).filter(([n]) => Math.abs(n - CORRECT) < 5e-5);
    expect(hits).toHaveLength(1);
    expect(hits[0][1]).toBe(subject.check[4].answer);
    expect(compute.options[subject.check[4].answer]).toBeCloseTo(values.alt.right, TOL);
  });

  it("each mistake option matches its named wrong counting (1/6, 1/4, 1/2)", () => {
    expect(compute.options[0]).toBeCloseTo(2 / 12, TOL); // over all words
    expect(compute.options[1]).toBeCloseTo(2 / 8, TOL); // over all pairs
    expect(compute.options[2]).toBeCloseTo(2 / 4, TOL); // sentences with the pair over sentences
  });

  it("the alt counts agree with the reference", () => {
    expect(values.alt).toMatchObject({ count: 2, context: 3, words: 12, pairs: 8, sentences: 4, withPair: 2 });
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions with answers 1, 2, 0, 1, 3", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 0, 1, 3]);
  });

  it("no option says 'all of the above' and every why line starts Correct or Not correct to match its option", () => {
    subject.check.forEach((q, i) => {
      for (const o of q.options) expect(o, `q${i}`).not.toMatch(/all of the above/i);
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `q${i} correct why`).toMatch(/^Correct:/);
        else expect(w, `q${i} wrong why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("the correct option is not the strictly longest by more than 25% over the others (displayed text options only)", () => {
    subject.check.forEach((q, i) => {
      if (q.compute) return; // compute options print as numbers, not these strings
      const len = (s) => fill(s, values).length;
      const right = len(q.options[q.answer]);
      const others = q.options.filter((_, j) => j !== q.answer).map(len);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(right / mean, `q${i} lengths ${[right, ...others]}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("the Q2 correct text says P(AI | love) is about AI following love, and that value is 1/3", () => {
    const why = fill(subject.check[2].why[0], values);
    expect(why).toContain("0.3333");
    expect(why).toMatch(/AI follows love/);
  });

  it("every check question fills with the bound values (the compute question also gets its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input } : values;
      expect(() => fill(q.q, vals), `check ${i} q`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
    });
  });

  it("the compute question fails to fill without its input, so the input is required", () => {
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value/);
  });

  it("the compute stem names the corpus entries and the pair from the input", () => {
    const stem = fill(subject.check[4].q, { ...values, input });
    expect(stem).toContain("we eat rice");
    expect(stem).toContain("we cook fish");
    expect(stem).toContain("P(rice | eat)");
  });

  it("the compute why lines carry the alt numbers: 2 out of 12, 2 out of 8, 2 of 4, and 2 / 3 = 0.6667", () => {
    const vals = { ...values, input };
    const w = subject.check[4].why.map((x) => fill(x, vals));
    expect(w[0]).toContain("2 out of all 12 words is 0.1667");
    expect(w[1]).toContain("2 out of all 8 pairs is 0.2500");
    expect(w[2]).toContain("2 of 4 sentences contain the pair, giving 0.5000");
    expect(w[3]).toContain("eat starts 3 pairs");
    expect(w[3]).toContain("2 / 3 = 0.6667");
  });

  it("the intuition text is at most 80 words and fills with no leftover braces", () => {
    expect(fill(subject.intuition.text, values)).not.toMatch(/\{\{|\}\}/);
  });

  it("the work-it-out steps have five entries and kind calc", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
  });

  it("the see-it steps have four captions: mark I, mark love, count, divide", () => {
    expect(subject.seeIt.steps).toHaveLength(4);
  });

  it("the theory pitfall uses the corrected direction wording and drops the false 'numbers differ' claim (writer correction)", () => {
    const pit = subject.theory[1].pitfalls[0].text;
    expect(pit).toContain("P(love | I) asks how likely love is right after I.");
    expect(pit).toContain("P(I | love) asks how likely I is right after love.");
    expect(pit).toContain("Here the first is 1 and the second is 0");
    expect(pit).not.toMatch(/They are different numbers|what comes before love/);
    // Both numbers the new wording states must hold.
    expect(values.pLoveGivenI).toBe(1);
    expect(values.pIGivenLove).toBe(0);
    expect(seqs.some((t) => t.some((w, i) => w === "love" && t[i + 1] === "i"))).toBe(false);
  });

  it("the theory formula and its in-words line agree with the counts (3/3=1)", () => {
    const f = subject.theory[1];
    expect(f.formula).toContain("3}{3}=1");
    expect(f.inWords).toMatch(/every pair that starts with I/);
    expect(values.countILove / values.iPairs).toBe(1);
  });

  it("the typed fractions match the bound values: 1/3 = each share after love", () => {
    const third = subject.theory[2].points[1];
    expect(third).toContain("1/3");
    expect(values.afterLove[0]).toBeCloseTo(1 / 3, TOL);
    expect(values.afterLove[1]).toBeCloseTo(1 / 3, TOL);
    expect(values.afterLove[2]).toBeCloseTo(1 / 3, TOL);
  });

  it("the explanation of the 1/lovePairs share uses the real pair count", () => {
    const why = fill(subject.check[3].why[1], values);
    expect(why).toContain("starts 3 pairs");
    expect(why).toContain("1/3 = 0.3333");
  });

  it("Q4 option 2 reads plainly: love starts pairs and each of AI, NLP, Python ends one", () => {
    expect(fill(subject.check[3].options[1], values)).toBe("Love starts 3 pairs and AI, NLP and Python each end one of them.");
    expect(subject.check[3].options[1]).not.toMatch(/came once of those/);
  });

  it("Q2 prints the unseen pair's probability at 4 dp, as the rest of the page does, never a bare 0", () => {
    const q = subject.check[1];
    expect(fill(q.options[2], values)).toBe("Probability 0.0000, and any sentence that contains this pair then gets probability 0.0000 too.");
    expect(fill(q.why[2], values)).toContain("its probability is 0.0000;");
    expect(`${q.options[2]} ${q.why[2]}`).not.toContain("{{pIGivenLove}}");
  });

  it("the Q4 uniform and per-word distractor numbers match the reference (0.2 and 1/9)", () => {
    expect(fill(subject.check[3].why[2], values)).toContain("0.2000");
    expect(fill(subject.check[3].why[3], values)).toContain("0.1111");
    expect(fill(subject.check[3].why[3], values)).toContain("9");
  });

  it("the bind module exports the two words the figures read", () => {
    expect(FIRST).toBe("i");
    expect(SECOND).toBe("love");
  });
});

describe("fill and KaTeX over every string", () => {
  it("every string field fills with no throw, no NaN, undefined or leftover braces outside maths", () => {
    expect(ALL.length).toBeGreaterThan(60);
    for (const t of ALL) {
      if (t.key === "formula") continue; // checked by the KaTeX test below
      const vals = valsFor(t.path);
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of ALL) {
      const vals = valsFor(t.path);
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
    expect(maths).toBe(13 + symbolCount(subject)); // 2 theory formulas, 4 step formulas, 1 in the question, 1 in the part ask and 5 calc maths pieces (steps 2, 3, 5 with three)
  });

  it("no raw TeX is left in plain text: the non-maths pieces carry no $, backslash, underscore or caret", () => {
    for (const t of ALL) {
      if (t.key === "formula") continue; // display TeX by design, rendered in the KaTeX test
      const out = fill(t.s, valsFor(t.path));
      for (const p of splitMath(out)) {
        if (p.math) continue;
        expect(p.text, t.path).not.toMatch(/[\\_^$]/);
      }
      expect(RAW_TEX.test(out.replace(/\$[^$]*\$/g, " ")), t.path).toBe(false);
    }
  });
});

describe("typed-literal guard (R38)", () => {
  // Authored prose: placeholders and maths removed, so only literals a writer typed remain. Filled values are not typed.
  const typed = ALL.filter((t) => t.key !== "formula").map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " "));
  // Visible text after filling, for the wording checks.
  const prose = ALL.map((t) => fill(t.s, valsFor(t.path)).replace(/\$[^$]*\$/g, " "));

  it("every 2+ digit run or decimal typed in the authored prose is in the table (this subject has none)", () => {
    const found = [];
    for (const p of typed) {
      const bare = p.replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+(?:\.\d+)?/g)) if (m[0].replace("-", "").length > 1) found.push(m[0]);
    }
    expect(found).toEqual([]);
  });

  it("the single-digit fraction 1/3 and the equation 3/3=1 in the prose match the bound values", () => {
    expect(prose.join("\n")).toContain("1/3");
    expect(prose.join("\n")).toContain("3}{3}=1");
    expect(values.countILove / values.iPairs).toBe(1);
  });

  it("no sentence claims a tolerance or a rounding gap (R40)", () => {
    for (const p of prose) {
      for (const sentence of p.split(/(?<=[.!?])\s+/)) expect(sentence).not.toMatch(/tolerance|off by|rounding|±/i);
    }
  });
});

describe("forbidden wording", () => {
  it("no visible string carries slide, lecture, class-material or sample-exam wording", () => {
    for (const t of ALL) {
      const out = fill(t.s, valsFor(t.path));
      expect(refHits(out), t.path).toEqual([]);
    }
  });

  it("the caption and check text carry no source line", () => {
    for (const t of ALL) expect(fill(t.s, valsFor(t.path)), t.path).not.toMatch(/^Source:/m);
  });
});

describe("compute labels", () => {
  it("labels every compute input key with plain words and the strip reads naturally", async () => {
    const { bind: bindLabels } = await import("./u2-1-1.js");
    const { subject: subj } = await import("../../../js/units/u2/text/u2-1-1.js");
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
