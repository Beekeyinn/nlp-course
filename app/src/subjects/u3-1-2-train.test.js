// 3.1.2 bind: the per-update arrays the network steps 9-12 print (a1, h1, zOut, d2, d1, b1, b2) against an independent loop.
import { describe, expect, it } from "vitest";
import { subject } from "../../../js/units/u3/text/u3-1-2.js";
import { ffnBackward, ffnStep } from "../../../js/core/ffn.js";
import { bind } from "./u3-1-2.js";

const { values } = bind(subject);
const D = subject.data;
const T = values.train;
const N = D.train.steps + 2; // update 0 (start) to update steps + 1

// Same loop the bind runs, written out here with the core functions: backward on the current P, record, then one step.
function replay() {
  let P = { W1: D.ffn.W1, b1: D.ffn.b1, W2: D.ffn.W2, b2: D.ffn.b2 };
  const rows = [];
  for (let i = 0; i < N; i += 1) {
    const g = ffnBackward(P, D.ffn.x, D.ffn.label);
    rows.push({ P, g });
    P = ffnStep(P, g, D.ffn.eta);
  }
  return rows;
}
const rows = replay();

const close = (a, b) => {
  expect(a).toHaveLength(b.length);
  a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 12));
};

describe("3.1.2 train arrays: one entry per update, from update 0 to steps + 1", () => {
  it("every per-update array has steps + 2 entries", () => {
    for (const key of ["losses", "ys", "a1", "h1", "zOut", "d2", "d1", "b1", "b2", "W1", "W2"]) {
      expect(T[key], key).toHaveLength(N);
    }
  });

  it("each array matches the independent replay of backward and step, update by update", () => {
    for (let i = 0; i < N; i += 1) {
      const { P, g } = rows[i];
      expect(T.losses[i]).toBeCloseTo(g.loss, 12);
      expect(T.ys[i]).toBeCloseTo(g.y, 12);
      close(T.a1[i], g.a1);
      close(T.h1[i], g.h);
      expect(T.zOut[i]).toBeCloseTo(g.z, 12);
      expect(T.d2[i]).toBeCloseTo(g.d2, 12);
      close(T.d1[i], g.d1);
      close(T.b1[i], P.b1);
      expect(T.b2[i]).toBeCloseTo(P.b2[0], 12);
    }
  });

  it("update 0 is the starting example, so the arrays agree with the first-update values", () => {
    expect(T.a1[0]).toEqual(values.a1);
    expect(T.h1[0]).toEqual(values.h1);
    expect(T.zOut[0]).toBe(values.zOut);
    expect(T.ys[0]).toBe(values.y);
    expect(T.losses[0]).toBe(values.loss);
    expect(T.d2[0]).toBe(values.back.d2);
    expect(T.d1[0]).toEqual(values.back.d1);
    expect(T.b1[0]).toEqual(values.b1);
    expect(T.b2[0]).toBe(values.b2[0]);
  });

  it("the arrays for update 1 are the starting network after one step (the weights the network prints as new)", () => {
    expect(T.b2[1]).toBeCloseTo(values.back.next.b2, 12);
    close(T.b1[1], values.back.next.b1);
    close(T.W1[1][0], values.back.next.W1[0]);
    expect(T.W2[1][0]).toBeCloseTo(values.back.next.W2[0], 12);
  });
});
