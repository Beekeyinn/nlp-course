// 5.1.1 pretraining and fine-tuning: binding values, content rules, compute question, typed-literal guard (R38, R40), forbidden wording and Unit 5 number display.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { bigramProb, LM_CORPUS, lmTokens, trainBigram } from "../../../js/core/lm.js";
import { optionText } from "../sections/Check.jsx";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u5/text/u5-1-1.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u5-1-1.js";
import { strLeaves, texts, rawLeaves, valsForPath } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");
const thousands = (n) => n.toLocaleString("en-US");

// Closed forms for BERT-base (12 layers, width 768, feed-forward 3072, vocabulary 30522), typed here, not taken from js/core.
const D = 768;
const F = 3072;
const L = 12;
const V = 30522;
const ATTN = 4 * D * D; // 2,359,296
const FF = 2 * D * F; // 4,718,592
const PER = ATTN + FF; // 7,077,888
const BODY = L * PER; // 84,934,656
const EMB = V * D; // 23,440,896
const TOTAL = BODY + EMB; // 108,375,552

const bound = bind(subject);
const { values, compute } = bound;
const visibleOf = (path) => fill(texts(subject).find((t) => t.path === path).s, valsForPath(path, subject, bound));
const filled = () => texts(subject).map((t) => ({ ...t, out: fill(t.s, valsForPath(t.path, subject, bound)) }));
// Every string a student can read: authored prose (filled, display formulas excluded) plus the bound display strings.
const visible = () => [...filled().filter((t) => t.key !== "formula" && t.key !== "tex").map((t) => t.out), ...strLeaves(values.s), ...strLeaves(values.f), ...strLeaves(values.c)];
const theoryText = () => JSON.stringify(subject.theory);

