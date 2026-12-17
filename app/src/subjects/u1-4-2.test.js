// 1.4.2 NER and WSD: binding values, content rules, exam checks and the typed-literal guard (test brief, subject part).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u1/text/u1-4-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u1-4-2.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;

// Independent reference (plain JS, not js/core): BIO scan and Lesk on the two example sentences.
const STOP = new Set(subject.data.lesk.stopWords);
const refWords = (s) => s.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) ?? [];
const refContext = (sentence, target) => refWords(sentence).filter((w) => !STOP.has(w) && w !== target);
const refLesk = (ctx, glosses) => {
  const uniq = [...new Set(ctx)];
  const out = {};
  for (const [id, gloss] of Object.entries(glosses)) {
    const g = new Set(refWords(gloss).filter((w) => !STOP.has(w)));
    out[id] = uniq.filter((w) => g.has(w));
  }
  return out;
};
const refBio = (tags) => {
  const c = { B: 0, I: 0, O: 0 };
  for (const t of tags) c[t === "O" ? "O" : t[0]] += 1;
  return c;
};
const GLOSS = Object.fromEntries(subject.data.lesk.senses.map((s) => [s.id, s.gloss]));
const ID1 = "bank-1";
const ID2 = "bank-2";
const ALT = { sentence: "She sat on the bank of the river and watched the water.", target: "bank" };

describe("bind(subject): raw values against an independent reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves are display text only", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(30);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.s).length).toBeGreaterThan(15);
  });

  it("apple: 12 tokens, B 4 / I 2 / O 6, 4 entities, 6 non-O tokens (re-derived from the tags)", () => {
    const tags = subject.data.bio.examples[0].tags;
    const c = refBio(tags);
    expect(values.apple.n).toBe(12);
    expect(values.apple.counts).toEqual(c);
    expect(c).toEqual({ B: 4, I: 2, O: 6 });
    expect(values.apple.entities).toBe(c.B);
    expect(values.apple.nonO).toBe(12 - c.O);
    expect(values.apple.nonO).toBe(6);
  });

  it("apple spans are the four entities with their types and token offsets", () => {
    expect(values.apple.spans.map((e) => [e.type, e.start, e.end, e.text])).toEqual([
      ["ORG", 0, 2, "Apple Inc."],
      ["PER", 5, 7, "Steve Jobs"],
      ["LOC", 8, 9, "Cupertino"],
      ["DATE", 10, 11, "1976"],
    ]);
  });

  it("sundar (exam): 3 B, 3 I, 3 O, 3 entities", () => {
    const c = refBio(subject.data.bio.examples[1].tags);
    expect(values.sundar.counts).toEqual(c);
    expect(c).toEqual({ B: 3, I: 3, O: 3 });
    expect(values.sundar.entities).toBe(3);
  });

  it("dep: Lesk scores 1 and 0 on exact match, 2 and 0 with word forms, sense 1 chosen", () => {
    const ctx = refContext(subject.data.lesk.examples[0].sentence, "bank");
    expect(ctx).toEqual(["deposited", "money"]);
    const plain = refLesk(ctx, GLOSS);
    expect(plain[ID1]).toEqual(["money"]);
    expect(plain[ID2]).toEqual([]);
    expect(values.dep.score1).toBe(plain[ID1].length);
    expect(values.dep.score2).toBe(plain[ID2].length);
    expect(values.dep.score1).toBe(1);
    expect(values.dep.score2).toBe(0);
    expect(values.dep.chosenNo).toBe(1);
    // Word-form mode: deposited and deposits share the stem deposit, so sense 1 gets a second match.
    expect(values.dep.stem1).toBe(2);
    expect(values.dep.stem2).toBe(0);
    expect(values.dep.stemWord).toBe("deposit");
    expect(values.dep.stemmed).toBe("deposited");
    expect(values.dep.stemGloss).toBe("deposits");
  });

  it("dep roles: 3 stop words (i, in, the), 1 target (bank), 2 context words, read from the sentence", () => {
    const roles = values.dep.words.map((x) => [x.w, x.role]);
    expect(roles).toEqual([
      ["i", "stop word"],
      ["deposited", "context"],
      ["money", "context"],
      ["in", "stop word"],
      ["the", "stop word"],
      ["bank", "target"],
    ]);
    expect(values.dep.words.filter((x) => x.role === "stop word")).toHaveLength(3);
    expect(values.dep.words.filter((x) => x.role === "context")).toHaveLength(2);
  });

  it("river (exam): context 4 words, overlaps 2 and 1", () => {
    const ctx = refContext(subject.data.lesk.examples[1].sentence, "bank");
    expect(ctx).toEqual(["river", "lends", "money", "fisherman"]);
    const r = refLesk(ctx, GLOSS);
    expect(r[ID1]).toEqual(["lends", "money"]);
    expect(r[ID2]).toEqual(["river"]);
    expect(values.river).toEqual({ score1: 2, score2: 1, contextSize: 4 });
  });

  it("compute example (alt): overlaps 0 and 2, 4 context words, 3 with stop words left in", () => {
    const ctx = refContext(ALT.sentence, ALT.target);
    expect(ctx).toEqual(["sat", "river", "watched", "water"]);
    const r = refLesk(ctx, GLOSS);
    expect(r[ID1]).toEqual([]);
    expect(r[ID2]).toEqual(["river", "water"]);
    expect(values.alt.score1).toBe(0);
    expect(values.alt.score2).toBe(2);
    expect(values.alt.contextSize).toBe(4);
    // Mistake path: no stop-word removal, and the gloss keeps its own stop words (of, the).
    const noStop = refWords(ALT.sentence).filter((w) => w !== ALT.target);
    const glossAll = refWords(GLOSS[ID2]);
    const keep = new Set(noStop.filter((w) => glossAll.includes(w)));
    expect([...keep].sort()).toEqual(["of", "river", "water"]);
    expect(values.alt.keepStops2).toBe(keep.size);
    expect(values.alt.keepStops2).toBe(3);
  });

  it("ram toy: 2 people when tagged B-PER B-PER O, 1 person when tagged B-PER I-PER O", () => {
    expect(values.ram.tokens).toEqual(["Ram", "Sita", "arrived"]);
    expect(values.ram.start).toEqual(["B-PER", "B-PER", "O"]);
    expect(values.ram.twoCount).toBe(2);
    expect(values.ram.oneCount).toBe(1);
  });

  it("exam checker keys are the expected flat answers", () => {
    expect(values.sundarCounts).toEqual([3, 3]);
    expect(values.riverOverlap).toEqual([2, 1]);
  });
});

