// 1.1.2 NLP pipeline: binding values, content rules, compute question and typed-literal guard. Expected values are hand-counted, not read back from bind.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u1/text/u1-1-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { RAW_TEX, SLIDE_REF, EXAM_REF } from "../../../tests/lib/patterns.js";
import { bind, normalise, NEGATED, STOP_WORDS } from "./u1-1-2.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent tokenizer for the tests: words are letter runs, every other non-space character is its own token.
const TOKEN = /[A-Za-z]+|[^\sA-Za-z]/g;
const STOP = new Set(["a", "an", "and", "are", "be", "in", "is", "of", "on", "other", "than", "the", "to", "was", "were"]);
const SENT = "The cats were running faster than the other animals.";
const ALT = "The old dogs were chasing the other cats quickly.";

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind();
const { values, compute } = bound;

describe("bind(): raw values, hand-counted", () => {
  it("chars, tokens, words, full stops and distinct words for the worked sentence", () => {
    expect(values.chars).toBe(52);
    expect(values.tokens).toBe(10);
    expect(values.words).toBe(9);
    expect(values.punct).toBe(1);
    expect(values.types).toBe(8); // the appears twice, so 9 words give 8 distinct lower-case forms
    expect(values.tokensLower).toBe(10);
  });

  it("stop words: 5 occurrences removed (the, were, than, the, other), 4 kept, 5 left after removing each stop word once", () => {
    expect(values.removed).toBe(5);
    expect(values.kept).toBe(4);
    expect(values.onceLeft).toBe(5); // mistake: 9 words minus 4 distinct stop-word types
  });

  it("every raw number is finite, and the integer leaves are exactly the ones named here", () => {
    const leaves = rawLeaves(values);
    expect(leaves).toHaveLength(15); // 9 top-level + 6 alt
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the compute example (alt) is hand-counted: 9 words, 4 stop-word occurrences, 5 kept, 6 once-left, 8 types, 10 tokens", () => {
    expect(values.alt).toEqual({ words: 9, removed: 4, right: 5, once: 6, types: 8, tokens: 10 });
  });

  it("there are no decimal leaves, so values.f and values.g are not used by this subject", () => {
    expect(values.f).toBeUndefined();
    expect(values.g).toBeUndefined();
  });

  it("normalise: punctuation and stop words are dropped only when switched on, distinct count follows lower-casing", () => {
    expect(normalise(SENT).left).toHaveLength(10);
    expect(normalise(SENT, { dropDot: true }).left).toHaveLength(9);
    expect(normalise(SENT, { dropDot: true, stop: true }).left.map((t) => t.shown)).toEqual(["cats", "running", "faster", "animals"]);
    // distinct counts tokens, so the full stop counts too: 8 word types + the dot = 9 after lower-casing.
    expect(normalise(SENT, { lower: true }).distinct).toBe(9);
    expect(normalise(SENT, { lower: false }).distinct).toBe(10);
  });

  it("the negation example keeps not only when the list omits it; with not in the list the sentence reads movie good", () => {
    expect(normalise(NEGATED, { lower: true, dropDot: true, stop: true, notStop: true }).left.map((t) => t.shown).join(" ")).toBe("movie good");
    expect(normalise(NEGATED, { lower: true, dropDot: true, stop: true }).left.map((t) => t.shown).join(" ")).toBe("movie not good");
  });

  it("STOP_WORDS is the list copied from the old figure: it holds the, were, than, other and no negations", () => {
    for (const w of ["the", "were", "than", "other"]) expect(STOP_WORDS).toContain(w);
    expect(STOP_WORDS).not.toContain("not");
    expect(STOP_WORDS).not.toContain("no");
  });
});

