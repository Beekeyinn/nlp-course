// 7.1.4 text summarization: binding, content, compute checks, typed-literal guard (R38), data-driven inputs.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u7/text/u7-1-4.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { bind } from "./u7-1-4.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f } = values;

// Closed forms, worked by hand from the document in the text module, not read back from core or bind.
// Sentence 1 "Nepal has many tall mountains.", 2 "Many people in Nepal visit the mountains for trekking and climbing.", 3 "Kathmandu is the capital."
const TOKENS = [5, 11, 4]; // every word of each sentence, stop words included
const LENS = [4, 7, 2]; // content words left after the stop words are dropped
const SUMS = [7, 10, 2]; // sum of the whole-document counts of those content words
const SCORES = [7 / 4, 10 / 7, 1];
const OFF_SCORES = [8 / 5, 15 / 11, 5 / 4]; // stop words kept: sentence 3 is 1.25, not 1.0
const MAX_COUNT = 2; // nepal, many and mountains
const ONCE = 1; // every other content word
// ROUGE-1 against "Nepal is a land of tall mountains.": shared nepal, tall, mountains.
const SHARED = 3;
const CAND = 5;
const REF = 7;

// Compute question (Check index 2): "Rivers feed farms in Nepal. ..." with stop words "in, and" dropped.
const ALT_SUM = 6; // rivers 2, feed 1, farms 2, nepal 1
const ALT_CONTENT = 4;
const ALT_WORDS = 5; // every word of sentence 1, stop word included
const ALT_RIGHT = ALT_SUM / ALT_CONTENT; // 1.5

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(30);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("the document has three sentences, with the word counts and the content counts in closed form", () => {
    expect(values.count).toBe(3);
    expect(values.words).toEqual(TOKENS);
    expect(values.lens).toEqual(LENS);
    expect(values.sums).toEqual(SUMS);
  });

  it("n prints trimmed numbers: 1.75, 1.25 and 0.6, while 1.4286 keeps its 4 dp", () => {
    expect(values.n.scores).toEqual(["1.75", "1.4286", "1"]);
    expect(values.n.off.scores[2]).toBe("1.25");
    expect(values.n.rouge.precision).toBe("0.6");
    expect(values.n.rouge.f).toBe("0.5");
  });

  it("scores: 1.75, 1.4286 and 1, with sentence 1 the best and its number 1", () => {
    values.scores.forEach((x, i) => expect(x).toBeCloseTo(SCORES[i], 12));
    expect(values.best).toBe(0);
    expect(values.bestNo).toBe(1);
    expect(values.bestScore).toBeCloseTo(7 / 4, 12);
  });

  it("with stop words kept, the scores are 1.6, 1.3636 and 1.25", () => {
    values.off.scores.forEach((x, i) => expect(x).toBeCloseTo(OFF_SCORES[i], 12));
    expect(values.off.best).toBe(0);
    expect(values.f.off.scores[2]).toBe("1.2500");
  });

  it("counts: the most repeated word occurs twice, every other content word once", () => {
    expect(values.maxCount).toBe(MAX_COUNT);
    expect(values.once).toBe(ONCE);
    expect(values.on.repeated.map((x) => x.word).sort()).toEqual(["many", "mountains", "nepal"]);
    expect(values.on.repeated.every((x) => x.n === MAX_COUNT)).toBe(true);
  });

  it("ROUGE-1 against the reference: 3 shared, precision 3/5, recall 3/7, F 0.5", () => {
    expect(values.rouge.match).toBe(SHARED);
    expect(values.rouge.candLen).toBe(CAND);
    expect(values.rouge.refLen).toBe(REF);
    expect(values.rouge.precision).toBeCloseTo(SHARED / CAND, 12);
    expect(values.rouge.recall).toBeCloseTo(SHARED / REF, 12);
    expect(values.rouge.f).toBeCloseTo(0.5, 12);
    expect(values.f.rouge.precision).toBe("0.6000");
    expect(values.f.rouge.recall).toBe("0.4286");
    expect(values.f.rouge.f).toBe("0.5000");
  });

  it("the shared words are nepal, tall and mountains, in the summary's order", () => {
    expect(values.t.shared).toBe("nepal, tall, mountains");
    expect(values.match.matches).toHaveLength(SHARED);
  });

  it("f holds printed strings: integers plain, other numbers at 4 dp", () => {
    expect(f.scores[0]).toBe("1.7500");
    expect(f.scores[1]).toBe("1.4286");
    expect(f.scores[2]).toBe("1");
    expect(f.bestScore).toBe("1.7500");
    expect(f.rouge.f).toBe("0.5000");
  });

  it("the See-it ROUGE stage lists the candidate and reference tokens with the same counts", () => {
    expect(values.match.rows[0].tokens).toHaveLength(CAND);
    expect(values.match.rows[1].tokens).toHaveLength(REF);
    expect(values.match.counts).toEqual({ matched: SHARED, top: CAND, bottom: REF });
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, with its answer at index 2", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(2);
  });

  it("input is the alternative document with the stop words that occur in it: in, and", () => {
    expect(compute.input.document.startsWith("Rivers feed farms in Nepal.")).toBe(true);
    expect(compute.input.stopWords).toBe("in, and");
    expect(compute.input.document).not.toBe(subject.data.document.join(" "));
  });

  it("options are the sum 6, the wide mean 1.2, the key 1.5 and the single-sentence count 1, in key order", () => {
    expect(compute.optionKeys).toEqual(["sum", "wide", "right", "local"]);
    expect(compute.options[0]).toBe(ALT_SUM);
    expect(compute.options[1]).toBeCloseTo(ALT_SUM / ALT_WORDS, 12);
    expect(compute.options[2]).toBeCloseTo(ALT_RIGHT, 12);
    expect(compute.options[3]).toBe(1);
  });

  it("the key is 1.5000 at index 2, and it is the only option at that value", () => {
    expect(compute.options.filter((x) => Math.abs(x - ALT_RIGHT) < 1e-9)).toHaveLength(1);
    expect(compute.options[cq.answer]).toBeCloseTo(ALT_RIGHT, 12);
  });

  it("every option prints distinct, and the key's why prints 1.5000", () => {
    const shown = compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)));
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[2], { ...values, input: compute.input })).toContain("1.5000");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "7.1.4")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the registry loads { subject, bind } for u7-1-4 and wires its lazy figures", async () => {
    await expectRegistryWired("u7-1-4");
  });

  it("the check has five questions, one compute question, and answers 1, 3, 2, 0, 2", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 2, 0, 2]);
    expect(subject.check.map((q) => q.options.length)).toEqual([4, 4, 4, 4, 4]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each question's Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      expect(q.why, `check ${i}`).toHaveLength(4);
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("every string fills against the bound values (the compute question also needs its input)", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value/);
  });

  it("the Intuition text is at most 80 words and has no leftover braces once filled", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("Sentence 1 scores 1.75, the highest of 1.75, 1.4286 and 1");
  });

  it("workItOut is a calc with seven steps; seeIt has seven captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(7);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(fill(t.s, vals), true), t.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (p.math) expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("the formula speaks without a backslash", () => {
    const formula = subject.theory.find((t) => t.formula !== undefined).formula;
    expect(speakTex(formula)).not.toMatch(/\\/);
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });
});