// Toy bigram, re-derived here from the core primitives (not from the writer's report).
const model = trainBigram(LM_CORPUS);
const toyWords = lmTokens("the cat sat on the mat .");
const toyIds = toyWords.map((w) => model.vocab.indexOf(w));
const toyScore = (w) => bigramProb(model, "the", w) * bigramProb(model, w, ".");
const toyZ = model.vocab.slice(1).reduce((s, w) => s + toyScore(w), 0);
const P_MAT = toyScore("mat") / toyZ;

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("matches the BERT-base golden counts from closed forms: 2,359,296; 4,718,592; 84,934,656; 23,440,896; 108,375,552", () => {
    expect(values.layers).toBe(12);
    expect(values.dModel).toBe(768);
    expect(values.dff).toBe(3072);
    expect(values.vocab).toBe(30522);
    expect(values.attn).toBe(2359296);
    expect(values.ff).toBe(4718592);
    expect(values.perLayer).toBe(7077888);
    expect(values.body).toBe(84934656);
    expect(values.emb).toBe(23440896);
    expect(values.total).toBe(108375552);
    expect(values.attn).toBe(ATTN);
    expect(values.total).toBe(TOTAL);
    expect(values.attnAll).toBe(L * ATTN);
    expect(values.ffAll).toBe(L * FF);
  });

  it("the three shares of the total print 26.12, 52.25 and 21.63 percent, and sum to 100", () => {
    const pa = (100 * (L * ATTN)) / TOTAL;
    const pf = (100 * (L * FF)) / TOTAL;
    const pe = (100 * EMB) / TOTAL;
    expect(values.s.pAttn).toBe(pa.toFixed(2));
    expect(values.s.pFf).toBe(pf.toFixed(2));
    expect(values.s.pEmb).toBe(pe.toFixed(2));
    expect(values.s.pAttn).toBe("26.12");
    expect(values.s.pFf).toBe("52.25");
    expect(values.s.pEmb).toBe("21.63");
    expect(Number(values.s.pAttn) + Number(values.s.pFf) + Number(values.s.pEmb)).toBeCloseTo(100, 2);
  });

  it("one gradient step on the toy weight: 0.5 - 2e-5 x 0.8 = 0.499984, change 0.000016, 0.0032 percent of the weight", () => {
    const after = 0.5 - 2e-5 * 0.8;
    expect(values.step.after).toBeCloseTo(after, 12);
    expect(values.s.w).toBe("0.500000");
    expect(values.s.grad).toBe("0.8");
    expect(values.s.lr).toBe("0.00002"); // plain decimal, never e-notation (D1 fix)
    expect(values.s.wNew).toBe("0.499984");
    expect(values.s.wChange).toBe("0.000016");
    expect(values.f.pctChange).toBe((((0.5 - after) / 0.5) * 100).toFixed(4));
    expect(values.f.pctChange).toBe("0.0032");
  });

  it("the new head is 768 x 3 + 3 = 2307 numbers, 0.0021 percent of the backbone", () => {
    expect(values.classes).toBe(3);
    expect(values.headN).toBe(D * 3 + 3);
    expect(values.headN).toBe(2307);
    expect(values.f.headPct).toBe(((100 * 2307) / TOTAL).toFixed(4));
    expect(values.f.headPct).toBe("0.0021");
  });

  it("LoRA on a 4096 by 4096 matrix, rank 8, two matrices in 32 layers: 65,536 per matrix, 4,194,304 of 1,073,741,824 (0.3906 percent)", () => {
    expect(values.lo.perMatrix).toBe(8 * 4096 + 8 * 4096);
    expect(values.lo.perMatrix).toBe(65536);
    expect(values.lo.total).toBe(65536 * 2 * 32);
    expect(values.lo.total).toBe(4194304);
    expect(values.lo.adapted).toBe(4096 * 4096 * 2 * 32);
    expect(values.lo.adapted).toBe(1073741824);
    expect(values.f.lo.totalPct).toBe(((100 * 4194304) / 1073741824).toFixed(4));
    expect(values.f.lo.totalPct).toBe("0.3906");
    expect(values.c.lo.perMatrix).toBe("65,536");
    expect(values.c.lo.total).toBe("4,194,304");
    expect(values.c.lo.adapted).toBe("1,073,741,824");
  });

  it("the toy bigram gives the hidden word mat probability 0.1024 and loss 2.2789: p to 4 dp first, then minus ln of that p", () => {
    expect(values.nTok).toBe(7);
    expect(values.hiddenId).toBe(5);
    expect(values.pHidden).toBe(Number(P_MAT.toFixed(4)));
    expect(values.lossHidden).toBeCloseTo(-Math.log(Number(P_MAT.toFixed(4))), 12);
    expect(values.lossHidden).toBeCloseTo(2.278869, 6);
    expect(values.f.pHidden).toBe("0.1024");
    expect(values.f.lossHidden).toBe("2.2789");
    expect(toyIds).toEqual([1, 2, 3, 4, 1, 5, 6]);
    expect(values.see.ids).toEqual(toyIds);
  });

  it("the labelled fine-tuning example tokenises to ids 1 2 28 1 13 6 with label positive", () => {
    expect(values.s.fineIds).toBe("1 2 28 1 13 6");
    expect(values.fineN).toBe(6);
    expect(values.s.fineLabel).toBe("positive");
    expect(values.see.fineIds).toEqual(lmTokens("the cat likes the fish .").map((w) => model.vocab.indexOf(w)));
  });

  it("the facts are raw numbers under facts.*, carry a cite, and the published size stays apart from the count", () => {
    expect(values.facts.bertBasePublished.value).toBe(110000000);
    expect(values.s.bertPub).toBe("110 million");
    expect(values.facts.fineTuneLr.value).toBe(2e-5);
    expect(values.facts.bertBasePublished.cite.length).toBeGreaterThan(10);
    expect(values.facts.fineTuneLr.cite.length).toBeGreaterThan(10);
    expect(values.total).not.toBe(values.facts.bertBasePublished.value);
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds 4-decimal strings for printed fractions, and integers stay plain", () => {
    expect(values.f.pHidden).toMatch(/^\d\.\d{4}$/);
    expect(values.f.headPct).toMatch(/^\d\.\d{4}$/);
    expect(values.f.dModel).toBe("768");
    expect(values.f.layers).toBe("12");
    expect(values.f.headN).toBe("2307");
  });

  it("values.c holds thousands strings for counts of 10,000 and up, and plain strings below that", () => {
    expect(values.c.total).toBe("108,375,552");
    expect(values.c.body).toBe("84,934,656");
    expect(values.c.emb).toBe("23,440,896");
    expect(values.c.vocab).toBe("30,522");
    expect(values.c.attn).toBe("2,359,296");
    expect(values.c.ff).toBe("4,718,592");
    expect(values.c.perLayer).toBe("7,077,888");
  });

  it("compute input is the encoder alternative (6 layers, width 512, feed-forward 2048, vocabulary 30000) and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ layers: 6, dModel: 512, dff: 2048, vocab: 30000 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("the correct total, from the input in the test, is the one option at index 2 (34,234,368) and the other three are the named slips", () => {
    const { layers: Lc, dModel: Dc, dff: Fc, vocab: Vc } = compute.input;
    const right = Lc * (4 * Dc * Dc + 2 * Dc * Fc) + Vc * Dc;
    const noEmb = Lc * (4 * Dc * Dc + 2 * Dc * Fc); // layers alone
    const threeAttn = Lc * (3 * Dc * Dc + 2 * Dc * Fc) + Vc * Dc;
    const threeFf = Lc * (4 * Dc * Dc + 3 * Dc * Fc) + Vc * Dc;
    expect(right).toBe(34234368);
    expect(compute.options).toEqual([noEmb, threeAttn, right, threeFf]);
    expect(compute.options.filter((n) => n === right)).toHaveLength(1);
    expect(compute.options.map(String)).toEqual(["18874368", "32661504", "34234368", "40525824"]);
    expect(subject.check[2].answer).toBe(2);
  });

  it("compute options are distinct, and the compute labels cover the input keys as plain words", () => {
    expect(new Set(compute.options).size).toBe(4);
    const { input, labels } = compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z][a-z -]*$/);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 2, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, true, false, false]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 2, 0, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each why starts Correct at the keyed option and Not correct everywhere else", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("the correct option is at most 1.25 times the mean length of the other three (addendum 13)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const opts = q.options.map((o) => fill(o, vals));
      const others = opts.filter((_, j) => j !== q.answer);
      const mean = others.reduce((s, o) => s + o.length, 0) / others.length;
      expect(opts[q.answer].length / mean, `check ${i}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("workItOut has ten steps and seeIt has nine captions, one per stage of the See figure", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(10);
    expect(subject.seeIt.steps).toHaveLength(9);
  });

  it("the intuition text is at most 80 words, not counting inline maths", () => {
    const plain = fill(subject.intuition.text, values).replace(/\$[^$]*\$/g, " ");
    expect(plain.trim().split(/\s+/).length).toBeLessThanOrEqual(80);
  });

  it("no theory item is longer than 60 words", () => {
    for (const block of subject.theory) for (const p of block.points) expect(p.split(/\s+/).length, p).toBeLessThanOrEqual(60);
  });

  it("every string field fills against the bound values, with no leftover braces, undefined or NaN", () => {
    const all = filled();
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      expect(t.out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN|null|Infinity/);
    }
  });

  it("no rendered text keeps a stray dollar sign or a placeholder after the maths is removed", () => {
    for (const t of filled()) {
      if (t.key === "formula" || t.key === "tex") continue;
      const outside = t.out.replace(/\$[^$]*\$/g, "");
      expect(outside, t.path).not.toMatch(/\$|\{\{/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError, and speaks without raw TeX", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    const speaks = (tex, path) => {
      const spoken = speakTex(tex);
      expect(spoken.trim(), `${path}: ${tex}`).not.toBe("");
      expect(spoken, `${path}: ${tex}`).not.toMatch(/\\/);
    };
    let maths = 0;
    for (const t of filled()) {
      if (t.key === "formula" || t.key === "tex") {
        expect(() => render(t.out, true), t.path).not.toThrow();
        speaks(t.out, t.path);
        maths += 1;
        continue;
      }
      expect((t.out.match(/\$/g) ?? []).length % 2, t.path).toBe(0);
      for (const p of splitMath(t.out)) {
        if (!p.math) continue;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
        speaks(p.text, t.path);
        maths += 1;
      }
    }
    expect(maths).toBeGreaterThanOrEqual(11); // the calc and why lines carry 11 maths segments, all counted
  });

  it("the See caption count equals the nine stages drawn by the figure, and no caption says the model learned or understood", () => {
    expect(subject.seeIt.steps.length).toBe(9);
    for (const s of subject.seeIt.steps) expect(s.caption).not.toMatch(/\b(learned|understands?|trained)\b/i);
  });
});

// R38: every typed number in the prose matches a bound value (or a closed form written in this test).
describe("typed-literal guard (R38)", () => {
  it("the theory's typed numbers equal the closed forms for BERT-base and the stated learning rate", () => {
    const t = theoryText();
    expect(t).toContain("12 layers of width d = 768");
    expect(t).toContain("feed-forward width 3072");
    expect(t).toContain(`4d² = ${thousands(ATTN)} attention numbers`);
    expect(t).toContain(`2·768·3072 = ${thousands(FF)} feed-forward numbers`);
    expect(t).toContain(`Twelve layers give ${thousands(BODY)}.`);
    expect(t).toContain(`A ${thousands(V)}-token embedding table adds ${thousands(EMB)}: about 108 million in total.`);
    expect(t).toContain("The published BERT-base size is about 110 million.");
    expect(t).toContain("such as {{s.lr}}"); // raw placeholder; the filled sentence is pinned below
    expect(Math.round(TOTAL / 1e6)).toBe(108);
    expect(Math.round(values.facts.bertBasePublished.value / 1e6)).toBe(110);
  });

  it("every 2+ digit number or decimal in the theory, intuition, See captions and Check prose is one of the typed values", () => {
    const allowed = new Set(["12", "768", "3072", "2,359,296", "4,718,592", "84,934,656", "30,522", "23,440,896", "108", "110", "0.00002", "2", "3", "5", "6", "7", "8", "9", "10"]);
    const prose = [
      ...texts(subject).filter((t) => /^s\.(theory|intuition|seeIt|check)\b/.test(t.path) && t.key !== "formula" && t.key !== "tex"),
    ];
    const found = [];
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d[\d,]*(?:\.\d+)?(?:e[-+]?\d+)?(?![\w])/g)) {
        const lit = m[0].replace(/,$/, "");
        const multi = /\d{2}/.test(lit) || /\./.test(lit) || /e[-+]/.test(lit);
        if (multi && !allowed.has(lit)) found.push(`${lit} @ ${t.path}`);
      }
    }
    expect(found, found.join("; ")).toEqual([]);
  });

  it("the work-it-out calc has no typed digits outside {{ }} placeholders or maths, apart from one-digit counts", () => {
    for (const step of subject.workItOut.steps) {
      const bare = `${step.label} ${step.calc} ${step.why}`.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
      expect(bare.match(/\d{2,}|\d\.\d/g) ?? [], step.label).toEqual([]);
    }
  });

  it("the learning rate is the bound fact, printed as the plain decimal 0.00002 (D1 fix)", () => {
    expect(values.s.lr).toBe((2e-5).toFixed(5));
    expect(values.facts.fineTuneLr.value).toBe(2e-5);
    expect(values.s.lr).not.toMatch(/[eE]/);
  });

  it("the Fine-tuning theory line is gradient descent with the Adam clause and the filled rate (D1 and Adam fixes)", () => {
    const line = filled().find((t) => t.s.includes("gradient descent")).out;
    expect(line).toBe("It is gradient descent (BERT's paper used the Adam variant) with a small learning rate such as 0.00002.");
    expect(line).not.toContain("ordinary gradient descent");
  });

  it("the checkpoint wording is the reworded claim: the checkpoint stores the weights, every loaded weight (D3 fix)", () => {
    const all = filled().map((t) => t.out).join("\n");
    expect(all).toContain("the checkpoint stores the weights; for BERT-base the main matrices hold 108,375,552 numbers by the count, not from the toy.");
    expect(all).toContain("so every loaded weight starts at its pretrained value.");
    expect(all).not.toContain("stores every weight");
    expect(all).not.toContain("every weight starts at its pretrained value");
  });

  it("reworded claims: the new wording is present and the false old wording is absent (R40)", () => {
    const t = theoryText();
    // Old: "runs per task and is cheap"; new: costs far less than pretraining.
    expect(t).toContain("it runs per task and costs far less than pretraining");
    expect(t).not.toContain("and is cheap");
    // Old: "billions of training examples"; new: a very large set.
    expect(t).toContain("a very large set of training examples");
    expect(t).not.toContain("billions of training examples");
    // Old: "needs thousands of labelled examples, not millions".
    expect(t).toContain("often needs far fewer labelled examples than training from scratch would");
    expect(t).not.toContain("thousands of labelled examples");
    // Old: "30,522-word embedding table"; BERT's vocabulary is WordPiece tokens.
    expect(t).toContain("A 30,522-token embedding table");
    expect(t).not.toContain("30,522-word");
    // Old: "weeks on many accelerators, run once, high learning rate".
    expect(t).toContain("days to months on many accelerators depending on the model");
    expect(t).toContain("usually a larger learning rate than fine-tuning");
    expect(t).not.toContain("weeks on many accelerators");
    expect(t).not.toContain("high learning rate");
    // Old: "minutes to hours"; new: "often minutes to hours".
    expect(t).toContain("often minutes to hours");
  });

  it("the intuition text prints the bound shares, in words that never join the count and the published size", () => {
    const intuition = visibleOf("s.intuition.text");
    expect(intuition).toContain("a vocabulary of 30,522 tokens");
    expect(intuition).toContain("the count is 108,375,552");
    expect(intuition).toContain("attention holds 26.12%, feed-forward 52.25% and the embedding table 21.63%");
  });
});

describe("counted and published sizes (Unit 5 extra 1)", () => {
  it("counted and published never share a sentence or a line", () => {
    for (const s of visible()) {
      for (const piece of s.split(/[.!?\n]/)) {
        const counted = /108,375,552|108 million|84,934,656|23,440,896/.test(piece);
        const published = /published|110 million/.test(piece);
        expect(counted && published, piece).toBe(false);
      }
    }
  });

  it("the cite never appears in any visible string", () => {
    const cites = [values.facts.bertBasePublished.cite, values.facts.fineTuneLr.cite];
    const seen = visible().join("\n");
    for (const c of cites) expect(seen).not.toContain(c);
    expect(seen).not.toMatch(/arXiv|1810\.04805|Devlin|appendix A\.3/);
  });
});

describe("check questions", () => {
  it("every check question, option and reason fills with the bound values (the compute question with its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value for \{\{input\.layers\}\}/);
  });

  it("the compute question shows its fixed input and its keyed option is the printed 34234368", () => {
    const q = subject.check[2];
    expect(fill(q.q, { ...values, input: compute.input })).toBe(
      "An encoder has 6 layers, model width 512, feed-forward width 2048 and a vocabulary of 30000 tokens. How many numbers do its layers and embedding table hold? Ignore biases and norms.",
    );
    expect(fill(q.why[2], { ...values, input: compute.input })).toContain("34234368");
    expect(String(compute.options[q.answer])).toBe("34234368");
  });

  it("the keyed Q5 answer names the new task head, and Q2 keys the option about overwriting the checkpoint", () => {
    expect(subject.check[4].options[1]).toContain("new task head");
    expect(subject.check[1].options[3]).toContain("Big steps overwrite");
  });
});

describe("exam and practise", () => {
  it("5.1.1 has no exam and no trainer, so it shows Theory, Intuition, Work it out, See it and Check only", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
    expect(Object.keys(subject).sort()).toEqual(["check", "data", "id", "intuition", "seeIt", "theory", "title", "workItOut"].sort());
  });
});

describe("forbidden wording and toy honesty", () => {
  it("no visible string carries class-material, slide or sample-exam wording (SLIDE_REF, EXAM_REF)", () => {
    for (const s of visible()) {
      expect(s, s).not.toMatch(SLIDE_REF);
      expect(s, s).not.toMatch(EXAM_REF);
    }
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("no visible string shows raw TeX (RAW_TEX, or a backslash outside a $...$ segment)", () => {
    for (const s of visible()) {
      const outside = s.replace(/\$[^$]*\$/g, "");
      expect(outside, s).not.toMatch(/\\/);
      expect(outside, s).not.toMatch(RAW_TEX);
    }
  });

  it("the toy is never called learned, understanding or trained (Unit 5 extra 3)", () => {
    for (const s of visible()) expect(s, s).not.toMatch(/\b(learned|understands?|trained)\b/i);
  });

  it("the visible strings never print a 0.0000 where a tiny value is meant (Unit 5 extra 4)", () => {
    for (const s of visible()) expect(s, s).not.toMatch(/(?<![\d.])0\.0000(?!\d)/);
  });

  // Unit 5 number display forbids e- and e+ in visible strings. Fixed (D1): the rate prints 0.00002 everywhere.
  it("no visible string uses scientific notation e- or e+ (D1 fix: the rate prints 0.00002)", () => {
    for (const s of visible()) expect(s, s).not.toMatch(/\d[eE][-+]\d/);
  });

  it("the single-step text names the 0.8 gradient as a toy value", () => {
    expect(visibleOf("s.workItOut.steps.6.calc")).toContain("(a toy value)");
  });
});

describe("registry and wiring", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u5-1-1.js");
    expect(body).not.toMatch(/units\/u5\/text/);
  });

  it("registry loads { subject, bind } for u5-1-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u5-1-1");
  });
});

// R69 convention (DESIGN.md:516): whole-number Check options print plain via Check.jsx optionText, so bare counts are the rule.
describe("number format in the compute question (R69)", () => {
  it("every compute option prints as a plain whole number through optionText, and the keyed one is 34234368", () => {
    const printed = compute.options.map((n) => optionText(n));
    for (const s of printed) expect(s).toMatch(/^\d+$/);
    expect(printed).toEqual(["18874368", "32661504", "34234368", "40525824"]);
    expect(printed[subject.check[2].answer]).toBe("34234368");
  });

  it("the compute stem prints its input as plain integers (30000, not 30,000)", () => {
    const stem = fill(subject.check[2].q, { ...values, input: compute.input });
    expect(stem).toContain("a vocabulary of 30000 tokens");
    expect(stem).not.toMatch(/30,000/);
  });
});

// Review pins: exact printed text, so a mutant that swaps a line, an option or a number fails.
describe("exact printed text (review pins)", () => {
  const L = (...lines) => lines.join("\n");
  const CALC = [
    L("$d$ = 768", "4·$d^2$ = 4·768·768 = 2,359,296"),
    L("$d$ = 768, $d_{ff}$ = 3072", "2·$d$·$d_{ff}$ = 2·768·3072 = 4,718,592"),
    L("one layer = 2,359,296 + 4,718,592 = 7,077,888", "$L$ = 12 layers: 12·7,077,888 = 84,934,656"),
    L("$V$ = 30,522, $d$ = 768", "30,522·768 = 23,440,896"),
    "84,934,656 + 23,440,896 = 108,375,552",
    L("BERT-base, counted: 108,375,552", "BERT-base, published: about 110 million"),
    L(
      "weight $\\theta$ = 0.500000, gradient $g$ = 0.8 (a toy value), learning rate $\\eta$ = 0.00002",
      "new $\\theta$ = 0.500000 - 0.00002·0.8 = 0.499984",
    ),
    L(
      "change = $\\eta \\cdot g$ = 0.00002·0.8 = 0.000016 (check: 0.500000 - 0.499984)",
      "share = 0.000016 / 0.500000 = 0.000032 = 0.0032%",
    ),
    L("$d$ = 768, $C$ = 3 classes", "head = 768·3 + 3 = 2307", "2307 against 108,375,552 is 0.0021%"),
    L(
      "$m$ = 4096, $k$ = 4096, $r$ = 8, $L$ = 32, $t$ = 2",
      "one matrix: 8·4096 + 8·4096 = 65,536",
      "32 layers, 2 matrices each: 32·2·65,536 = 4,194,304",
      "the adapted matrices hold 1,073,741,824, so LoRA trains 0.3906%",
    ),
  ];

  it("every Work it out step fills to its exact printed text (step 3 perLayer, step 5 total, step 8 percentage, step 9 head)", () => {
    expect(subject.workItOut.steps).toHaveLength(CALC.length);
    CALC.forEach((want, i) => expect(visibleOf(`s.workItOut.steps.${i}.calc`), `step ${i + 1}`).toBe(want));
  });

  it("every Check question keeps its option order and keyed option text", () => {
    expect(subject.check[0].options).toEqual([
      "A team of annotators labels every document before pretraining begins.",
      "The word to predict is in the text, so the text supplies its own target.",
      "The model guesses a label for each text first, then trains on its own guesses.",
      "Web pages carry topic tags, which the loss reads as class labels.",
    ]);
    const keyed = subject.check.map((q) => q.options[q.answer]);
    expect(keyed).toEqual([
      "The word to predict is in the text, so the text supplies its own target.",
      "Big steps overwrite what pretraining stored in the checkpoint.",
      "Four attention and two feed-forward matrices, plus embeddings",
      "Embedding rows follow pretraining ids, so other ids fetch the wrong vectors.",
      "The new task head attached on top of the pretrained layers",
    ]);
  });

  it("each compute why[j] names compute.options[j] as a plain whole token (no separators, R69)", () => {
    const q = subject.check[2];
    const vals = { ...values, input: compute.input };
    q.why.forEach((w, j) => {
      const token = String(compute.options[j]);
      expect(fill(w, vals), `why ${j}`).toMatch(new RegExp(`(?<![\\d,.])${token}(?![\\d,]|\\.\\d)`));
    });
    expect(fill(q.why[2], vals)).toBe(
      "Correct: one layer holds 1048576 + 2097152 = 3145728, all layers hold 18874368, and the embedding table adds 15360000, for 34234368.",
    );
  });
});

describe("cleanup pass wording (fine-tuning scope, pretraining frequency)", () => {
  it("fine-tuning is not defined as training every weight, so it holds for LoRA", () => {
    const t = theoryText();
    expect(t).not.toContain("train all weights");
    expect(t).toContain("train on the task loss");
    expect(t).toContain("Full fine-tuning trains every weight; LoRA, only small added matrices.");
  });
  it("pretraining runs once per base model, not once overall", () => {
    const t = theoryText();
    expect(t).toContain("it runs once per base model, before any task work, at high cost");
    expect(t).toContain("run once per base model");
    expect(t).not.toContain("it runs once, at high cost");
  });
  it("tokenizer spelling is consistent in the See-it captions", () => {
    const caps = subject.seeIt.steps.map((s) => s.caption).join("\n");
    expect(caps).not.toMatch(/tokeni[s]/);
    expect(caps).toContain("The tokenizer turns");
    expect(caps).toContain("is tokenized with the same");
  });
});
