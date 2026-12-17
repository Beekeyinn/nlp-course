// 9.3.2 binding. Takes loaded text subject. Raw numbers top level; f = 4 dp strings, n = trimmed strings, t = wording strings.
// Every number from js/core. The traced run counts each stage after the goal as one step, so step k shows p^k.
import { deadline, stepSuccess, successCurve } from "../../../js/core/safety.js";
import { fmtTree } from "./fmt-tree.js";
import { trim4 as plain } from "./u9-shared.js";

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (k) => [...String(k)].map((ch) => SUP[ch]).join("");
const EPS = 1e-12;

export function bind(subject) {
  const D = subject.data;
  const [lo, hi] = D.reliability.perStep;
  const counts = D.reliability.steps;
  const nMax = Math.max(...counts);
  const mid = counts[1];

  // p^n for 0.95 at 5, 10, 20 and 0.99 at 10, checked against the plotted curve.
  const run = (p, n) => ({ p, n, value: stepSuccess(p, n) });
  const runs = [run(lo, counts[0]), run(lo, counts[1]), run(lo, counts[2]), run(hi, counts[1])];
  for (const r of runs) {
    const drawn = successCurve(r.p, nMax)[r.n - 1];
    if (Math.abs(drawn - r.value) > EPS) throw new Error(`u9-3-2: curve ${drawn} differs from ${r.value} at p ${r.p}, n ${r.n}`);
  }

  // The deadline task: start day plus allowed days, as the tool computes it.
  const { start, days } = D.task;
  const dl = deadline(start, days);
  const tr = D.trace;
  const stateDays = `${tr.daysKey} = ${days}`;
  const stateBoth = `${stateDays}, ${tr.deadlineKey} = ${dl}`;
  const lookup = `${tr.lookup}("${tr.topic}")`;
  const call = `${tr.compute}(${start}, ${days})`;
  const message = `${tr.message} ${dl}`;
  const send = `${tr.send}("${message}")`;
  const reply = `"${days} days allowed"`;

  // One row per stage: what happens, the state after it, the box that acts, and each box's latest result.
  const spec = [
    { id: "goal", what: `goal: ${tr.goal}`, state: tr.empty },
    { id: "decide", what: `decide: ${lookup}`, state: tr.empty, out: { decide: tr.words.lookup } },
    { id: "tool", what: `tool returns ${reply}`, state: tr.empty, out: { tool: `${days} days allowed` } },
    { id: "observe", what: `observe: store ${stateDays}`, state: stateDays, out: { observe: `stores ${days} days` } },
    { id: "decide", what: `decide: ${call}`, state: stateDays, out: { decide: tr.words.compute } },
    { id: "tool", what: `tool returns day ${dl}`, state: stateDays, out: { tool: `day ${dl}` } },
    { id: "observe", what: `observe: store ${tr.deadlineKey} = ${dl}`, state: stateBoth, out: { observe: `stores day ${dl}` } },
    { id: "decide", what: `decide: ${send}`, state: stateBoth, out: { decide: tr.words.send } },
    { id: "gate", what: "gate: hold the send until a person approves it", state: stateBoth, out: { gate: tr.words.hold } },
  ];
  let boxOut = { goal: tr.topic };
  const steps = spec.map((s, k) => {
    boxOut = { ...boxOut, ...s.out };
    const success = stepSuccess(lo, k);
    return { k, id: s.id, what: s.what, state: s.state, success, power: `${plain(lo)}${sup(k)}`, boxOut };
  });
  const last = steps[steps.length - 1];

  // Check compute: the alternative p and n, one real mistake per wrong option.
  const A = D.altCheck;
  const all = stepSuccess(A.p, A.steps);
  const alt = { p: A.p, steps: A.steps, linear: 1 - A.steps * (1 - A.p), one: A.p, fail: 1 - all, all };

  const raw = {
    p: { lo, hi },
    reliability: D.reliability,
    runs,
    start: { p: lo, n: mid, value: runs[1].value },
    ref: { p: hi, n: mid, value: runs[3].value },
    nMax,
    ranges: D.ranges,
    task: { start, days, deadline: dl },
    trace: { count: last.k, steps, last: { k: last.k, success: last.success } },
    alt,
  };

  const t = { goal: tr.goal, topic: tr.topic, lookup, call, send, message, reply, stateDays, stateBoth };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), t },
    compute: {
      input: { p: A.p, steps: A.steps },
      options: [alt.linear, alt.one, alt.fail, alt.all],
      optionKeys: ["linear", "one", "fail", "all"],
      labels: { p: "success per step", steps: "steps" },
    },
  };
}
