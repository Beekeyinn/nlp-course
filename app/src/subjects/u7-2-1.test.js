// 7.2.1 Multilingual transformers: binding values, content rules, the sampling counts, and the typed-literal guard (R38, research section 9).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u7/text/u7-2-1.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { bind } from "./u7-2-1.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n, s } = values;
const sizes = subject.data.sampling.sizes;
const alphas = subject.data.sampling.alphas;

// Closed forms, written here with Math.pow and not read back from core or bind.
const RAW = [0.9, 0.09, 0.01];
const flat = (a) => {
  const w = RAW.map((x) => Math.pow(x, a));
  const t = w[0] + w[1] + w[2];
  return w.map((x) => x / t);
};

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const { f: _f, n: _n, s: _s, ...raw } = values;
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(30);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("sizes 90, 9, 1 give a total of 100 and raw shares 0.9, 0.09, 0.01", () => {
    expect(values.total).toBe(100);
    RAW.forEach((x, i) => expect(values.p[i]).toBeCloseTo(x, 12));
    expect(s.sizes).toBe("90, 9, 1");
    expect(s.p).toBe("0.9, 0.09, 0.01");
  });

  it("at alpha 0.3 the powered shares are 0.9689, 0.4856, 0.2512 and their sum is 1.7057", () => {
    RAW.forEach((x, i) => expect(values.pow[i]).toBeCloseTo(Math.pow(x, 0.3), 12));
    expect(values.powSum).toBeCloseTo(RAW.reduce((a, x) => a + Math.pow(x, 0.3), 0), 12);
    expect(s.pow).toBe("0.9689, 0.4856, 0.2512");
    expect(n.powSum).toBe("1.7057");
  });

  it("the flattened shares at alpha 0.3 match the closed form: 0.568, 0.2847, 0.1473", () => {
    const want = flat(0.3);
    want.forEach((x, i) => expect(values.q[i]).toBeCloseTo(x, 12));
    expect(s.q).toBe("0.568, 0.2847, 0.1473");
    expect(n.q.map((x) => x)).toEqual(["0.568", "0.2847", "0.1473"]);
    expect(values.qSum).toBeCloseTo(1, 12);
  });

  it("the smallest language is about 14.7 times as often after flattening (0.1473 over 0.01)", () => {
    expect(s.lift).toBe("14.7");
    expect(values.q[2] / values.p[2]).toBeCloseTo(14.7267, 3);
  });

  it("the slider grid runs alpha 0 to 1 in tenths: 11 stops, alpha 0 equal, alpha 1 raw", () => {
    expect(values.steps).toHaveLength(11);
    values.steps.forEach((st, k) => expect(st.a).toBeCloseTo(k / 10, 12));
    for (const x of values.steps[0].q) expect(x).toBeCloseTo(1 / 3, 12);
    RAW.forEach((x, i) => expect(values.steps[10].q[i]).toBeCloseTo(x, 12));
    values.steps.forEach((st, k) => st.q.forEach((x, i) => expect(x).toBeCloseTo(flat(k / 10)[i], 12)));
  });

  it("the published exponents at alpha 0.5 match the data strings: 0.7034, 0.2224, 0.0741", () => {
    expect(subject.data.computed["sampling.alpha05"]).toBe("q = [0.7034, 0.2224, 0.0741]");
    flat(0.5).forEach((x, i) => expect(x.toFixed(4)).toBe(["0.7034", "0.2224", "0.0741"][i]));
  });

  it("the data string at alpha 0.3 matches the flattened shares: 0.568, 0.2847, 0.1473", () => {
    expect(subject.data.computed["sampling.alpha03"]).toContain("[0.568, 0.2847, 0.1473]");
    flat(0.3).forEach((x, i) => expect(x.toFixed(4)).toBe(["0.5680", "0.2847", "0.1473"][i]));
  });

  it("the published exponents are bound: mBERT 0.7, XLM-R 0.3, and the mBERT and XLM-R shares of the smallest language", () => {
    expect(values.smooth).toEqual({ mBERT: 0.7, XLMR: 0.3 });
    expect(n.smooth.mBERT).toBe("0.7");
    expect(n.smooth.XLMR).toBe("0.3");
    expect(values.mb.q[2]).toBeCloseTo(flat(0.7)[2], 12);
    expect(values.xl.q[2]).toBeCloseTo(flat(0.3)[2], 12);
  });

  it("f holds 4 dp strings with integers plain; n holds trimmed strings; the vocabulary prints with commas", () => {
    expect(f.p[0]).toBe("0.9000");
    expect(f.sizes[0]).toBe("90");
    expect(n.sizes[2]).toBe("1");
    expect(n.a1).toBe("0.3");
    expect(n.a0).toBe("1");
    expect(s.vocab.mBERT).toBe("110,000");
    expect(s.vocab.XLMR).toBe("250,000");
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("the input is 64 and 36 at alpha 0.5, not the worked example", () => {
    expect(compute.input).toEqual({ sizes: "[64, 36]", alpha: 0.5 });
    expect(compute.input.sizes).not.toBe(s.sizes);
  });

  it("options are raw 0.36, alpha 0 at 0.5, no division 0.6, and the key 3/7 = 0.4286 at index 3", () => {
    expect(compute.options[0]).toBeCloseTo(0.36, 12);
    expect(compute.options[1]).toBeCloseTo(0.5, 12);
    expect(compute.options[2]).toBeCloseTo(0.6, 12);
    expect(compute.options[3]).toBeCloseTo(3 / 7, 12);
    expect(compute.optionKeys).toEqual(["raw", "uniform", "unnormalised", "right"]);
    expect(cq.answer).toBe(3);
    expect(cq.compute).toBe(true);
    expect(subject.check.filter((q) => q.compute)).toHaveLength(1);
  });

  it("every option prints distinct at 4 dp, and the key's why prints the powered shares and 0.4286", () => {
    const shown = compute.options.map((x) => x.toFixed(4));
    expect(new Set(shown).size).toBe(4);
    const why = fill(cq.why[3], { ...values, input: compute.input });
    expect(why).toContain("0.6000");
    expect(why).toContain("0.4286");
  });

  it("labels are plain words over the input keys, and validateCompute reports no problems", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "7.2.1")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("answers are C, A, D, B, C (2, 0, 3, 1, 2); no option says all of the above", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each check question's Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("every check string fills, and the compute question fills only with its input", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value/);
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula") continue; // TeX braces, not placeholders
      const out = fill(t.s, valsForPath(t.path, subject, bound));
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("every maths segment renders through KaTeX and speaks without a backslash", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(t.s, true), t.path).not.toThrow();
        expect(speakTex(t.s), t.path).not.toMatch(/\\/);
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (p.math) expect(() => render(p.text, false), p.text).not.toThrow();
      }
    }
  });

  it("no raw TeX leaks into prose: outside $...$ no backslash, caret, underscore or lone dollar is left", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula") continue;
      // calc steps are monospace arithmetic (0.9^0.3 is the power written as a calculator line), not TeX: no backslash or dollar only.
      if (t.key === "calc") {
        expect(t.s, t.path).not.toMatch(/[\\$]/);
        continue;
      }
      const plain = t.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ");
      expect(plain, t.path).not.toMatch(/[\\^_]/);
      expect(plain, t.path).not.toMatch(/\$/);
    }
  });

  it("no source, slide, lecture or exam wording on any string or bound value", () => {
    for (const t of texts(subject)) expect(t.s, t.path).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });

  it("the intuition text is at most 80 words without its inline maths, and has no leftover braces", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("the smallest language gets 0.01 of the samples at α = 1 and 0.1473 at α = 0.3");
  });

  it("workItOut is a calc with six steps; seeIt has six captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the subject has seven theory groups, the first six in order", () => {
    expect(subject.theory.map((t) => t.label)).toEqual([
      "One model, many languages",
      "A shared subword vocabulary",
      "Balance the languages",
      "The curse of multilinguality",
      "What multilingual training gives",
      "mBERT and XLM-R side by side",
      "Remember",
    ]);
  });
});