describe("bind(subject): compute question", () => {
  it("compute input is the alternative sentence and target", () => {
    expect(compute.input).toEqual(ALT);
  });

  it("options are 4 finite numbers, distinct at 4 decimals, sorted ascending", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    expect(compute.options).toEqual([...compute.options].sort((a, b) => a - b));
    expect(new Set(compute.options.map((n) => n.toFixed(4))).size).toBe(4);
    expect(compute.options).toEqual([0, 2, 3, 4]);
  });

  it("the correct value (recomputed: sense 2 overlap on the alt sentence) appears once, at the index check[4].answer gives", () => {
    const ctx = refContext(ALT.sentence, ALT.target);
    const correct = refLesk(ctx, GLOSS)[ID2].length;
    expect(compute.options.filter((n) => n === correct)).toHaveLength(1);
    expect(compute.options.indexOf(correct)).toBe(subject.check[4].answer);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question (index 4), and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([3, 0, 2, 3, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question and its options and whys fill with the bound values", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
  });

  it("the correct option is not the strictly longest by more than 25 percent (text options; the compute question is numeric)", () => {
    // The pattern file has no such rule (see test report). Applied here as: correct length <= 1.25 x longest distractor.
    subject.check.forEach((q, i) => {
      if (q.compute) return;
      const lens = q.options.map((o) => fill(o, values).length);
      const correctLen = lens[q.answer];
      const longestOther = Math.max(...lens.filter((_, j) => j !== q.answer));
      expect(correctLen, `check ${i}: correct ${correctLen} vs longest other ${longestOther}`).toBeLessThanOrEqual(1.25 * longestOther);
    });
  });

  it("the compute question's explanations use the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    const why = subject.check[4].why.map((w) => fill(w, vals));
    expect(why[1]).toContain("Sense 2 shares river and water, so its overlap is 2.");
    expect(why[2]).toContain("3 comes from leaving the stop words in");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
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
    expect(maths).toBeGreaterThanOrEqual(1);
  });

  it("the calc steps and See captions fill with the real numbers", () => {
    expect(fill(subject.workItOut.steps[0].calc, values)).toContain("12 tokens, tagged: Apple B-ORG, Inc. I-ORG, was O, founded O, by O, Steve B-PER, Jobs I-PER, in O, Cupertino B-LOC, in O, 1976 B-DATE, . O");
    expect(fill(subject.seeIt.steps[2].caption, values)).toBe("Count the B tags: 4 entities, not the 6 tokens that are not O.");
    expect(fill(subject.seeIt.steps[7].caption, values)).toBe("Matching word forms, deposited and deposits count as one match: the overlaps become 2 and 0.");
  });

  it("workItOut has 7 steps and seeIt has 8 captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(8);
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("two numeric parts carry the expected keys: sundarCounts and riverOverlap", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.1", "1.1"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["sundarCounts", "riverOverlap"]);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = at(values, x.pt.check.expectedKey);
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 1 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("typed answers: '3, 3' passes sundarCounts, '2, 1' passes riverOverlap, and '3, 2' fails", () => {
    expect(checkAnswer("3, 3", at(values, "sundarCounts")).ok).toBe(true);
    expect(checkAnswer("2, 1", at(values, "riverOverlap")).ok).toBe(true);
    expect(checkAnswer("3, 2", at(values, "sundarCounts")).ok).toBe(false);
    expect(checkAnswer("2, 2", at(values, "riverOverlap")).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    expect(fill(subject.exam[0].parts[1].check.steps[0], values)).toBe("Count the B tags: 3 B tags, so 3 entities.");
    expect(fill(subject.exam[1].parts[1].check.steps[1], values)).toBe(
      "Sense 1 shares lends and money: 2. Sense 2 shares river: 1.",
    );
  });
});

// Typed literals that the writer lists, each with the bound value it must equal. The table is the whole list.
const TYPED = [
  ["12", "apple.n"],
  ["4", "apple.counts.B"],
  ["2", "apple.counts.I"],
  ["6", "apple.nonO"],
  ["3", "sundar.entities"],
  ["1", "dep.score1"],
  ["0", "dep.score2"],
  ["3", "sundar.counts.O"],
  ["2", "river.score1"],
  ["1", "river.score2"],
  ["4", "river.contextSize"],
];

// Writer's own prose: the Apple and Sundar sentences are data (and carry years), so they are blanked before the scan.
const DATA_SENTENCES = [subject.data.bio.examples[0].sentence, subject.data.bio.examples[1].sentence, ...subject.data.lesk.examples.map((e) => e.sentence)];
const prose = () => {
  const out = [];
  for (const t of texts(subject)) {
    if (t.path.startsWith("s.check")) continue;
    let s = t.s.replace(/\{\{[^}]*\}\}/g, " ");
    for (const d of DATA_SENTENCES) s = s.replaceAll(d, " ");
    out.push({ ...t, bare: s });
  }
  return out;
};

describe("typed-literal guard (R38)", () => {
  const all = prose();
  const joined = all.map((t) => t.bare).join("\n");

  it("every 2+ digit run and decimal in the prose equals a bound value it stands for", () => {
    const runs = new Set();
    for (const t of all) for (const m of t.bare.matchAll(/\d+(?:\.\d+)?/g)) if (m[0].length > 1) runs.add(m[0]);
    // Allowed non-count runs: "(10 marks)" headings, and the years 1976 and 2025 that sit inside the example sentences.
    for (const ok of ["10", "1976", "2025"]) runs.delete(ok);
    expect([...runs].sort()).toEqual(["12"]);
    expect(values.apple.n.toString()).toBe("12");
  });

  it("each listed typed literal occurs in the prose and equals its bound value", () => {
    for (const [lit, path] of TYPED) {
      expect(joined.includes(lit), lit).toBe(true);
      expect(String(at(values, path)), `${lit} vs ${path}`).toBe(lit);
    }
  });

  it("the prose states the expected counts: 4 B tags, 4 entities, 2 I tags, 6 non-O tokens, 3 entities, 3 tokens are O", () => {
    for (const phrase of ["4 B tags", "4 entities", "2 I tags", "6 non-O tokens", "3 entities", "3 tokens are O"]) {
      expect(joined.includes(phrase) || subject.exam.some((p) => p.parts.some((pt) => pt.answer?.includes(phrase))), phrase).toBe(true);
    }
  });

  it("reworded claim: the new 'Pretrained tools still err' wording is present and the unverifiable NLTK/spaCy claim is absent", () => {
    expect(joined).toContain("Pretrained tools still err: a tool can label a person as an organization, or a company as a person.");
    expect(joined).not.toMatch(/NLTK|spaCy/);
    expect(joined).not.toMatch(/Musk an organization|SpaceX a person/);
  });

  it("no sentence claims a tolerance or a rounding gap", () => {
    for (const t of all) {
      for (const sentence of t.bare.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by \d|rounding|±/i);
      }
    }
  });
});

describe("forbidden wording and raw TeX", () => {
  it("no visible string names slides, lectures, the sample exam, or leaves raw TeX outside maths", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const visible = fill(t.s, vals).replace(/\$[^$]*\$/g, " ");
      expect(visible, t.path).not.toMatch(SLIDE_REF);
      expect(visible, t.path).not.toMatch(EXAM_REF);
      expect(visible, t.path).not.toMatch(RAW_TEX); // symbols.*.sym is $...$ maths, stripped like any inline maths
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u1-4-2.js")).not.toMatch(/units\/u1\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u1/text/u1-4-2.js")).not.toMatch(/^import\s/m);
  });
});

describe("compute strip labels", () => {
  it("labels cover every compute input key with short plain words", () => {
    const { compute: c } = bind(subject);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    for (const v of Object.values(c.labels)) {
      expect(v).toMatch(/^[a-z]+( [a-z]+){0,3}$/i);
      expect(v).toBe(v.trim());
    }
  });
});
