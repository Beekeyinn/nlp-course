// 3.1.1 deep learning for NLP: binding values (re-derived here with plain Math, not js/core), the softmax compute question, every string field, typed-literal guard and wording rules.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u3/text/u3-1-1.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { refHits } from "../../../tests/lib/patterns.js";
import { bind } from "./u3-1-1.js";
import { rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain Math, no js/core.
const sm = (z) => {
  const e = z.map((x) => Math.exp(x));
  const t = e.reduce((a, b) => a + b, 0);
  return { e, t, p: e.map((x) => x / t) };
};
const sig = (x) => 1 / (1 + Math.exp(-x));
const d4 = (x) => x.toFixed(4);
const REF = sm([2, 1, 0]);
const ALT_IN = { score1: 3, score2: 1, score3: 0 };
const ALT = sm([3, 1, 0]);
const ALT_TWO_ONLY = Math.exp(3) / (Math.exp(3) + Math.exp(1));
const ALT_CORRECT = ALT.p[0];
const ALT_OPTIONS = [3 / 4, ALT_CORRECT, ALT_TWO_ONLY, sig(3)].sort((a, b) => a - b);

// Every string the page can show, with its path. data is the raw input and is not shown.
function texts(v, key = "", path = "s", out = []) {
  if (typeof v === "string") out.push({ path, key, s: v });
  else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data") texts(x, k, `${path}.${k}`, out);
  }
  return out;
}

const bound = bind(subject);
const { values, compute } = bound;
const ctx = { ...values, input: compute.input };
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const CHECK_COMPUTE = subject.check.findIndex((q) => q.compute === true);

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite, and no number leaks into the display trees f or c", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(rawLeaves(values.f)).toHaveLength(0);
    expect(rawLeaves(values.c)).toHaveLength(0);
  });

  it("logits are the data scores [2, 1, 0]; classes 3; size 10000; dim 100; ratio 100", () => {
    expect(values.logits).toEqual(subject.data.softmax.logits);
    expect(values.logits).toEqual([2, 1, 0]);
    expect(values.classes).toBe(3);
    expect(values.size).toBe(10000);
    expect(values.dim).toBe(100);
    expect(values.ratio).toBe(100);
  });

  it("exps are e^2, e^1, e^0 (independent Math.exp) and their sum is 11.1073", () => {
    values.exps.forEach((x, i) => expect(x).toBeCloseTo(REF.e[i], 9));
    expect(values.expSum).toBeCloseTo(REF.t, 9);
    expect(values.expSum).toBeCloseTo(11.107338, 5);
  });

  it("probs match the independent softmax; they sum to 1 to 1e-9", () => {
    values.probs.forEach((x, i) => expect(x).toBeCloseTo(REF.p[i], 9));
    expect(values.probSum).toBeCloseTo(1, 9);
  });

  it("distractors: raw share 2/3, sigmoid of the second score 0.7311, even share 1/3", () => {
    expect(values.rawShare).toBeCloseTo(2 / 3, 12);
    expect(values.sigmoidOne).toBeCloseTo(sig(1), 12);
    expect(values.evenShare).toBeCloseTo(1 / 3, 12);
  });

  it("alt example [3, 1, 0]: total 4, exps e^3 e^1 1, sum 23.8038, rawShare 0.75, twoOnly 0.8808, sigmoid(3) 0.9526", () => {
    expect(values.alt.total).toBe(4);
    values.alt.exps.forEach((x, i) => expect(x).toBeCloseTo(ALT.e[i], 9));
    expect(values.alt.expSum).toBeCloseTo(ALT.t, 9);
    expect(values.alt.rawShare).toBeCloseTo(0.75, 12);
    expect(values.alt.twoOnly).toBeCloseTo(ALT_TWO_ONLY, 9);
    expect(values.alt.sigmoid).toBeCloseTo(sig(3), 9);
  });

  it("alt probs match the independent softmax of [3, 1, 0] to 1e-9", () => {
    values.alt.probs.forEach((x, i) => expect(x).toBeCloseTo(ALT.p[i], 9));
  });
});