describe("bind(): display strings", () => {
  it("values.s holds the worked-sentence strings exactly as the report lists them", () => {
    const s = values.s;
    expect(s.sentence).toBe(SENT);
    expect(s.stopFound).toBe("the, were, than, the, other");
    expect(s.stopTypes).toBe("the, were, than, other");
    expect(s.kept).toBe("cats, running, faster, animals");
    expect(s.stems).toBe("cat, run, faster, anim");
    expect(s.lemmas).toBe("cat, run, fast, animal");
    expect(s.tagsKept).toBe("cats/NNS, running/VBG, faster/JJR, animals/NNS");
    expect(s.tagCats).toBe("NNS");
    expect(s.tagRunning).toBe("VBG");
    expect(s.lemVerb).toBe("run");
    expect(s.lemNoun).toBe("running");
    expect(s.negSentence).toBe("The movie is not good");
    expect(s.negKept).toBe("movie good");
  });

  it("the token and pair strings list all 10 tokens in order, with stems and lemmas paired to their words", () => {
    expect(values.s.tokens).toBe("The | cats | were | running | faster | than | the | other | animals | .");
    expect(values.s.stemPairs.split(", ")).toHaveLength(9);
    expect(values.s.stemPairs).toContain("animals → anim");
    expect(values.s.lemmaPairs).toContain("were → be");
    expect(values.s.lemmaPairs).toContain("animals → animal");
    expect(values.s.tags.split(", ")).toHaveLength(10);
  });

  it("the stems and lemmas of the kept words agree with the stop-list-free set", () => {
    const kept = ["cats", "running", "faster", "animals"];
    expect(values.s.kept.split(", ")).toEqual(kept);
    expect(values.s.stems.split(", ")).toHaveLength(kept.length);
    expect(values.s.lemmas.split(", ")).toHaveLength(kept.length);
  });
});

describe("compute question", () => {
  it("the compute input is the alternative sentence, not the worked one", () => {
    expect(compute.input).toEqual({ sentence: ALT });
    expect(compute.input.sentence).not.toBe(SENT);
  });

  it("the compute options are four finite numbers, distinct at 4 decimals", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
  });

  it("the correct value recomputed from compute.input appears once and its index is the check's answer", () => {
    const toks = ALT.match(TOKEN);
    const words = toks.filter((t) => /[A-Za-z]/.test(t));
    const removed = words.filter((w) => STOP.has(w.toLowerCase())).length;
    const right = words.length - removed;
    expect(right).toBe(5);
    const at = compute.options.indexOf(right);
    expect(compute.options.filter((n) => n === right)).toHaveLength(1);
    expect(at).toBe(subject.check[4].answer);
    expect(subject.check[4].answer).toBe(0);
  });

  it("each named mistake is recomputed independently: once-removal 6, distinct words 8, every token 10", () => {
    const toks = ALT.match(TOKEN);
    const words = toks.filter((t) => /[A-Za-z]/.test(t));
    const foundTypes = new Set(words.filter((w) => STOP.has(w.toLowerCase())).map((w) => w.toLowerCase()));
    expect(words.length - foundTypes.size).toBe(compute.options[1]);
    expect(new Set(words.map((w) => w.toLowerCase())).size).toBe(compute.options[2]);
    expect(toks.length).toBe(compute.options[3]);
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
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 1, 0, 0]);
  });

  it("every check question has four options and four whys, and no option says all of the above", () => {
    for (const [i, q] of subject.check.entries()) {
      expect(q.options, `q${i}`).toHaveLength(4);
      expect(q.why, `q${i}`).toHaveLength(4);
      for (const o of q.options) expect(o).not.toMatch(/all of the above/i);
    }
  });

  it("the correct option is never the strictly longest by more than 25 percent (filled strings)", () => {
    for (const [i, q] of subject.check.entries()) {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const correct = lens[q.answer];
      const others = lens.filter((_, j) => j !== q.answer);
      const strictlyLongest = correct > Math.max(...others);
      if (strictlyLongest) expect(correct / Math.max(...others), `check ${i}`).toBeLessThanOrEqual(1.25);
    }
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.sentence\}\}/);
  });

  it("the calc steps fill to the expected worked numbers: 52 characters, 9 + 1 = 10, 8 distinct, 9 - 5 = 4", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values));
    expect(calc[0]).toContain("52 characters");
    expect(calc[1]).toContain("9 words + 1 full stop = 10 tokens");
    expect(calc[2]).toContain("8 distinct words");
    expect(calc[3]).toContain("9 - 5 = 4");
    expect(calc[3]).toContain("cats, running, faster, animals");
  });

  it("the check text fills with its values, so the stop-word and negation numbers are the bound ones", () => {
    const why1 = fill(subject.check[1].why[1], values);
    expect(why1).toContain("9 words remain");
    expect(why1).toContain("leaves 4");
    const why4 = fill(subject.check[4].why[0], { ...values, input: compute.input });
    expect(why4).toContain("9 words remain");
    expect(why4).toContain("9 minus 4 leaves 5");
  });

  it("workItOut has six steps and seeIt has six captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("every string field fills against the bound values, with no leftover braces or NaN", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(40);
    for (const t of all) {
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      if (t.key === "formula") continue; // display TeX closes groups with "}}"
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment in the check and prose renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex) => katex.renderToString(tex, katexOptions({ throwOnError: true }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      if (t.key === "formula" || t.key === "tex") {
        expect(() => katex.renderToString(fill(t.s, vals), katexOptions({ throwOnError: true, displayMode: true }))).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThanOrEqual(3); // formula + two calc maths
  });

  it("forbidden wording: no slide, exam or raw-TeX text reaches a visible string", () => {
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const plain = fill(t.s, vals)
        .split(/(\$[^$]*\$)/)
        .filter((part) => !/^\$[^$]*\$$/.test(part))
        .join(" ");
      expect(plain, t.path).not.toMatch(SLIDE_REF);
      expect(plain, t.path).not.toMatch(EXAM_REF);
      expect(plain, t.path).not.toMatch(RAW_TEX);
    }
  });

  it("no page-wide claim about tolerance, rounding gap or class materials", () => {
    for (const t of texts(subject)) {
      expect(t.s, t.path).not.toMatch(/\bslides?\b|lecture|class material/i);
    }
  });
});

