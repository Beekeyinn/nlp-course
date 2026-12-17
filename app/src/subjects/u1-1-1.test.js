// 1.1.1 what NLP is (walk subject): binding values, content rules, check wiring, typed-literal guard, forbidden wording.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u1/text/u1-1-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { RAW_TEX, refHits, refLines } from "../../../tests/lib/patterns.js";
import { bind } from "./u1-1-1.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: landmark years from the historical record, typed here, not read from the text file.
const YEAR = {
  turing: 1950, // Turing, "Computing Machinery and Intelligence"
  mt: 1954, // Georgetown-IBM demonstration
  eliza: 1966, // Weizenbaum
  ibm: 1990, // IBM statistical MT paper
  word2vec: 2013,
  seq2seq: 2014,
  transformer: 2017,
  gptbert: 2018,
  gpt3: 2020,
  chatgpt: 2022,
};
const YEAR_KEYS = Object.keys(YEAR).sort();

// Every string the app fills or renders, with its path. figure is an author note and is never rendered.

const bound = bind(subject);
const { values, compute } = bound;
const CHECK_KEYS = { ...values, input: compute.input };

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves are display text only", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBe(26); // 10 years, 13 counts incl. alt and gap, 2 lists
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.s).length).toBe(4);
  });

  it("plain-year landmarks bind to the historical years; ranges and decades stay text", () => {
    expect(Object.keys(values.year).sort()).toEqual(YEAR_KEYS);
    for (const [id, y] of Object.entries(YEAR)) expect(values.year[id], id).toBe(y);
    expect(values.when.hmm).toBe("1980s");
    expect(values.when.ibm).toBe("1990");
    expect(values.when.ngram).toBe("1990s");
    expect(values.when.attention).toBe("2014-2015");
    expect(values.when.mt).toBe("1954");
  });

  it("gap, span and era counts: 1966 minus 1950 is 16; 2022 minus 1950 is 72; 4 eras; 4 ambiguity levels", () => {
    expect(values.gap.turingEliza).toBe(1966 - 1950);
    expect(values.gap.turingEliza).toBe(16);
    expect(values.span).toBe(2022 - 1950);
    expect(values.span).toBe(72);
    expect(values.eraCount).toBe(4);
    expect(values.levels).toBe(4);
  });

  it("landmark counts per era and running totals: [3,3,4,3] and [3,6,10,13]", () => {
    expect(values.perEra).toEqual([3, 3, 4, 3]);
    expect(values.cum).toEqual([3, 6, 10, 13]);
    expect(values.eras.map((e) => e.events.length)).toEqual(values.perEra);
  });

  it("alternative-pair values: right 51, inclusive 52, from Turing 67, to Word2Vec 47", () => {
    expect(values.alt).toEqual({
      right: 2017 - 1966,
      inclusive: 2017 - 1966 + 1,
      fromTuring: 2017 - 1950,
      toWord2vec: 2013 - 1966,
    });
    expect(values.alt.right).toBe(51);
    expect(values.alt.inclusive).toBe(52);
    expect(values.alt.fromTuring).toBe(67);
    expect(values.alt.toWord2vec).toBe(47);
  });

  it("string leaves: era names, the four ambiguity rows and the era event lists", () => {
    expect(values.s.era).toEqual(["Hand-written rules", "Statistics", "Neural networks", "Foundation models"]);
    expect(values.amb.map((a) => a.level)).toEqual(["Lexical", "Syntactic", "Semantic", "Pragmatic"]);
    expect(values.amb[0]).toEqual({ level: "Lexical", text: "bank", a: "edge of a river", b: "a lender" });
    expect(values.eras[0].events.map((e) => e.id)).toEqual(["turing", "mt", "eliza"]);
  });
});