describe("bind(subject): display strings", () => {
  it("f.probs prints the worked shares 0.6652, 0.2447 and 0.0900", () => {
    expect(values.f.probs).toEqual(REF.p.map(d4));
    expect(values.f.probs).toEqual(["0.6652", "0.2447", "0.0900"]);
  });

  it("f.exps, f.expSum and f.probSum print 7.3891, 2.7183, 1.0000, 11.1073 and 1.0000", () => {
    expect(values.f.exps).toEqual(["7.3891", "2.7183", "1.0000"]);
    expect(values.f.expSum).toBe("11.1073");
    expect(values.f.probSum).toBe("1.0000");
  });

  it("distractor strings print 0.6667, 0.7311 and 0.3333", () => {
    expect(values.f.rawShare).toBe("0.6667");
    expect(values.f.sigmoidOne).toBe("0.7311");
    expect(values.f.evenShare).toBe("0.3333");
  });

  it("f.alt strings: rawShare 0.7500, twoOnly 0.8808, sigmoid 0.9526, expSum 23.8038, exps 20.0855, 2.7183, 1.0000", () => {
    expect(values.f.alt.rawShare).toBe("0.7500");
    expect(values.f.alt.twoOnly).toBe("0.8808");
    expect(values.f.alt.sigmoid).toBe("0.9526");
    expect(values.f.alt.expSum).toBe("23.8038");
    expect(values.f.alt.exps).toEqual(["20.0855", "2.7183", "1.0000"]);
  });

  // Writer report lists 0.1182 and 0.0402 for alt shares 2 and 3; bind prints the true 0.1142 and 0.0420 (report typo, code correct).
  it("f.alt.probs prints the true softmax of [3, 1, 0] (0.8438, 0.1142, 0.0420)", () => {
    expect(values.f.alt.probs).toEqual(ALT.p.map(d4));
  });

  it("c.size prints the count with a thousands separator: 10,000", () => {
    expect(values.c.size).toBe("10,000");
  });

  it("every f leaf is a 4-decimal string with no NaN, undefined, dash or infinity", () => {
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });
});

describe("compute question", () => {
  it("exactly one compute question, and it is check index 4", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(CHECK_COMPUTE).toBe(4);
  });

  it("compute.input is the alternative scores [3, 1, 0], not the worked scores", () => {
    expect(compute.input).toEqual(ALT_IN);
    expect(compute.input).not.toEqual({ score1: 2, score2: 1, score3: 0 });
  });

  it("compute.options: four finite numbers, distinct at 4 decimals, matching the independent reference", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(ALT_OPTIONS[i], 9));
    expect(new Set(compute.options.map(d4)).size).toBe(4);
  });

  it("the correct value recomputed from compute.input appears once, at the index check[4].answer names", () => {
    const idx = subject.check[CHECK_COMPUTE].answer;
    expect(compute.options[idx]).toBeCloseTo(ALT_CORRECT, 9);
    expect(compute.options.filter((n) => Math.abs(n - ALT_CORRECT) < 1e-9)).toHaveLength(1);
    expect(d4(compute.options[idx])).toBe("0.8438");
  });

  it("the compute question's options fill with the alt values (3 over 4, 0.8808, 0.9526 all present in the text)", () => {
    const q = subject.check[CHECK_COMPUTE];
    expect(fill(q.why[0], ctx)).toContain("0.7500");
    expect(fill(q.why[2], ctx)).toContain("0.8808");
    expect(fill(q.why[3], ctx)).toContain("0.9526");
    expect(fill(q.why[1], ctx)).toContain("0.8438");
  });
});