describe("registry and shape", () => {
  it("the registry loads { subject, bind } for u7-2-1 and wires its lazy figures", async () => {
    await expectRegistryWired("u7-2-1");
  });

  it("no exam and no trainer: 7.2.1 has no Important problems and no Practise", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });
});

describe("theory: formulas, symbols, table, Remember", () => {
  const formulas = () => subject.theory.filter((t) => t.formula !== undefined);

  it("the one formula has its In words line and seven symbols", () => {
    const fs = formulas();
    expect(fs.map((t) => t.label)).toEqual(["Balance the languages"]);
    expect(fs[0].inWords).toBeTruthy();
    expect(fs[0].symbols).toHaveLength(7); // q, p, n, alpha, k, sum, and the k-index trio n_k, p_k, q_k
  });

  it("each symbol's TeX appears in its formula; a comma pair is checked part by part", () => {
    for (const t of formulas()) {
      for (const sym of t.symbols) {
        const tex = sym.sym.slice(1, -1);
        for (const part of tex.split(/,\\ ?/).map((p) => p.trim())) {
          expect(t.formula.includes(part), `${t.label}: ${part} is not in the formula`).toBe(true);
        }
      }
    }
  });

  it("every symbol has a meaning of 1 to 20 words", () => {
    for (const t of formulas()) {
      for (const sym of t.symbols) {
        const words = sym.means.trim().split(/\s+/).length;
        expect(words, sym.means).toBeLessThanOrEqual(20);
        expect(words, sym.means).toBeGreaterThan(0);
      }
    }
  });

  it("one table, owned by the mBERT and XLM-R item: caption, 3 columns, 6 rows, every row full, no other table", () => {
    const tables = subject.theory.filter((t) => t.table !== undefined);
    expect(tables.map((t) => t.label)).toEqual(["mBERT and XLM-R side by side"]);
    const { caption, cols, rows } = tables[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toEqual(["Question", "mBERT", "XLM-R"]);
    expect(rows).toHaveLength(6);
    for (const r of rows) expect(r).toHaveLength(cols.length);
  });

  it("the table cells fill with the bound values and print the vocabularies and exponents", () => {
    const { rows } = subject.theory.find((t) => t.table).table;
    const filled = rows.map((r) => r.map((c) => fill(c, values)));
    expect(filled[1]).toEqual(["Languages", "104 languages", "100 languages"]);
    expect(filled[2][1]).toContain("110,000");
    expect(filled[2][2]).toContain("250,000");
    expect(filled[4][1]).toContain("= 0.7");
    expect(filled[4][2]).toContain("= 0.3");
    expect(filled[5]).toEqual(["Share of the smallest language when sizes are 90, 9, 1", fill("{{n.mb.q.2}}", values), fill("{{n.xl.q.2}}", values)]);
  });

  it("Remember is last, five points, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });
});

describe("data drives the bound output", () => {
  it("a changed exponent in data moves the bound alpha, the flattened shares and the lift", () => {
    const d = structuredClone(subject);
    d.data.sampling.alphas = [1, 0.5];
    const b = bind(d);
    expect(b.values.n.a1).toBe("0.5");
    flat(0.5).forEach((x, i) => expect(b.values.q[i]).toBeCloseTo(x, 12));
    expect(b.values.s.lift).toBe("7.4");
    expect(b.values.s.q).toBe("0.7034, 0.2224, 0.0741");
  });

  it("changed sizes in data move the raw shares and the printed sizes", () => {
    const d = structuredClone(subject);
    d.data.sampling.sizes = [50, 40, 10];
    const b = bind(d);
    expect(b.values.total).toBe(100);
    expect(b.values.s.sizes).toBe("50, 40, 10");
    expect(b.values.s.p).toBe("0.5, 0.4, 0.1");
    expect(b.values.p[0]).toBeCloseTo(0.5, 12);
  });

  it("a changed vocabulary in data moves the printed vocabulary in the table source value", () => {
    const d = structuredClone(subject);
    d.data.vocab.XLMR = 300000;
    const b = bind(d);
    expect(b.values.s.vocab.XLMR).toBe("300,000");
  });

  it("bind rejects a size that is not above 0", () => {
    const d = structuredClone(subject);
    d.data.sampling.sizes = [90, 0, 1];
    expect(() => bind(d)).toThrow(/above 0/);
  });

  it("the compute input comes from data, so a changed data value moves the compute input and options", () => {
    const d = structuredClone(subject);
    d.data.exercise = { sizes: [80, 20], alpha: 0.5 };
    const b = bind(d);
    expect(b.compute.input).toEqual({ sizes: "[80, 20]", alpha: 0.5 });
    const r = Math.sqrt(0.2);
    const t = Math.sqrt(0.8) + r;
    expect(b.compute.options[0]).toBeCloseTo(0.2, 12);
    expect(b.compute.options[1]).toBeCloseTo(0.5, 12);
    expect(b.compute.options[2]).toBeCloseTo(r, 12);
    expect(b.compute.options[3]).toBeCloseTo(r / t, 12);
  });

  it("bind rejects a compute exercise without two sizes above 0", () => {
    const d = structuredClone(subject);
    d.data.exercise = { sizes: [64], alpha: 0.5 };
    expect(() => bind(d)).toThrow(/data\.exercise/);
  });
});

describe("typed-literal guard over the prose (R38, research section 9)", () => {
  // Each typed literal stands for a bound value; the pair is closed-form text vs bound text at the digits printed.
  const LITERALS = [
    ["104", "104", String(subject.data.languages.mBERT)],
    ["100", "100", String(subject.data.languages.XLMR)],
    ["90", "90", String(sizes[0])],
    ["9", "9", String(sizes[1])],
    ["0.90", (0.9).toFixed(2), values.p[0].toFixed(2)],
    ["0.09", (0.09).toFixed(2), values.p[1].toFixed(2)],
    ["0.01", (0.01).toFixed(2), values.p[2].toFixed(2)],
    ["0.3", "0.3", String(alphas[1])],
    ["0.568", flat(0.3)[0].toFixed(3), values.q[0].toFixed(3)],
    ["0.285", flat(0.3)[1].toFixed(3), values.q[1].toFixed(3)],
    ["0.147", flat(0.3)[2].toFixed(3), values.q[2].toFixed(3)],
    ["250000", String(250000), String(subject.data.vocab.XLMR)],
  ];
  // Structural: 1 is the bare size of the smallest language (the 90, 9 and 1 sentence) and the exponent 1; 0 is alpha 0.
  const STRUCTURAL = ["0", "1"];

  // All prose the app shows, with placeholders and inline maths removed. Thousands commas are removed so 250,000 reads as one number.
  const PROSE = [
    ...subject.theory.flatMap((t) => [
      t.label,
      t.inWords ?? "",
      ...(t.points ?? []),
      ...(t.symbols ?? []).map((x) => x.means),
      ...(t.pitfalls ?? []).flatMap((p) => [p.lead, p.text]),
      ...(t.table ? [t.table.caption, ...t.table.cols, ...t.table.rows.flat()] : []),
    ]),
    subject.intuition.text,
    ...subject.workItOut.steps.flatMap((x) => [x.label, x.calc, x.why]),
    ...subject.seeIt.steps.map((x) => x.caption),
    ...subject.check.flatMap((q) => [q.q, ...q.options, ...q.why]),
  ]
    .join("\n")
    .replace(/\{\{[^}]*\}\}/g, "#")
    .replace(/\$[^$]*\$/g, " ")
    .replace(/(\d),(\d{3})/g, "$1$2");

  it("every typed literal equals its bound value at the digits it prints, and appears in the prose", () => {
    for (const [lit, closed, bound] of LITERALS) {
      expect(closed, lit).toBe(lit.replace(/,/g, ""));
      expect(bound, lit).toBe(lit);
      expect(PROSE.includes(lit), `${lit} is listed but not in the prose`).toBe(true);
    }
  });

  it("every number in the prose is a listed literal or a structural number (no stale digit)", () => {
    const found = [...new Set([...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]))];
    const known = new Set([...LITERALS.map((r) => r[0]), ...STRUCTURAL]);
    expect(found.filter((x) => !known.has(x)), "unknown literals").toEqual([]);
  });

  it("the sizes sentence prints 90, 9 and 1 and the raw shares 0.90, 0.09, 0.01, as the data sizes", () => {
    expect(sizes).toEqual([90, 9, 1]);
    expect(subject.theory.find((t) => t.label === "Balance the languages").points).toContain(
      "For sizes 90, 9 and 1 the raw shares are 0.90, 0.09, 0.01.",
    );
  });
});