describe("bind(subject): compute question", () => {
  it("compute input is ELIZA (1966) to the Transformer (2017), and the options are four whole numbers", () => {
    expect(compute.input).toEqual({ from: 1966, to: 2017 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isInteger(n)).toBe(true);
  });

  it("the correct value, recomputed from the input, is in the options once, at the check answer index", () => {
    const right = compute.input.to - compute.input.from;
    expect(right).toBe(51);
    expect(compute.options.filter((n) => n === right)).toHaveLength(1);
    expect(compute.options[subject.check[4].answer]).toBe(right);
  });

  it("the four options are distinct at 4 decimals", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
  });

  it("each displayed option is the number its why explains: index 0 = 47, 1 = 51, 2 = 52, 3 = 67", () => {
    const vals = CHECK_KEYS;
    const q = subject.check[4];
    const why = q.why.map((w) => fill(w, vals));
    compute.options.forEach((n, i) => expect(why[i], `option ${i}`).toContain(String(n)));
    expect(compute.options).toEqual([47, 51, 52, 67]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 1, 2, 2, 1]);
  });

  it("each question has 4 options and 4 why entries; no option says all of the above", () => {
    for (const [i, q] of subject.check.entries()) {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
      expect(q.options.join(" "), `check ${i}`).not.toMatch(/all of the above/i);
    }
  });

  it("text options: the correct option is never the longest by more than 25% over the longest distractor", () => {
    for (const [i, q] of subject.check.entries()) {
      if (q.compute) continue; // compute options print the numbers, not these strings
      const lens = q.options.map((o) => o.length);
      const others = lens.filter((_, k) => k !== q.answer);
      expect(lens[q.answer] / Math.max(...others), `check ${i}`).toBeLessThanOrEqual(1.25);
    }
  });

  it("every check question and every why fills with the bound values (compute gets its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? CHECK_KEYS : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.from\}\}/);
  });

  it("the walk arithmetic fills to the true gap: 1966 - 1950 = 16 years", () => {
    const calc = fill(subject.workItOut.steps[2].calc, values);
    expect(calc).toContain("1966 − 1950 = 16 years");
    expect(1966 - 1950).toBe(16);
  });

  it("the walk's first calc and every seeIt caption fill to their exact sentences", () => {
    expect(fill(subject.workItOut.steps[0].calc, values)).toBe(
      "ELIZA, 1966: it matched hand-written patterns and echoed words back\nEra: Hand-written rules",
    );
    expect(fill(subject.seeIt.steps[0].caption, values)).toBe("Era 1 (Hand-written rules) puts 3 landmarks on the line, from 1950 to 1966.");
    expect(fill(subject.seeIt.steps[3].caption, values)).toBe("Era 4 (Foundation models) adds 3, and all 13 landmarks now span 72 years.");
  });

  it("the walk has four steps, the seeIt has four captions, and the kind is walk", () => {
    expect(subject.workItOut.kind).toBe("walk");
    expect(subject.workItOut.steps).toHaveLength(4);
    expect(subject.seeIt.steps).toHaveLength(4);
  });

  it("the intuition text fills and gives 4 levels, 72 years, and the two end years", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("4 levels");
    expect(out).toContain("72 years from 1950 to 2022");
    expect(out).not.toMatch(/\{\{|undefined|NaN/);
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      const vals = /^s\.check\.4\./.test(t.path) ? CHECK_KEYS : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      if (t.key === "formula") continue; // display TeX closes groups with "}}"
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    let maths = 0;
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? CHECK_KEYS : values;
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
    expect(maths).toBe(2 + symbolCount(subject)); // the theory formula and the step formula; the prose carries no inline maths
  });
});

