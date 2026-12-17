// 3.2.1 recurrent neural networks: binding values, content rules, exam checks, typed-literal guard and forbidden wording.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u3/text/u3-2-1.js";
import { EXAM_REF, SLIDE_REF, refHits } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u3-2-1.js";
import { rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain Math, not js/core): scalar RNN a = whh h + wxh x + b, h = tanh(a), h0 given.
const runRef = (whh, wxh, b, xs, h0) => {
  let h = h0;
  return xs.map((x) => {
    const a = whh * h + wxh * x + b;
    h = Math.tanh(a);
    return { a, h };
  });
};
const sigmoidRef = (x) => 1 / (1 + Math.exp(-x));

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const flat = (v) => [v].flat(Infinity);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs: never rendered.
function texts(v, key = "", path = "s", out = []) {
  if (typeof v === "string") {
    if (key !== "figure" && key !== "reuse" && key !== "source") out.push({ path, key, s: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "data") texts(x, k, `${path}.${k}`, out);
  }
  return out;
}

const bound = bind(subject);
const { values, compute } = bound;
const { whh, wxh, b } = { whh: 0.5, wxh: 1, b: 0 };
const XS = [1, 0.5, -1];
const worked = runRef(whh, wxh, b, XS, 0);
const mem = runRef(1, 1, 0, [1, 0, 0], 0);

describe("bind(subject): raw values against an independent reference", () => {
  it("bind with no subject throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves are the f and c display strings only", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(30);
  });

  it("worked run: pre-activations 1, 0.8808, -0.6466 and states 0.7616, 0.7068, -0.5694", () => {
    values.a.forEach((x, i) => expect(x).toBeCloseTo(worked[i].a, 12));
    values.h.forEach((x, i) => expect(x).toBeCloseTo(worked[i].h, 12));
    expect(values.f.a.map((s) => s)).toEqual(["1.0000", "0.8808", "-0.6466"]);
    expect(values.f.h.map((s) => s)).toEqual(["0.7616", "0.7068", "-0.5694"]);
  });

  it("worked run: the two sum terms per step match wxh x and whh h", () => {
    values.fromX.forEach((x, i) => expect(x).toBeCloseTo(wxh * XS[i], 12));
    const hs = [0, worked[0].h, worked[1].h];
    values.fromH.forEach((x, i) => expect(x).toBeCloseTo(whh * hs[i], 12));
    expect(values.f.fromX.map((s) => s)).toEqual(["1.0000", "0.5000", "-1.0000"]);
    expect(values.f.fromH.map((s) => s)).toEqual(["0.0000", "0.3808", "0.3534"]);
  });

  it("slopes are 1 - h^2 of the worked run (tanh derivative), and memory example states match", () => {
    values.slope.forEach((s, i) => expect(s).toBeCloseTo(1 - worked[i].h ** 2, 12));
    values.memA.forEach((x, i) => expect(x).toBeCloseTo(mem[i].a, 12));
    values.memH.forEach((x, i) => expect(x).toBeCloseTo(mem[i].h, 12));
    expect(values.f.memA).toEqual(["1.0000", "0.7616", "0.6420"]);
    expect(values.f.memH).toEqual(["0.7616", "0.6420", "0.5663"]);
    expect(values.h1).toBeCloseTo(mem[0].h, 12);
    expect(values.h2h3[0]).toBeCloseTo(mem[1].h, 12);
    expect(values.h2h3[1]).toBeCloseTo(mem[2].h, 12);
  });

  it("memory example: sigmoid of the old state is 0.6817 (not the old site's 0.6819), tanh-free sum 0.7616", () => {
    expect(values.memSigmoid).toBeCloseTo(sigmoidRef(mem[1].a), 12);
    expect(values.f.memSigmoid).toBe("0.6817");
    expect(values.f.memSigmoid).not.toBe("0.6819");
    expect(values.memNoTanh).toBeCloseTo(0.7616, 4);
    expect(values.zeroState).toBe(0);
    expect(values.impossible).toBe(1.3);
  });

  it("parameter counts: 4096 + 640 + 64 = 4800; nn.RNN style 4864; hidden 128 gives 17792", () => {
    const nh = 64;
    const nx = 10;
    expect(values.nh).toBe(nh);
    expect(values.nx).toBe(nx);
    expect(values.paramsWhh).toBe(nh * nh);
    expect(values.paramsWxh).toBe(nh * nx);
    expect(values.paramsBias).toBe(nh);
    expect(values.paramsOne).toBe(nh * nh + nh * nx + nh);
    expect(values.paramsTorch).toBe(nh * nh + nh * nx + 2 * nh);
    expect(values.paramsOne).toBe(4800);
    expect(values.paramsTorch).toBe(4864);
    expect(values.wide).toBe(128);
    expect(values.wideWhh).toBe(16384);
    expect(values.wideWxh).toBe(1280);
    expect(values.paramsWide).toBe(128 * 128 + 128 * 10 + 128);
    expect(values.paramsWide).toBe(17792);
  });

  it("small layer (input 3, hidden 4): 32 learned, 36 with two biases, 28 weights only, 16 recurrent, 12 input", () => {
    expect(values.small).toEqual({ nx: 3, nh: 4, params: 32, torch: 36, weightsOnly: 28, recurrent: 16, inputWeights: 12 });
    expect(values.small.params).toBe(4 * 4 + 4 * 3 + 4);
    expect(values.small.torch).toBe(4 * 4 + 4 * 3 + 2 * 4);
  });

  it("values.c holds thousands separators for every count of 4 digits and up", () => {
    const { window: winStrings, ...counts } = values.c;
    expect(winStrings).toEqual({ params: ["1,984", "3,904", "7,744"], crossParams: "5,184" });
    expect(counts).toEqual({
      paramsWhh: "4,096",
      paramsWxh: "640",
      paramsBias: "64",
      paramsOne: "4,800",
      paramsTorch: "4,864",
      wideWhh: "16,384",
      wideWxh: "1,280",
      paramsWide: "17,792",
    });
  });

  it("compute question: input is the alternative example and each option matches the reference", () => {
    expect(compute.input).toEqual({ whh: 0.5, wxh: 2, b: 0.1, hPrev: 0.4, x: 0.3 });
    expect(compute.options).toHaveLength(4);
    const { whh: w, wxh: wx, b: bb, hPrev, x } = compute.input;
    const a = w * hPrev + wx * x + bb;
    const want = [Math.tanh(a - bb), sigmoidRef(a), Math.tanh(a), a].sort((p, q) => p - q);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(want[i], 9));
  });

  it("compute options print as 0.6640, 0.7109, 0.7163, 0.9000 and are distinct at 4 decimals", () => {
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.6640", "0.7109", "0.7163", "0.9000"]);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
  });

  it("the correct compute value, recomputed from the input, appears exactly once at the check answer index", () => {
    const { whh: w, wxh: wx, b: bb, hPrev, x } = compute.input;
    const right = fmt(Math.tanh(w * hPrev + wx * x + bb));
    const hits = compute.options.filter((n) => fmt(n) === right);
    expect(right).toBe("0.7163");
    expect(hits).toHaveLength(1);
    const q = subject.check.find((c) => c.compute === true);
    expect(compute.options.findIndex((n) => fmt(n) === right)).toBe(q.answer);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("check: five questions, exactly one compute question, expected answers, and no 'all of the above'", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check[4].compute).toBe(true);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 0, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("every check question fills with the bound values (the compute question also gets its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i} q`).not.toThrow();
      q.options.forEach((o) => expect(() => fill(o, vals), `check ${i} option`).not.toThrow());
      q.why.forEach((w) => expect(() => fill(w, vals), `check ${i} why`).not.toThrow());
    });
  });

  it("the compute question throws without its input (guards the compute wiring)", () => {
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.whh\}\}/);
  });

  it("each check answer's correct option is consistent with its why (the 'Correct:' line sits at the answer index)", () => {
    subject.check.forEach((q, i) => {
      const correct = q.why.map((w, j) => [j, w.startsWith("Correct")]).filter(([, ok]) => ok);
      expect(correct.map(([j]) => j), `check ${i}`).toEqual([q.answer]);
    });
  });

  it("option length: the correct option is at most 1.25 times the mean length of the other three", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const len = q.options.map((o) => fill(o, vals).length);
      const others = len.filter((_, j) => j !== q.answer);
      const mean = others.reduce((s, n) => s + n, 0) / others.length;
      expect(len[q.answer], `check ${i}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("the compute why lines use the alternative numbers: no bias 0.6640, sigmoid 0.7109, tanh 0.7163, sum 0.9000", () => {
    const vals = { ...values, input: compute.input };
    const why = subject.check[4].why.map((w) => fill(w, vals));
    expect(why[0]).toContain("0.6640");
    expect(why[1]).toContain("0.7109");
    expect(why[2]).toContain("0.7163");
    expect(why[2]).toContain("0.9000");
    expect(why[3]).toContain("0.9000");
  });

  it("the calc steps fill: worked run numbers and the parameter count line", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values));
    expect(calc[1]).toContain("= 1.0000");
    expect(calc[1]).toContain("= 0.7616");
    expect(calc[2]).toContain("= 0.8808");
    expect(calc[2]).toContain("= 0.7068");
    expect(calc[3]).toContain("= -0.6466");
    expect(calc[3]).toContain("= -0.5694");
    expect(calc[4]).toContain("4,096");
    expect(calc[4]).toContain("total = 4,800");
  });

  it("workItOut has five steps (kind calc) and seeIt has five captions", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(5);
  });

  it("every string field fills against the bound values, with no leftover braces or NaN", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check.4."));
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      if (t.key !== "formula" && t.key !== "tex") expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
    for (const q of subject.check.slice(0, 4)) {
      for (const s of [q.q, ...q.options, ...q.why]) expect(fill(s, values)).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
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
    expect(maths).toBeGreaterThanOrEqual(25); // 28 maths pieces at writing time
  });

  it("the theory formula and its in-words line are present and the formula is display maths", () => {
    const f = subject.theory[1];
    expect(f.formula).toMatch(/\\hid\{h_t\}/);
    expect(f.inWords).toMatch(/^the new memory/);
  });
});

describe("window network against the RNN (plain-Math reference)", () => {
  const win = (nh, nx, w) => nh * (nx * w) + nh; // weights over the window's numbers plus one bias per unit
  const rnn = (nh, nx) => nh * nh + nh * nx + nh;

  it("window counts at 3, 6 and 12 words, hidden size 64, word size 10", () => {
    expect(values.windowParams).toEqual([win(64, 10, 3), win(64, 10, 6), win(64, 10, 12)]);
    expect(values.windowParams).toEqual([1984, 3904, 7744]);
    expect(values.window.inputs).toEqual([30, 60, 120]);
  });

  it("the crossover is the smallest window whose count exceeds the RNN's 4,800: 8 words, and 7 is still below", () => {
    expect(rnn(64, 10)).toBe(4800);
    expect(win(64, 10, 7)).toBeLessThanOrEqual(4800);
    expect(win(64, 10, 8)).toBeGreaterThan(4800);
    expect(values.windowCross).toBe(8);
    expect(values.window.crossParams).toBe(win(64, 10, 8));
    expect(values.window.ratio).toBeCloseTo((4800 - 64) / 640, 12);
  });
});

describe("exam checks", () => {
  // Expected key and tolerance for each numeric check, fixed here: a key pointing elsewhere fails.
  const EXPECTED = [
    ["0.1", "h1", undefined],
    ["0.2", "h2h3", undefined],
    ["1.1", "paramsOne", undefined],
    ["1.2", "paramsTorch", undefined],
    ["1.3", "paramsWide", undefined],
    ["2.1", "windowParams", undefined],
    ["2.2", "paramsOne", undefined],
    ["2.3", "windowCross", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("the eight numeric parts carry the expected keys; parts without a numeric answer have no check", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(checked.map((x) => x.pt.check.tol)).toEqual(EXPECTED.map(([, , t]) => t));
    expect(subject.exam[0].parts[0].check).toBeUndefined();
    expect(subject.exam[0].parts[3].check).toBeUndefined();
    expect(subject.exam[2].parts[0].check).toBeUndefined();
    for (const item of subject.exam) {
      expect(item.prompt).toContain("(10 marks)");
      expect(item.parts.reduce((a, p) => a + p.marks, 0)).toBe(10);
    }
    expect(subject.exam[1].parts[0].check).toBeUndefined();
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key resolves to finite numbers and passes checkAnswer at its true value, and fails when one number moves", () => {
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      const want = flat(at(values, key));
      for (const n of want) expect(Number.isFinite(n), key).toBe(true);
      expect(checkAnswer(want, want, tolOf(x)).ok, key).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, key).toBe(false);
    }
  });

  it("the typed true numbers pass every numeric check; a wrong count is named", () => {
    const TYPED = { h1: "0.7616", h2h3: "0.6420, 0.5663", paramsOne: "4800", paramsTorch: "4864", paramsWide: "17792", windowParams: "1984, 3904, 7744", windowCross: "8" };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
    expect(checkAnswer("0.6420", flat(values.h2h3))).toMatchObject({ ok: false, error: "Expected 2 numbers, got 1." });
  });

  it("the sigmoid trap is rejected: 0.6817 typed for h1 fails (h1 is tanh(1) = 0.7616)", () => {
    expect(checkAnswer("0.6817", flat(values.h1)).ok).toBe(false);
  });

  it("exam check steps fill with real numbers and no placeholder survives", () => {
    const steps = subject.exam[1].parts[3].check.steps;
    expect(steps.map((s) => fill(s, values)).join(" ")).toContain("128 × 128");
  });
});

// Every decimal typed in the prose: the bound value it stands for, printed to the digits it shows. Sign handled apart (the minus sign is "−" in prose).
const TYPED = [
  ["0.7616", ["h.0", "memH.0", "h1"], 4],
  ["0.7068", ["h.1"], 4],
  ["0.5694", ["h.2"], 4],
  ["0.8808", ["a.1"], 4],
  ["0.6466", ["a.2"], 4],
  ["0.6420", ["memH.1", "h2h3.0"], 4],
  ["0.5663", ["memH.2", "h2h3.1"], 4],
  ["0.5", ["whh"], 1],
  ["1.3", ["impossible"], 1],
  ["7.4", ["window.ratio"], 1],
];
// Integer literals the prose types from bound counts: a comma-grouped count must equal the bound value.
const COUNTS = [
  ["4,800", "paramsOne"],
  ["4,864", "paramsTorch"],
  ["4,096", "paramsWhh"],
  ["640", "paramsWxh"],
  ["16,384", "wideWhh"],
  ["1,280", "wideWxh"],
  ["17,792", "paramsWide"],
];

describe("typed-literal guard", () => {
  const prose = texts(subject).map((t) => ({ ...t, s: t.s.replace(/\{\{[^}]*\}\}/g, " ") }));
  const joined = prose.map((t) => t.s).join("\n");

  it("each typed decimal equals the bound value it stands for, at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => Math.abs(at(values, p)).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => Math.abs(at(values, p)).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table (no unlisted number slips in)", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("each count literal in the prose equals its bound value, and the comma-grouped form is the one printed", () => {
    for (const [lit, key] of COUNTS) {
      expect(values[key].toLocaleString("en-US"), key).toBe(lit);
    }
    expect(joined).toContain("4,800");
    expect(joined).toContain("4,864");
  });

  it("window-network counts typed in the exam answer match the bound values: 1,984, 3,904, 7,744, 5,184 at window 8, 4,736 and 7.4", () => {
    const answers = subject.exam[2].parts.map((p) => p.answer).join(" ");
    values.window.params.forEach((n) => expect(answers).toContain(n.toLocaleString("en-US")));
    expect(answers).toContain(values.window.crossParams.toLocaleString("en-US"));
    expect(answers).toContain((values.paramsOne - values.nh).toLocaleString("en-US"));
    expect(values.window.cross).toBe(8);
    expect(values.window.perWord).toBe(640);
    expect(joined).toContain("640 × window + 64");
  });

  it("the old site's wrong sigmoid value 0.6819 is absent from every visible string", () => {
    expect(joined).not.toContain("0.6819");
  });

  it("no visible sentence claims a tolerance or a rounding gap", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
    }
  });
});

describe("forbidden wording and wiring", () => {
  it("no visible string carries slide, lecture or class-material wording, or sample-exam wording", () => {
    const hits = [];
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals).replace(/\$[^$]*\$/g, " ");
      for (const h of refHits(out)) hits.push(`${t.path}: ${h}`);
    }
    expect(hits).toEqual([]);
  });

  it("the only raw TeX allowed is inside $...$: no lone $ touching \\ _ or ^", () => {
    for (const t of texts(subject)) {
      expect(t.s, t.path).not.toMatch(/\$[\\_^]|[\\_^]\$/);
    }
  });

  it("the figure source files carry no slide or sample-exam wording in their text", () => {
    for (const rel of ["app/src/figures/u3/u3-2-1-intuition.jsx", "app/src/figures/u3/u3-2-1-see.jsx"]) {
      const body = src(rel);
      expect(body.match(SLIDE_REF), rel).toBeNull();
      expect(body.match(EXAM_REF), rel).toBeNull();
    }
  });

  it("the bind module imports only js/core and js/ui/format (never calc.js or the text file)", () => {
    const body = src("app/src/subjects/u3-2-1.js");
    expect(body).not.toMatch(/units\/u3\/(calc|maps|bind|kit|checks|text)/);
    expect(body).not.toMatch(/from "\.\.\/\.\.\/\.\.\/js\/units/);
  });

  it("registry loads { subject, bind } for u3-2-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u3-2-1");
  });
});

describe("softened sharing claim", () => {
  it("says separate weights per step need many more parameters, not that they overfit quickly", () => {
    const all = JSON.stringify(subject);
    expect(all).toContain("Separate weights per step would need many more parameters, so sharing is efficient.");
    expect(all).not.toContain("would overfit quickly");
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
