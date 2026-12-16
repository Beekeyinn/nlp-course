// 3.3.2 binding: bind(subject) -> raw values, values.f 4-dp strings, values.c count strings, compute data.
// Recomputes from subject.data with the core: js/units/u3/calc.js reads all nine text files, so it is not imported here.
import { cellPath, cumProd, forgetGate, gruParams, hadamard, lstmParams, lstmScalarRun, rnnParams, sigmoid } from "../../../js/core/lstm.js";
import { coupledCell, peepholeGate, stackedLstmParams } from "../../../js/core/lstm-variants.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { weightH: 1, weightX: 0.5, bias: 0.1, hPrev: 0.2, x: -1 };

// Old Check question: gate values given directly, so the hidden state is one tanh away.
const HQ = { f: 0.9, i: 0.2, cand: 0.5, o: 0.5, cPrev: 2 };

// Old Check question: parameter count of a tiny layer.
const SMALL = { nx: 3, nh: 2 };

const thousands = (n) => n.toLocaleString("en-US");
const hand = (x) => Number(fmt(x)); // value as a student writes it: 4 decimals

// One run row -> descriptive names. `f`/`c` stay free: values.f and values.c are display namespaces.
const named = (r) => ({
  x: r.x,
  hPrev: r.hPrev,
  cPrev: r.cPrev,
  pre: r.pre,
  forget: r.f,
  input: r.i,
  cand: r.cand,
  output: r.o,
  keep: r.fc,
  write: r.ic,
  cell: r.c,
  tanhCell: r.tanhC,
  hidden: r.h,
});

export function bind(subject) {
  const d = subject.data;
  const [one] = lstmScalarRun(d.step.p, [d.step.x], d.step.h, d.step.c);
  const two = lstmScalarRun(d.two.p, d.two.xs, d.two.h0, d.two.c0);
  const exam = lstmScalarRun(d.examTwo.p, d.examTwo.xs, d.examTwo.h0, d.examTwo.c0);

  // Forget gate on vectors: z = [h, x], hidden part first (matrix Wf is 3 x 4).
  const demo = d.slide27;
  const gate = forgetGate(demo.Wf, demo.bf, demo.h, demo.x);
  const keepVec = hadamard(gate.f, demo.c);

  const { fs, ws, slopes } = d.path;
  const rnnFactors = ws.map((w, j) => w * slopes[j]);
  const decay = (f, n) => cumProd(Array(n).fill(f)).at(-1);

  // Compute question: right answer plus three common mistakes.
  const W = [[ALT.weightH, ALT.weightX]];
  const right = forgetGate(W, [ALT.bias], [ALT.hPrev], [ALT.x]);
  const swapped = forgetGate(W, [ALT.bias], [ALT.x], [ALT.hPrev]); // stack [x, h]: wrong order
  const noBias = forgetGate(W, [0], [ALT.hPrev], [ALT.x]);

  // Variants of the worked step: a peephole forget gate, and a coupled cell with i = 1 - f.
  const peepPre = one.pre.f + d.variants.peep * d.step.c;
  const coupled = coupledCell({ f: one.f, cPrev: one.cPrev, cand: one.cand, o: one.o });
  const { nx: sx, nh: sh, layers } = d.stack;
  const uni = stackedLstmParams({ nx: sx, nh: sh, layers });
  const bi = stackedLstmParams({ nx: sx, nh: sh, layers, bidirectional: true });
  const stack = {
    nx: sx,
    nh: sh,
    layers,
    one: stackedLstmParams({ nx: sx, nh: sh }).total,
    second: uni.perLayer[1],
    two: uni.total,
    biOne: stackedLstmParams({ nx: sx, nh: sh, bidirectional: true }).total,
    biOut: bi.outSize,
    biSecond: bi.perLayer[1],
    biTwo: bi.total,
  };

  const hqCell = HQ.f * HQ.cPrev + HQ.i * HQ.cand;
  const hqTanh = Math.tanh(hqCell);

  const raw = {
    ...named(one),
    p: d.step.p,
    gates1: [one.f, one.i, one.cand, one.o],
    oTimesC: one.o * one.c, // hand-written pitfall: output gate times cell state, tanh skipped
    hRounded: hand(one.o) * hand(one.tanhC), // factors rounded to 4 decimals before multiplying
    stackSwapped: sigmoid(d.step.p.fh * d.step.x + d.step.p.fx * d.step.h + d.step.p.fb), // [x, h] instead of [h, x]
    two: two.map(named),
    examTwo: exam.map(named),
    examTwoStep1: [exam[0].c, exam[0].h],
    examTwoStep2: [exam[1].c, exam[1].h],
    // Vector forget-gate demo (3 x 4 weights). Names avoid f/c: those are display namespaces.
    demoPre: gate.pre,
    demoF: gate.f,
    demoKeep: keepVec,
    demoStatedKeep: hadamard(demo.statedF, demo.c),
    variants: {
      peep: d.variants.peep,
      peepPre,
      peepF: peepholeGate(one.pre.f, d.variants.peep, d.step.c),
      coupledI: coupled.i,
      coupledWrite: coupled.write,
      coupledC: coupled.c,
      coupledTanh: coupled.tanhC,
      coupledH: coupled.h,
    },
    peepF: peepholeGate(one.pre.f, d.variants.peep, d.step.c),
    coupledI: coupled.i,
    coupledC: coupled.c,
    coupledH: coupled.h,
    stack,
    stackOne: stack.one,
    stackSecond: stack.second,
    biOneOut: [stack.biOne, stack.biOut],
    biTwo: stack.biTwo,
    pathLstm: cellPath(fs, 0, fs.length),
    rnnFactors,
    pathRnn: cumProd(rnnFactors).at(-1),
    longLstm: decay(d.path.longF, d.path.longSteps),
    longRnn: decay(d.path.rnnF, d.path.longSteps),
    nx: d.count.nx,
    nh: d.count.nh,
    paramsLstm: lstmParams(d.count.nh, d.count.nx, 1),
    paramsLstmTwoBias: lstmParams(d.count.nh, d.count.nx, 2),
    paramsRnn: rnnParams(d.count.nh, d.count.nx, 1),
    hq: { ...HQ, cell: hqCell, tanhCell: hqTanh, hidden: HQ.o * hqTanh, oTimesC: HQ.o * hqCell },
    small: {
      ...SMALL,
      oneBlock: SMALL.nh * (SMALL.nh + SMALL.nx) + SMALL.nh,
      lstm: lstmParams(SMALL.nh, SMALL.nx, 1),
      gru: gruParams(SMALL.nh, SMALL.nx, 1),
      noBias: 4 * SMALL.nh * (SMALL.nh + SMALL.nx),
    },
    alt: { pre: right.pre[0], forget: right.f[0], swapped: swapped.f[0], noBias: noBias.f[0] },
  };

  // Counts of 10000 or more print with a thousands separator.
  const c = { lstm: thousands(raw.paramsLstm), lstmTwoBias: thousands(raw.paramsLstmTwoBias), rnn: thousands(raw.paramsRnn) };

  // Ascending, so the position gives nothing away: [no sigmoid, swapped, no bias, right].
  const keyed = {
    noSigmoid: right.pre[0],
    swapped: swapped.f[0],
    noBias: noBias.f[0],
    right: right.f[0],
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), c, st: fmtTree(stack) }, compute: { input: { ...ALT }, options, optionKeys, labels: { weightH: "hidden weight", weightX: "input weight", bias: "bias", hPrev: "previous hidden state", x: "input" } } };
}