// Every 2+ digit run typed in the prose, with the bound value it must equal. "1970s" has no bound value: a historical
// span of hand-built parsers, so it is listed as unbound and checked by eye, not by the guard.
const TYPED = [
  ["1950", (v) => v.year.turing],
  ["1966", (v) => v.year.eliza],
  ["1950s", (v) => Math.floor(v.year.mt / 10) * 10 + "s"],
  ["1980s", (v) => v.when.hmm],
  ["1990", (v) => v.when.ibm],
  ["1990s", (v) => v.when.ngram],
  ["2013", (v) => v.year.word2vec],
  ["2014", (v) => v.year.seq2seq],
  ["2015", (v) => v.when.attention.split("-")[1]],
  ["2017", (v) => v.year.transformer],
  ["2018", (v) => v.year.gptbert],
  ["2020", (v) => v.year.gpt3],
  ["2022", (v) => v.year.chatgpt],
];
const UNBOUND = ["1970s"];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => !/^s\.(id|title)$/.test(t.path));
  const literalsOf = (s) => [...s.replace(/\{\{[^}]*\}\}/g, " ").matchAll(/(?<![\w.])\d{2,}(?:\.\d+)?s?/g)].map((m) => m[0]);

  it("each typed literal equals the bound value it stands for", () => {
    for (const [lit, get] of TYPED) {
      expect(String(get(values)), lit).toBe(lit);
    }
  });

  it("every 2+ digit literal in the prose is in the table or in the unbound list, and none is stale", () => {
    const known = new Set([...TYPED.map(([lit]) => lit), ...UNBOUND]);
    const found = new Set();
    for (const t of prose) for (const lit of literalsOf(t.s)) found.add(lit);
    expect([...found].filter((lit) => !known.has(lit))).toEqual([]);
    for (const [lit] of TYPED) expect(found.has(lit), `stale ${lit}`).toBe(true);
  });

  it("the era-1 decade literal 1950s is the decade of the 1954 demonstration", () => {
    expect(values.year.mt).toBe(1954);
    expect(Math.floor(values.year.mt / 10) * 10).toBe(1950);
  });

  it("the two check-question years, ELIZA and the Transformer, fill to 1966 and 2017 where the text names them", () => {
    expect(fill(subject.check[4].q, CHECK_KEYS)).toContain("1966");
    expect(fill(subject.check[4].q, CHECK_KEYS)).toContain("2017");
  });
});

describe("reworded claims (R40): new wording present, false wording absent", () => {
  const all = texts(subject).map((t) => fill(t.s, t.path.startsWith("s.check.4") ? CHECK_KEYS : values)).join("\n");

  it("the 1970s claim no longer says shallow parsers, and machine translation dates to the 1950s", () => {
    expect(all).not.toMatch(/Shallow parsers/i);
    expect(all).toContain("Machine translation began in the 1950s");
    expect(all).toContain("grew through the 1970s");
  });

  it("the Candide claim is the 1990 IBM paper, and n-gram models are dated to the 1990s", () => {
    expect(all).not.toMatch(/Candide translated statistically in 1990/);
    expect(all).not.toMatch(/n-gram models spread by 1999/);
    expect(all).toContain("IBM researchers published a statistical approach to translation in 1990");
    expect(all).toContain("n-gram models became standard in the 1990s");
  });

  it("attention is dated 2014 to 2015, not 2015 alone", () => {
    expect(all).not.toMatch(/attention arrived in 2015/);
    expect(all).toContain("attention was added to them in 2014 and 2015");
  });
});

describe("forbidden wording: no slide or sample-exam references, no raw TeX in any visible string", () => {
  it("no visible string has slide, lecture, class-material or sample-exam wording", () => {
    const visible = texts(subject).map((t) => fill(t.s, t.path.startsWith("s.check.4") ? CHECK_KEYS : values));
    const bad = visible.flatMap((s) => refHits(s));
    expect(bad).toEqual([]);
    expect(visible.flatMap((s) => refLines(s))).toEqual([]);
  });

  it("no visible string holds raw TeX", () => {
    const visible = texts(subject)
      .filter((t) => t.key !== "formula")
      .map((t) => fill(t.s, t.path.startsWith("s.check.4") ? CHECK_KEYS : values).replace(/\$[^$]*\$/g, " "));
    expect(visible.filter((s) => RAW_TEX.test(s))).toEqual([]);
  });
});

describe("wiring rules", () => {
  it("the bind module imports nothing and never reads the text module", () => {
    const body = src("app/src/subjects/u1-1-1.js");
    expect(body).not.toMatch(/^import\s/m);
    expect(body).not.toMatch(/units\/u1\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u1/text/u1-1-1.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u1-1-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u1-1-1");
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
