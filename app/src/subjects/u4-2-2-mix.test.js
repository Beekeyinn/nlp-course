// 4.2.2 bind for the Blend strip (exam Q1): raw mix values, their 4-dp mirrors under f.mix and m.mix, against an independent recompute.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { subject } from "../../../js/units/u4/text/u4-2-2.js";
import { attention, roundTo } from "../../../js/core/attention.js";
import { c422 } from "../../../js/units/u4/calc.js";
import { bind } from "./u4-2-2.js";

const { values } = bind(subject);
const { q1 } = subject.data.examples;
const c = c422(subject.data.examples);

// Independent: attention on the core, then the paper method (weights to 4 dp, each row scaled, rows added, 4 dp).
const att = attention(q1.Q, q1.K, q1.V);
const W = att.weights.map((w) => roundTo(w, 4));
const PARTS = W.map((w, j) => q1.V[j].map((v) => roundTo(w * v, 4)));
const SUM = PARTS[0].map((_, d) => roundTo(PARTS.reduce((a, r) => a + r[d], 0), 4));

// Plain one-rule text for a vector, as bind prints it: all whole numbers plain, otherwise every entry at 4 dp.
const vecText = (row) => {
  const whole = row.every(Number.isInteger);
  return `[${row.map((x) => (whole ? String(x) : x.toFixed(4))).join(", ")}]`;
};

describe("4.2.2 Blend values (raw, bind's values.mix)", () => {
  it("has exactly the raw keys the strip reads", () => {
    expect(Object.keys(values.mix).sort()).toEqual(["exactPart", "exactSum", "exactWeight", "exactWeightSum", "max", "part", "sum", "weight", "weightSum"]);
  });

  it("the weights are the core weights rounded to 4 dp: 0.6698 and 0.3302, which add to one", () => {
    expect(values.mix.weight).toEqual(W);
    expect(values.mix.weight).toEqual([0.6698, 0.3302]);
    expect(values.mix.weightSum).toBe(1);
    expect(values.mix.weight).toEqual(values.weights.map((w) => roundTo(w, 4)));
  });

  it("the exact weights are unrounded: they are the bound weights and they sum to one", () => {
    expect(values.mix.exactWeight).toEqual(c.q1Weights);
    expect(values.mix.exactWeight).toEqual(att.weights);
    expect(values.mix.exactWeightSum).toBeCloseTo(1, 12);
  });

  it("each part is its paper weight times its value row, rounded to 4 dp: [2.0094, 1.3396] and [0.3302, 1.3208]", () => {
    expect(values.mix.part).toEqual(PARTS);
    expect(values.mix.part).toEqual([
      [2.0094, 1.3396],
      [0.3302, 1.3208],
    ]);
  });

  it("the exact parts are the unrounded weight times the value row", () => {
    values.mix.exactWeight.forEach((w, j) => q1.V[j].forEach((v, d) => expect(values.mix.exactPart[j][d]).toBeCloseTo(w * v, 12)));
  });

  it("the paper sum is the sum of the rounded parts, [2.3396, 2.6604]: the exam hand value", () => {
    expect(values.mix.sum).toEqual(SUM);
    expect(values.mix.sum).toEqual([2.3396, 2.6604]);
  });

  it("the exact sum is the unrounded output, which prints as [2.3395, 2.6605]", () => {
    expect(values.mix.exactSum).toEqual(c.q1OutputExact);
    expect(values.mix.exactSum[0]).toBeCloseTo(2.33952, 4);
    expect(values.mix.exactSum[1]).toBeCloseTo(2.66048, 4);
    expect(values.mix.exactSum.map((x) => roundTo(x, 4))).toEqual([2.3395, 2.6605]);
  });

  it("the paper sum and the exact sum are NOT equal at 4 dp (the rounding caveat, kept on purpose)", () => {
    expect(values.mix.sum[0]).not.toBe(values.mix.exactSum.map((x) => roundTo(x, 4))[0]);
    expect(values.mix.sum[0]).toBe(2.3396);
    expect(roundTo(values.mix.exactSum[0], 4)).toBe(2.3395);
  });

  it("the max is the largest entry of V (the value bars scale by it)", () => {
    expect(values.mix.max).toBe(4);
    expect(values.mix.max).toBe(Math.max(...q1.V.flat()));
  });
});

describe("4.2.2 Blend mirrors (f.mix and m.mix)", () => {
  it("f.mix holds the same numbers as 4-dp strings: the weights, the weight sum and both sums", () => {
    expect(values.f.mix.weight).toEqual(["0.6698", "0.3302"]);
    expect(values.f.mix.weightSum).toBe("1.0000");
    expect(values.f.mix.sum).toEqual(["2.3396", "2.6604"]);
    expect(values.f.mix.exactSum).toEqual(["2.3395", "2.6605"]);
  });

  it("m.mix holds the value rows, the parts and the two sums as one printed vector each", () => {
    expect(values.m.mix.value).toEqual(q1.V.map(vecText));
    expect(values.m.mix.value).toEqual(["[3, 2]", "[1, 4]"]);
    expect(values.m.mix.part).toEqual(PARTS.map(vecText));
    expect(values.m.mix.part).toEqual(["[2.0094, 1.3396]", "[0.3302, 1.3208]"]);
    expect(values.m.mix.sum).toBe("[2.3396, 2.6604]");
    expect(values.m.mix.exactSum).toBe("[2.3395, 2.6605]");
  });
});

describe("4.2.2 Blend bind source", () => {
  it("bind does not import a text module: the values come from js/units and js/core, never from the authored text", () => {
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "u4-2-2.js"), "utf8");
    const imports = [...src.matchAll(/^import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
    expect(imports.length).toBeGreaterThan(0);
    for (const path of imports) expect(path, path).not.toMatch(/\/text\//);
  });
});
