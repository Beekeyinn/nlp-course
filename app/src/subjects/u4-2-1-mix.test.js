// 4.2.1 bind: the Blend values for token 2 (raw numbers, the printed copies under f and m) against an independent recompute.
import { describe, expect, it } from "vitest";
import { subject } from "../../../js/units/u4/text/u4-2-1.js";
import { attention, matmul, roundTo } from "../../../js/core/attention.js";
import { bind } from "./u4-2-1.js";

const { values } = bind(subject);
const { qkv } = subject.data.examples;

// Independent: Q, K, V from X and the weight matrices with the core matmul, then attention on them.
const Q = matmul(qkv.X, qkv.Wq);
const K = matmul(qkv.X, qkv.Wk);
const V = matmul(qkv.X, qkv.Wv);
const att = attention(Q, K, V);
const weights = att.weights[1].map((w) => roundTo(w, 4)); // token 2's row, weights to 4 dp as the hand blend uses them
const parts = weights.map((w, j) => V[j].map((v) => roundTo(w * v, 4)));
const sum = parts[0].map((_, d) => roundTo(parts.reduce((a, r) => a + r[d], 0), 4));

// Plain one-rule text for a vector, as bind prints it: all whole numbers plain, otherwise every entry at 4 dp.
const vecText = (row) => {
  const whole = row.every(Number.isInteger);
  return `[${row.map((x) => (whole ? String(x) : x.toFixed(4))).join(", ")}]`;
};

describe("4.2.1 Blend values for token 2", () => {
  it("the token is 2, and the weights are token 2's weights rounded to 4 dp, which sum to one", () => {
    expect(values.mix.token).toBe(2);
    expect(values.mix.weight).toEqual(weights);
    expect(values.mix.weight).toEqual([0.1956, 0.8044]);
    expect(values.mix.weightSum).toBe(1);
  });

  it("each part is its weight times its value row, rounded to 4 dp, and the rows are the bound V", () => {
    expect(values.mix.part).toEqual(parts);
    expect(values.mix.part).toEqual([
      [0.1956, 0],
      [1.6088, 0.8044],
    ]);
    expect(values.mix.max).toBe(Math.max(...V.flat()));
  });

  it("the sum is the sum of the parts, and it equals the exact output row for token 2 at 4 dp", () => {
    expect(values.mix.sum).toEqual(sum);
    expect(values.mix.sum).toEqual([1.8044, 0.8044]);
    expect(values.mix.sum).toEqual(att.output[1].map((x) => roundTo(x, 4)));
  });

  it("f.mix holds the same numbers as strings at 4 dp: the weights and the sum weight", () => {
    expect(values.f.mix.weight).toEqual(["0.1956", "0.8044"]);
    expect(values.f.mix.weightSum).toBe("1.0000");
  });

  it("m.mix holds the value rows, the parts and the sum as one printed vector each", () => {
    expect(values.m.mix.value).toEqual(V.map(vecText));
    expect(values.m.mix.part).toEqual(parts.map(vecText));
    expect(values.m.mix.part).toEqual(["[0.1956, 0.0000]", "[1.6088, 0.8044]"]);
    expect(values.m.mix.sum).toBe("[1.8044, 0.8044]");
    expect(values.m.output).toContain(values.m.mix.sum); // the printed output matrix has this row for token 2
  });
});
