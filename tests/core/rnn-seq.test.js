// node:test for js/core/rnn-seq.js. Hand-derived values for w_hh 0.5, w_xh 1, b 0, h0 0, inputs 1, 0.5, -1, every target 0.5; finite-difference check.
import assert from "node:assert/strict";
import { test } from "node:test";
import { rnnForward, scalarRnn } from "../../js/core/lstm.js";
import { rnnSeqBptt } from "../../js/core/rnn-seq.js";

const p = { whh: 0.5, wxh: 1, b: 0 };
const xs = [[1], [0.5], [-1]];
const ys = [[0.5], [0.5], [0.5]];
const near = (a, e, tol = 5e-5) => assert.ok(Math.abs(a - e) <= tol, `expected ${e}, got ${a}`);
const run = (q = p) => rnnSeqBptt(scalarRnn(q), xs, [0], ys);

test("per-step losses 1/2 (h - 0.5)^2 = 0.0342, 0.0214, 0.5718 add up to 0.6274", () => {
  const r = run();
  near(r.losses[0], 0.5 * 0.2616 ** 2, 1e-4);
  near(r.losses[0], 0.0342);
  near(r.losses[1], 0.0214);
  near(r.losses[2], 0.5718);
  near(r.loss, 0.6274);
});

test("gradient at each state is its own error plus what returns from the next step", () => {
  const r = run();
  near(r.own[3], -1.0694);
  near(r.dh[3], -1.0694);
  near(r.da[3], -0.7227);
  near(r.dh[2], 0.2068 + 0.5 * -0.7227);
  near(r.dh[2], -0.1545);
  near(r.da[2], -0.0773);
  near(r.dh[1], 0.2616 + 0.5 * -0.0773);
  near(r.dh[1], 0.2229);
  near(r.da[1], 0.0936);
});

test("weight gradients: w_hh -0.5697, w_xh 0.7777, b -0.7064", () => {
  const r = run();
  near(r.gWhh[0][0], -0.0773 * 0.7616 + -0.7227 * 0.7068, 1e-3);
  near(r.gWhh[0][0], -0.5697);
  near(r.gWxh[0][0], 0.0936 * 1 + -0.0773 * 0.5 + -0.7227 * -1, 1e-3);
  near(r.gWxh[0][0], 0.7777);
  near(r.gb[0], 0.0936 - 0.0773 - 0.7227, 1e-3);
  near(r.gb[0], -0.7064);
});

test("each gradient matches a central finite difference of the summed loss", () => {
  const r = run();
  const fd = (k) => (run({ ...p, [k]: p[k] + 1e-6 }).loss - run({ ...p, [k]: p[k] - 1e-6 }).loss) / 2e-6;
  near(r.gWhh[0][0], fd("whh"), 1e-7);
  near(r.gWxh[0][0], fd("wxh"), 1e-7);
  near(r.gb[0], fd("b"), 1e-7);
});

test("a loss at the last step only reduces to the single-target case: dh[3] = h3 - y and no later step feeds back", () => {
  const last = rnnSeqBptt(scalarRnn(p), xs, [0], [[0], [0], [0.5]]);
  const h = rnnForward(scalarRnn(p), xs, [0]).map((s) => s.h[0]);
  near(last.own[3], h[2] - 0.5, 1e-12);
  near(last.dh[3], h[2] - 0.5, 1e-12);
});