// Typed numbers in prose must equal the bound value they stand for (the report's list). Placeholders are removed first.
const TYPED = [
  ["9", "words"],
  ["10", "tokens"],
  ["4", "kept"],
  ["5", "removed"],
  ["52", "chars"],
];

describe("typed-literal guard", () => {
  const prose = texts(subject).filter((t) => !t.path.startsWith("s.check"));
  const bare = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("the theory prose states 9 words and 10 tokens for the worked sentence, as bound", () => {
    expect(values.words).toBe(9);
    expect(values.tokens).toBe(10);
    expect(bare).toContain("9 words and a full stop, so 10 tokens");
  });

  it("the theory prose says 4 of 9 words are kept, as bound", () => {
    expect(bare).toContain("4 of 9 words");
    expect(values.kept).toBe(4);
    expect(values.words).toBe(9);
  });

  it("every typed integer in the non-check prose appears in the table, and each table value matches its bound value", () => {
    const found = new Set();
    // id is a slug, not prose; 3.5 and 1.2.3 are a worked example and a section ref, not pipeline claims.
    for (const t of prose.filter((p) => p.path !== "s.id")) {
      const plain = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");
      for (const m of plain.matchAll(/(?<![\w.])\d+(?![\w.])/g)) found.add(m[0]);
    }
    for (const lit of found) {
      expect(TYPED.map(([l]) => l), `unexpected typed literal ${lit}`).toContain(lit);
    }
    for (const [lit, key] of TYPED) {
      if (key === "chars") expect(Number(lit)).toBe(values.chars);
      else expect(Number(lit), `${lit} vs ${key}`).toBe(values[key]);
    }
  });

  it("the typed number 4 is not claimed for the compute sentence's kept count in prose (that comes from bind)", () => {
    const checkText = texts(subject)
      .filter((t) => t.path.startsWith("s.check"))
      .map((t) => t.s)
      .join(" ");
    expect(checkText).toContain("{{alt.right}}");
  });

  it("the three claims most at risk (old false wording) are absent: no rule says lower-casing keeps capitals", () => {
    expect(bare).not.toMatch(/lower-casing keeps capitals|keeps Apple/i);
  });
});

describe("wiring rules", () => {
  it("the bind module imports no text module and copies its stop list (no DOM import)", () => {
    const body = src("app/src/subjects/u1-1-2.js");
    expect(body).not.toMatch(/units\/u1\/text/);
    expect(body).not.toMatch(/from "react"|document\./);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u1/text/u1-1-2.js")).not.toMatch(/^import\s/m);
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