describe("theory: formula, symbols, table, Remember", () => {
  const formulas = () => subject.theory.filter((t) => t.formula !== undefined);

  it("two formulas (sentence score, then ROUGE-1), each with its In words line and symbols", () => {
    expect(formulas().map((t) => t.label)).toEqual(["Scoring sentences by word frequency", "Evaluating summaries"]);
    for (const f of formulas()) {
      expect(f.inWords).toMatch(/\S/);
      expect(f.symbols.length).toBeGreaterThan(3);
    }
  });

  it("every formula has symbols; each symbol's TeX appears in its formula", () => {
    for (const t of formulas()) {
      expect(t.symbols?.length ?? 0, t.label).toBeGreaterThan(0);
      for (const s of t.symbols) {
        expect(s.sym, t.label).toMatch(/^\$.+\$$/);
        const tex = s.sym.slice(1, -1);
        // A comma pair such as "i,\ j" names two symbols; each part must be in the formula.
        for (const part of tex.split(/,\\ ?/).map((p) => p.trim())) {
          expect(t.formula.includes(part), `${t.label}: ${part} is not in the formula`).toBe(true);
        }
      }
    }
  });

  it("every symbol has a meaning of 1 to 20 words", () => {
    for (const t of formulas()) {
      for (const s of t.symbols) {
        const words = s.means.trim().split(/\s+/).length;
        expect(words, s.means).toBeGreaterThan(0);
        expect(words, s.means).toBeLessThanOrEqual(20);
      }
    }
  });

  it("table shape: one comparison table (caption, 3 columns, 5 rows) on its owner; the other items have none", () => {
    const owners = subject.theory.filter((t) => t.table !== undefined);
    expect(owners.map((t) => t.label)).toEqual(["Extractive and abstractive compared"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(3);
    expect(rows).toHaveLength(5);
    for (const r of rows) expect(r).toHaveLength(cols.length);
    for (const t of subject.theory.filter((x) => x.table === undefined)) expect(t.table, t.label).toBeUndefined();
  });

  it("Remember is last, five points, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("no exam and no trainer: 7.1.4 has no Important problems and no Practise", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const pts = (label) => subject.theory.find((t) => t.label === label).points.join(" ");

  it("the frequency item: 3 sentences, 2 repeats and 1 for the rest are the document's counts", () => {
    const text = pts("Scoring sentences by word frequency");
    expect(text).toContain(`In a ${values.count}-sentence text`);
    expect(text).toContain(`occur ${values.maxCount} times each and every other word ${values.once}.`);
  });

  it("the scores line prints 1.75, 1.4286 and 1.0, the same three scores the bound values print (1 at 4 dp)", () => {
    const text = pts("Scoring sentences by word frequency");
    expect(text).toContain("The sentence scores are 1.75, 1.4286 and 1.0.");
    expect(Math.abs(Number(f.scores[0]) - 1.75)).toBeLessThan(5e-5);
    expect(Math.abs(Number(f.scores[1]) - 1.4286)).toBeLessThan(5e-5);
    expect(Number(f.scores[2])).toBe(1);
  });

  it("the Intuition and the Check name the same scores as the bound values", () => {
    expect(fill(subject.intuition.text, values)).toContain(`scores ${values.n.bestScore}, the highest of ${values.n.scores[0]}, ${values.n.scores[1]} and ${values.n.scores[2]}`);
    expect(fill(subject.check[1].q, values)).toContain(`scores ${values.n.off.scores[2]} instead of ${values.n.scores[2]}`);
  });
});

describe("registry and shape", () => {
  it("the lazy figures are wired: Intuition and See", async () => {
    await expectRegistryWired("u7-1-4", { figures: ["intuition", "see"] });
  });
});

describe("formulas, data and the typed-literal guard", () => {
  it("a changed reference in data moves the ROUGE output: 2 shared, precision 0.4, F 1/3", () => {
    const d = structuredClone(subject);
    d.data.reference = "Nepal is a land of tall peaks.";
    const b = bind(d);
    expect(b.values.rouge.match).toBe(2);
    expect(b.values.rouge.precision).toBeCloseTo(0.4, 12);
    expect(b.values.rouge.recall).toBeCloseTo(2 / 7, 12);
    expect(b.values.rouge.f).toBeCloseTo(1 / 3, 12);
    expect(b.values.f.rouge.precision).toBe("0.4000");
    expect(b.values.f.rouge.f).toBe("0.3333");
    expect(b.values.t.shared).toBe("nepal, tall");
  });

  it("a changed stop-word list in data moves the scores: with no stop words the last sentence is 1.25", () => {
    const d = structuredClone(subject);
    d.data.stopWords = [];
    const b = bind(d);
    expect(b.values.scores[2]).toBeCloseTo(OFF_SCORES[2], 12);
    expect(b.values.f.scores[2]).toBe("1.2500");
  });

  it("a stop word added in data changes the compute input and the sum-based options", () => {
    const d = structuredClone(subject);
    d.data.stopWords = [...d.data.stopWords, "feed"];
    const b = bind(d);
    expect(b.compute.input.stopWords).toBe("feed, in, and");
    expect(b.compute.options[2]).toBeCloseTo(5 / 3, 12);
  });

  it("the compute input document comes from data, so a changed data.altDocument moves the compute options", () => {
    expect(compute.input.document).toBe(subject.data.altDocument);
    const d = structuredClone(subject);
    d.data.altDocument = "Rivers feed farms. Farms need rivers. Rain falls.";
    const b = bind(d);
    expect(b.compute.input.document).toBe(d.data.altDocument);
    // rivers 2, feed 1, farms 2 over 3 content words: sum 5, score 5/3
    expect(b.compute.options[0]).toBe(5);
    expect(b.compute.options[2]).toBeCloseTo(5 / 3, 12);
  });

  it("the In words line wraps n_w in $...$ so it renders as maths", () => {
    const item = subject.theory.find((t) => t.label === "Scoring sentences by word frequency");
    expect(item.inWords).toContain("$n_w$");
    expect(item.inWords.replace(/\$[^$]*\$/g, " ")).not.toMatch(/[\\^_]/);
  });

  const LITERALS = [
    ["3", 3, values.count],
    ["2", 2, values.maxCount],
    ["1", 1, values.once],
    ["1.75", 7 / 4, Number(f.scores[0])],
    ["1.4286", 10 / 7, Number(f.scores[1])],
    ["1.0", 1, values.scores[2]],
  ];
  // Structural numbers: the F formula's 2 and 2PR, the step numbers, sentence numbers, ROUGE-1, and the Unit cross-references.
  const STRUCTURAL = ["2", "8", "9"];

  const PROSE = [
    ...subject.theory.flatMap((t) => [
      t.label,
      t.inWords ?? "",
      ...(t.points ?? []),
      ...(t.symbols ?? []).map((s) => s.means),
      ...(t.pitfalls ?? []).flatMap((p) => [p.lead, p.text]),
    ]),
    subject.intuition.text,
    ...subject.workItOut.steps.flatMap((s) => [s.label, s.calc, s.why]),
    ...subject.seeIt.steps.map((s) => s.caption),
    ...subject.check.flatMap((q) => [q.q, ...q.options, ...q.why]),
  ]
    .join("\n")
    .replace(/\{\{[^}]*\}\}/g, "#")
    .replace(/\$[^$]*\$/g, " ");

  it("every typed literal equals its closed form and its bound value, and appears in the prose", () => {
    const found = new Set([...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]));
    for (const [lit, closed, bound] of LITERALS) {
      expect(Math.abs(closed - Number(lit)), lit).toBeLessThan(5e-5); // the printed digits round the closed form
      expect(Math.abs(bound - Number(lit)), lit).toBeLessThan(5e-5);
      expect(found.has(lit), `${lit} is listed but not in the prose`).toBe(true);
    }
  });

  it("every number in the prose is a listed literal or a structural number (no stale digit)", () => {
    const found = [...new Set([...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]))];
    const known = new Set([...LITERALS.map((r) => r[0]), ...STRUCTURAL]);
    expect(found.filter((x) => !known.has(x)), "unknown literals").toEqual([]);
  });

  it("no raw TeX outside $...$ in any prose string", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula") continue;
      const plain = t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ");
      expect(plain, t.path).not.toMatch(/[\\^_]/);
      expect(plain, t.path).not.toMatch(/\$/);
    }
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed sentence in data moves the sums: nepal now occurs 3 times, so sentence 3 sums to 5 and scores 1.6667", () => {
    const d = structuredClone(subject);
    d.data.document[2] = "Kathmandu is the capital of Nepal.";
    const b = bind(d);
    expect(b.values.sums[2]).toBe(5); // kathmandu 1 + capital 1 + nepal 3
    expect(b.values.scores[2]).toBeCloseTo(5 / 3, 12);
    expect(b.values.f.scores[2]).toBe("1.6667");
  });

  it("when another sentence wins, the printed best score and its prose follow it", () => {
    const d = structuredClone(subject);
    d.data.document[2] = "Kathmandu is the capital of Nepal Nepal.";
    const b = bind(d);
    expect(b.values.best).toBe(2);
    expect(b.values.bestNo).toBe(3);
    expect(b.values.bestScore).toBeCloseTo(b.values.scores[2], 12);
    expect(b.values.bestScore).toBeGreaterThan(b.values.scores[0]);
    const printed = (str) => fill(str, b.values);
    expect(printed(subject.seeIt.steps[5].caption)).toBe(`Keep the highest score: sentence 3, score ${b.values.n.scores[2]}.`);
    expect(printed(subject.workItOut.steps[5].calc)).toContain(`best score ${b.values.n.scores[2]} is sentence 3`);
    expect(printed(subject.intuition.text)).toContain(`Sentence 3 scores ${b.values.n.scores[2]},`);
  });
});
