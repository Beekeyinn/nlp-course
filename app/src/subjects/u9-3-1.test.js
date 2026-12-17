// 9.3.1 multimodal LLMs: binding, content, compute check, typed-literal guard (R38), data-driven inputs.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath, stackFormula } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u9/text/u9-3-1.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u9-3-1.js";

const bound = bind(subject);
const { values, compute } = bound;
const { n } = values;
const clone = () => structuredClone(subject);

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("224 x 224 with 16 x 16 patches: 14 x 14 = 196 per image, 588 for three", () => {
    expect(values.perSide).toEqual({ h: 224 / 16, w: 224 / 16 });
    expect(values.perImage).toBe(14 * 14);
    expect(values.total).toBe(3 * 196);
    expect([values.perImage, values.total]).toEqual([196, 588]);
  });

  it("2 of 8 experts run: 0.25", () => {
    expect(values.moe).toEqual({ experts: 8, topK: 2, fraction: 2 / 8 });
    expect(n.moe.fraction).toBe("0.25");
  });

  it("the explorer grid holds every side and patch pair, with totals for 1 to 5 images", () => {
    const { grid } = values;
    expect(grid.cells).toHaveLength(grid.sides.length);
    grid.cells.forEach((row, i) =>
      row.forEach((c, j) => {
        const per = grid.sides[i] / grid.patches[j];
        expect(c.perSide).toBe(per);
        expect(c.count).toBe(per * per);
        expect(c.totals).toEqual([1, 2, 3, 4, 5].map((k) => k * per * per));
      }),
    );
    expect(grid.maxTotal).toBe(5 * (224 / 8) ** 2);
    expect(grid.cells[grid.start.side][grid.start.patch].count).toBe(196);
    expect(grid.start.images).toBe(3);
  });

  it("the expert stops run top-1 to top-8 through the same fraction", () => {
    expect(values.experts.stops.map((s) => s.k)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(values.experts.stops.map((s) => s.fraction)).toEqual([1 / 8, 2 / 8, 3 / 8, 4 / 8, 5 / 8, 6 / 8, 7 / 8, 1]);
    expect(values.experts.stops[1].text).toBe("2 / 8 = 0.25");
    expect(values.experts.start).toBe(2);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, with its answer at index 1", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(1);
  });

  it("input is the 160 x 224 image, not the worked one", () => {
    expect(compute.input).toEqual({ height: 160, width: 224, patch: 16 });
    expect(compute.input.height).not.toBe(subject.data.patches.height);
  });

  it("options are the height squared, the key, the width squared and the sum", () => {
    expect(compute.optionKeys).toEqual(["heightTwice", "count", "widthTwice", "added"]);
    expect(compute.options).toEqual([10 * 10, 10 * 14, 14 * 14, 10 + 14]);
    expect(compute.options).toEqual([100, 140, 196, 24]);
  });

  it("every option prints distinct, and the key's why prints 140", () => {
    expect(new Set(compute.options.map(String)).size).toBe(4);
    expect(fill(cq.why[1], { ...values, input: compute.input })).toContain("140");
  });

  it("each why prints its own pieces: 10 down, 14 across, 10 x 10, 14 x 14 and 10 + 14", () => {
    const why = (i) => fill(cq.why[i], { ...values, input: compute.input });
    expect(why(0)).toContain("10 × 10 = 100");
    expect(why(1)).toContain("10 patches down");
    expect(why(1)).toContain("14 across");
    expect(why(2)).toContain("14 × 14 = 196");
    expect(why(3)).toContain("10 + 14 = 24");
  });

  it("the question fills its size from the input, and labels are plain words", () => {
    expect(fill(cq.q, { ...values, input: compute.input })).toContain("160 pixels high and 224 pixels wide");
    expect(() => fill(cq.q, values)).toThrow(/missing value/);
    expect(validateCompute(compute, "9.3.1")).toEqual([]);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, one compute question, and answers 2, 0, 1, 3, 2", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 1, 3, 2]);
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

  it("the token-count options all argue from a cause, with no claim that depends on a limit", () => {
    const q = subject.check[1];
    expect(q.options.every((o) => /because/.test(o))).toBe(true);
    expect(fill(q.options[0], values)).toBe("They add 588 tokens before any text, because every image gives 196 tokens of its own.");
  });

  it("every string fills against the bound values (the compute question also needs its input)", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words and names the tokens and the fraction", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("14 × 14 = 196 tokens");
    expect(filled).toContain("3 images cost 588");
    expect(filled).toContain("0.25 of that layer");
  });

  it("workItOut is a calc with four steps; seeIt has seven captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(4);
    expect(subject.seeIt.steps).toHaveLength(7);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(stackFormula(fill(t.s, vals)), true), t.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (p.math) expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("the formula speaks without a backslash", () => {
    for (const t of subject.theory.filter((x) => x.formula !== undefined)) expect(speakTex(stackFormula(t.formula))).not.toMatch(/\\/);
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });
});

describe("theory: formula, symbols, table, Remember", () => {
  const form = subject.theory[1];

  it("two formulas (patches, experts), each with In words, symbols and source lines under 60 characters", () => {
    const withFormula = subject.theory.filter((t) => t.formula);
    expect(withFormula).toHaveLength(2);
    for (const t of withFormula) {
      expect(t.inWords).toBeTruthy();
      expect(t.symbols.length).toBeGreaterThan(0);
      expect(Math.max(...t.formula.split("\n").map((l) => l.length))).toBeLessThan(60);
      for (const { sym } of t.symbols) expect(t.formula, sym).toContain(sym.replace(/^\$|\$$/g, "").replace(/\\\\/g, "\\"));
    }
  });

  it("each symbol's TeX appears in its formula and has a meaning of 1 to 20 words", () => {
    for (const { sym, means } of form.symbols) {
      const tex = sym.replace(/^\$|\$$/g, "").replace(/\\\\/g, "\\");
      expect(form.formula, sym).toContain(tex);
      const words = means.trim().split(/\s+/).length;
      expect(words, sym).toBeGreaterThanOrEqual(1);
      expect(words, sym).toBeLessThanOrEqual(20);
    }
  });

  it("the five old items keep their order, and the two new ones are reactOnly", () => {
    expect(subject.theory).toHaveLength(7);
    expect(subject.theory.slice(0, 5).map((t) => t.reactOnly)).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect(subject.theory.slice(0, 5).map((t) => t.label)).toEqual([
      "More than text",
      "Turning an image into tokens",
      "Mixture of experts is a different idea",
      "How such models are built",
      "New risks",
    ]);
    expect(subject.theory[5].reactOnly).toBe(true);
    expect(subject.theory[6].reactOnly).toBe(true);
  });

  it("table shape: one table (caption, 3 columns, 5 rows) on the new item; the others have none", () => {
    expect(subject.theory.filter((t) => t.table)).toHaveLength(1);
    const tb = subject.theory[5].table;
    expect(tb.caption).toBeTruthy();
    expect(tb.cols).toHaveLength(3);
    expect(tb.rows).toHaveLength(5);
    for (const row of tb.rows) expect(row).toHaveLength(3);
  });

  it("Remember is last, six points, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
    expect(last.points).toHaveLength(6);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(last.points.join(" ").split(/\s+/).length).toBeLessThanOrEqual(60);
  });

  it("no theory item holds a placeholder, and there is no exam or trainer", () => {
    for (const t of subject.theory) {
      const all = [...(t.points ?? []), ...(t.pitfalls ?? []).map((p) => p.text), t.inWords ?? ""].join(" ");
      expect(all, t.label).not.toMatch(/\{\{/);
    }
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const pts = (label) => subject.theory.find((t) => t.label === label).points.join(" ");
  const pit = (label) => subject.theory.find((t) => t.label === label).pitfalls[0].text;

  it("the patch item prints the sides, the per-image count and the total the bound values print", () => {
    const text = pts("Turning an image into tokens");
    expect(text).toContain(`A ${values.img.height} × ${values.img.width} image with ${values.img.patch} × ${values.img.patch} patches`);
    expect(text).toContain(`(${values.img.height} / ${values.img.patch})² = ${values.perSide.h}² = ${values.perImage} patch tokens`);
    expect(text).toContain(`Three such images give ${values.total} tokens`);
  });

  it("the patch pitfall prints the per-image count", () => {
    expect(pit("Turning an image into tokens")).toContain(`as ${values.perImage} patches show`);
  });

  it("the expert item prints the experts, the top k and the fraction", () => {
    const text = pts("Mixture of experts is a different idea");
    expect(text).toContain(`With ${values.moe.experts} experts and the top ${values.moe.topK} chosen, ${values.moe.topK}/${values.moe.experts} = ${n.moe.fraction}`);
  });

  it("the data's computed notes agree with the bound values", () => {
    const c = subject.data.computed;
    expect(c["patches.perImage"]).toBe(`(224 / 16) * (224 / 16) = ${values.perImage}`);
    expect(c["patches.threeImages"]).toBe(`3 * ${values.perImage} = ${values.total}`);
    expect(c["moe.activeFraction"]).toBe(`2 / 8 = ${n.moe.fraction}`);
  });

  it("the Check names the same numbers as the bound values", () => {
    const q = fill(subject.check[1].q, values);
    expect(q).toContain(`gives ${values.perImage} patch tokens`);
    expect(q).toContain(`${values.img.images} such images`);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed patch size moves the grid, the tokens and the sentences", () => {
    const s = clone();
    s.data.patches.patch = 32;
    const b = bind(s).values;
    expect(b.perSide).toEqual({ h: 7, w: 7 });
    expect(b.perImage).toBe(49);
    expect(b.total).toBe(147);
    expect(fill(s.seeIt.steps[2].caption, b)).toContain("7 × 7 = 49");
  });

  it("a changed image count moves the total only", () => {
    const s = clone();
    s.data.patches.images = 5;
    const b = bind(s).values;
    expect(b.perImage).toBe(196);
    expect(b.total).toBe(980);
  });

  it("a changed top k moves the fraction and the starting stop", () => {
    const s = clone();
    s.data.moe.topK = 4;
    const b = bind(s).values;
    expect(b.moe.fraction).toBe(0.5);
    expect(b.experts.start).toBe(4);
  });

  it("changed alternative sizes move the compute options and the key", () => {
    const s = clone();
    s.data.altPatches = { height: 96, width: 224, patch: 32 };
    const c = bind(s).compute;
    expect(c.options).toEqual([9, 21, 49, 10]);
  });

  it("a patch that does not divide the image throws", () => {
    const s = clone();
    s.data.patches.patch = 15;
    expect(() => bind(s)).toThrow(/does not divide/);
  });

  it("a worked image off the explorer stops throws", () => {
    const s = clone();
    s.data.explore.sides = [32, 64];
    expect(() => bind(s)).toThrow(/explore stops/);
  });
});

describe("registry wiring", () => {
  it("u9-3-1 loads, binds and has lazy Intuition and See figures", async () => {
    await expectRegistryWired("u9-3-1");
  });
});