describe("check questions", () => {
  it("five questions, four options and four whys each, answers [1, 2, 3, 0, 1]", () => {
    expect(subject.check).toHaveLength(5);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
    }
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 3, 0, 1]);
  });

  it("no all-of-the-above option", () => {
    for (const q of subject.check) for (const o of q.options) expect(o).not.toMatch(/all of the above/i);
  });

  it("each question fills with the bound values, and the compute question with its input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? ctx : values;
      expect(() => fill(q.q, vals), `check ${i} q`).not.toThrow();
      q.options.forEach((o) => expect(() => fill(o, vals), `check ${i} option`).not.toThrow());
      q.why.forEach((w) => expect(() => fill(w, vals), `check ${i} why`).not.toThrow());
    });
  });

  it("the correct option is at most 1.25 times the mean length of the other three (filled text)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? ctx : values;
      const lens = q.options.map((o) => fill(o, vals).length);
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(lens[q.answer], `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("Q0 correct option prints the first share 0.6652; no wrong option prints it", () => {
    const opts = subject.check[0].options.map((o) => fill(o, values));
    expect(opts[1]).toContain("0.6652");
    expect(opts.filter((o, j) => j !== 1).join(" ")).not.toContain("0.6652");
  });

  it("Q1 correct option is exactly the one-hot / embedding pairing: 10,000 one-hot, 100 embedding", () => {
    const opts = subject.check[1].options.map((o) => fill(o, values));
    expect(opts[2]).toBe("10,000 for the one-hot vector and 100 for the embedding");
    expect(opts.filter((_, j) => j !== 2)).not.toContain(opts[2]);
    expect(opts[0]).toBe("100 for the one-hot vector and 10,000 for the embedding");
  });

  it("Q2 correct option is the sigmoid for one yes-or-no probability; the others are not", () => {
    expect(subject.check[2].options[3]).toBe("A sigmoid layer, because it gives one number from 0 to 1");
    expect(subject.check[2].options[0]).toMatch(/softmax over a single class/i);
  });

  it("Q3 correct option is the order-blind bag-of-words counts", () => {
    expect(subject.check[3].options[0]).toBe("It counts how often each word occurs and ignores the order");
  });

  it("Q4 correct option is softmax over all three scores", () => {
    expect(subject.check[4].options[1]).toBe("Softmax over all three scores");
  });
});

describe("fill over every string field", () => {
  const all = texts(subject);

  it("every string fills with no throw and leaves no braces, undefined or NaN", () => {
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? ctx : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("the intuition sentence fills with the three shares in order", () => {
    expect(fill(subject.intuition.text, values)).toContain("Softmax turns them into the shares 0.6652, 0.2447 and 0.0900.");
    expect(fill(subject.intuition.text, values)).toContain("The last layer of a network gives one raw score per class, here 2, 1 and 0.");
  });

  it("the seeIt captions fill with the vocabulary and share numbers", () => {
    expect(fill(subject.seeIt.steps[0].caption, values)).toBe("The text the cat is split into tokens, and a vocabulary of 10,000 words gives every token one of 10,000 ids: 3 and 1291.");
    expect(fill(subject.seeIt.steps[4].caption, values)).toBe("Softmax turns the scores into the shares 0.6652, 0.2447 and 0.0900, which add up to 1.");
  });

  it("every $...$ span and formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of all) {
      const vals = /^s\.check\.4\./.test(t.path) ? ctx : values;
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
    expect(maths).toBeGreaterThanOrEqual(9);
  });
});

// Every decimal and 2+ digit integer typed in prose (placeholders removed) must match the bound value it stands for.
const TYPED_DECIMALS = [
  ["0.6652", "probs.0"],
  ["0.2447", "probs.1"],
  ["0.0900", "probs.2"],
  ["7.3891", "exps.0"],
  ["2.7183", "exps.1"],
  ["11.1073", "expSum"],
];
const TYPED_INTS = [
  ["10,000", "size"],
  ["100", "dim"],
  ["1,000,000", "tableSize"],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex");
  const bare = prose.map((t) => ({ path: t.path, s: t.s.replace(/\{\{[^}]*\}\}/g, " ") }));

  it("each typed decimal equals the bound value it stands for at 4 digits", () => {
    for (const [lit, path] of TYPED_DECIMALS) {
      expect(lit.split(".")[1]).toHaveLength(4);
      expect(d4(at(values, path)), lit).toBe(lit);
    }
  });

  it("each typed integer equals its bound value, thousands separators included", () => {
    expect(values.c.size).toBe("10,000");
    expect(values.size.toLocaleString("en-US")).toBe("10,000");
    expect(String(values.dim)).toBe("100");
    expect(values.tableSize.toLocaleString("en-US")).toBe("1,000,000");
  });

  it("every decimal typed in the prose is in the table (no unguarded literal)", () => {
    const known = new Set(TYPED_DECIMALS.map(([lit]) => lit));
    const found = [];
    for (const t of bare) {
      const stripped = t.s.replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ").replace(/\$[^$]*\$/g, " ");
      for (const m of stripped.matchAll(/(?<![\w.])-?\d+\.\d+/g)) found.push([m[0], t.path]);
    }
    const unknown = found.filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  // Illustrative sentence lengths, not model numbers: "a 5-word and a 50-word sentence", "a 12-word sentence".
  const ILLUSTRATIVE = [
    ["50", "s.theory.5.points.1"],
    ["12", "s.theory.5.figure"],
    ["10", "s.exam.0.prompt"], // the marks in "(10 marks)"
  ];

  it("every 2+ digit integer typed in the prose is in the table, or a listed illustrative sentence length", () => {
    const known = new Set(TYPED_INTS.map(([lit]) => lit));
    const found = [];
    for (const t of bare) {
      const stripped = t.s.replace(/\$[^$]*\$/g, " ");
      for (const m of stripped.matchAll(/(?<![\w.,])\d{2,}(?:,\d{3})*(?![\w.])/g)) found.push([m[0], t.path]);
    }
    const unknown = found.filter(([lit, path]) => !known.has(lit) && !ILLUSTRATIVE.some(([l, p]) => l === lit && p === path));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the illustrative sentence lengths are still in the prose (the allow-list is not stale)", () => {
    const found = bare.flatMap((t) => [...t.s.matchAll(/\b\d{2,}\b/g)].map((m) => [m[0], t.path]));
    for (const [lit, path] of ILLUSTRATIVE) expect(found).toContainEqual([lit, path]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    const joined = bare.map((t) => t.s).join("\n");
    for (const [lit] of [...TYPED_DECIMALS, ...TYPED_INTS]) expect(joined.includes(lit), lit).toBe(true);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("one exam problem of 10 marks (2 + 4 + 2 + 2) and no trainer", () => {
    expect(subject.exam).toHaveLength(1);
    expect(subject.exam[0].prompt).toContain("(10 marks)");
    expect(subject.exam[0].parts.map((p) => p.marks)).toEqual([2, 4, 2, 2]);
    expect(subject.trainer).toBeUndefined();
  });

  it("every mark-by-mark answer names as many '1 mark:' lines as the part has marks", () => {
    for (const part of subject.exam[0].parts) expect(part.answer.match(/\d mark:/g)).toHaveLength(part.marks);
  });

  it("workItOut has five calc steps, seeIt has five captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("the printed sum of the worked shares is 1.0000 (the calc step names the unrounded total)", () => {
    // The shares print at 4 dp and add to 0.9999 as printed; the step shows the unrounded sum 1.0000. Recorded in the report.
    expect(fill(subject.workItOut.steps[4].calc, values)).toBe("0.6652 + 0.2447 + 0.0900 = 1.0000");
  });

  it("step 5 says 1.0000 is the unrounded sum, because the printed shares add to 0.9999 by hand", () => {
    const printed = values.f.probs.map(Number).reduce((t, x) => t + x, 0);
    expect(printed.toFixed(4)).toBe("0.9999");
    expect(fill(subject.workItOut.steps[4].why, values)).toContain("1.0000 is the unrounded sum");
  });

  it("softened and corrected wording: no 'generalise better', pitfall lead names different lengths", () => {
    const all = JSON.stringify(subject);
    expect(all).not.toContain("generalise better");
    expect(all).toContain("A fixed input size cannot read sentences of different lengths on its own.");
    expect(all).not.toContain("cannot read any sentence");
  });

  it("the bind module imports no calc.js, maps.js, bind.js, kit.js, checks.js, figure or text module", () => {
    const imports = src("app/src/subjects/u3-1-1.js")
      .split("\n")
      .filter((l) => /^import\s/.test(l))
      .join("\n");
    expect(imports).not.toMatch(/units\/u3\/(calc|maps|bind|kit|checks)\.js|units\/u3\/text\/|figures\//);
    expect(imports).toMatch(/js\/core\/attention\.js/);
  });
});

describe("exam checks", () => {
  const checked = subject.exam[0].parts.map((pt, j) => ({ j, pt })).filter((x) => x.pt.check);

  it("two numeric parts: the three shares (probs) and the embedding table size (tableSize)", () => {
    expect(checked.map((x) => [x.j, x.pt.check.expectedKey])).toEqual([[1, "probs"], [2, "tableSize"]]);
    for (const x of checked) expect(x.pt.check.tol).toBeUndefined();
  });

  it("the typed true answers pass; a swapped order, a plain share and a wrong size fail", () => {
    expect(checkAnswer("0.6652, 0.2447, 0.0900", values.probs).ok).toBe(true);
    expect(checkAnswer("1000000", [values.tableSize]).ok).toBe(true);
    expect(checkAnswer("0.0900, 0.2447, 0.6652", values.probs).ok).toBe(false);
    expect(checkAnswer("0.6667, 0.3333, 0", values.probs).ok).toBe(false);
    expect(checkAnswer("10100", [values.tableSize]).ok).toBe(false);
  });

  it("table size is rows times columns, from the plain data: 10,000 x 100 = 1,000,000", () => {
    expect(values.tableSize).toBe(subject.data.vocab.size * subject.data.vocab.dim);
    expect(values.tableSize).toBe(1000000);
  });

  it("the typed exponentials and their sum agree with the plain-Math reference", () => {
    expect(REF.e[0].toFixed(4)).toBe("7.3891");
    expect(REF.e[1].toFixed(4)).toBe("2.7183");
    expect(REF.t.toFixed(4)).toBe("11.1073");
  });

  it("the check steps fill with the bound numbers", () => {
    const steps = subject.exam[0].parts[1].check.steps.map((t) => fill(t, values));
    expect(steps[0]).toBe("Raise e to each score: 7.3891, 2.7183, 1.0000.");
    expect(steps[1]).toBe("Divide each by their sum, 11.1073.");
  });
});

describe("bag-of-words figure data", () => {
  it("the two sentences hold the same words with the same counts, but the first word sits at a different position", () => {
    const { bag } = values;
    expect(bag.a).toBe("dog bites man");
    expect(bag.b).toBe("man bites dog");
    expect(bag.words).toEqual(["dog", "bites", "man"]);
    expect(bag.countsA).toEqual([1, 1, 1]);
    expect(bag.countsB).toEqual([1, 1, 1]);
    expect(bag.same).toBe(true);
    expect(bag.focus).toBe("dog");
    expect(bag.posA).toBe(1);
    expect(bag.posB).toBe(3);
  });
});

describe("forbidden wording (SLIDE_REF / EXAM_REF) in every visible string", () => {
  it("no visible string carries slide, lecture, class-material or sample-exam wording", () => {
    const hits = texts(subject).flatMap((t) => refHits(t.s).map((h) => `${t.path}: ${h}`));
    expect(hits).toEqual([]);
  });

  it("no visible string carries raw TeX outside $...$ (for example a bare \\mathbf or a stray _ or ^)", () => {
    const leaks = texts(subject)
      .filter((t) => t.key !== "formula" && t.key !== "tex")
      .map((t) => ({ path: t.path, rest: fill(t.s, t.path.startsWith("s.check.4.") ? ctx : values).replace(/\$[^$]*\$/g, " ") }))
      .filter((t) => /\\[A-Za-z]+|[_^]/.test(t.rest));
    expect(leaks).toEqual([]);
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

describe("See-it toy rows", () => {
  it("two context words with ids inside the vocabulary and four of the embedding numbers each", () => {
    expect(values.s.words).toEqual(["the", "cat"]);
    expect(values.toy.n).toBe(2);
    expect(values.toy.shown).toBe(4);
    for (const id of values.toy.ids) expect(id).toBeLessThan(values.size);
    for (const row of values.toy.rows) expect(row).toHaveLength(values.toy.shown);
    expect(values.toy.shown).toBeLessThan(values.dim);
  });

  it("the hidden vector is tanh of the two rows added, entry by entry", () => {
    const [a, b] = values.toy.rows;
    values.toy.hidden.forEach((h, j) => expect(h).toBeCloseTo(Math.tanh(a[j] + b[j]), 12));
    expect(values.f.toy.hidden).toEqual(["0.6640", "-0.3799", "0.4621", "0.4621"]);
  });
});
