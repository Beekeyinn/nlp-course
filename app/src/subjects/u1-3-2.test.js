// 1.3.2 Viterbi: binding values re-derived from an independent reference, content rules, exam checks and the typed-literal guard.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u1/text/u1-3-2.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u1-3-2.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain arrays, not js/core): toy model inputs copied from the spec, outputs recomputed here.
const TAGS = ["PRP", "VB", "NN"];
const PI = [0.6, 0.1, 0.3];
const A = [
  [0.05, 0.7, 0.25],
  [0.2, 0.5, 0.3],
  [0.1, 0.6, 0.3],
];
const VOCAB = ["they", "can", "fish", "run"];
const B = [
  [1, 0, 0, 0],
  [0, 0.4, 0.35, 0.25],
  [0, 0.2, 0.5, 0.3],
];
const emit = (j, w) => (w < 0 ? 0 : B[j][w]);
const idx = (words) => words.map((w) => VOCAB.indexOf(w));

function refViterbi(words) {
  const o = idx(words);
  const delta = [TAGS.map((_, j) => PI[j] * emit(j, o[0]))];
  const cand = [null];
  const psi = [null];
  for (let t = 1; t < o.length; t++) {
    const c = TAGS.map((_, j) => TAGS.map((_, i) => delta[t - 1][i] * A[i][j]));
    cand.push(c);
    psi.push(c.map((row) => row.indexOf(Math.max(...row))));
    delta.push(TAGS.map((_, j) => Math.max(...c[j]) * emit(j, o[t])));
  }
  const last = delta[o.length - 1].indexOf(Math.max(...delta[o.length - 1]));
  const path = new Array(o.length);
  path[o.length - 1] = last;
  for (let t = o.length - 1; t > 0; t--) path[t - 1] = psi[t][path[t]];
  return { delta, cand, psi, path, best: delta[o.length - 1][last], last };
}

function refAllChains(words) {
  const o = idx(words);
  let all = [];
  const walk = (p) => {
    if (p.length === o.length) {
      let pr = PI[p[0]] * emit(p[0], o[0]);
      for (let t = 1; t < o.length; t++) pr *= A[p[t - 1]][p[t]] * emit(p[t], o[t]);
      all.push({ p, pr });
      return;
    }
    for (let j = 0; j < 3; j++) walk([...p, j]);
  };
  walk([]);
  return all;
}

function refForward(words) {
  const o = idx(words);
  let alpha = TAGS.map((_, j) => PI[j] * emit(j, o[0]));
  for (let t = 1; t < o.length; t++) alpha = TAGS.map((_, j) => alpha.reduce((s, a, i) => s + a * A[i][j], 0) * emit(j, o[t]));
  return alpha.reduce((s, x) => s + x, 0);
}

const WORDS = ["they", "can", "fish"];
const VAR = [...WORDS, "run"];
const ALT = ["they", "can", "run"];
const ref = refViterbi(WORDS);
const refVar = refViterbi(VAR);
const refAlt = refViterbi(ALT);

// Every string the app fills or renders, with its path. figure is an author note and never rendered.
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);
const flat = (v) => [v].flat(Infinity);

const bound = bind();
const { values, compute } = bound;
const FILL_INPUT = { ...values, input: compute.input }; // Check fills the compute question with its input

describe("bind(): raw values against the independent reference", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("every raw number is finite; counts and sizes match the 3-tag, 3-word example", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(80);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(values.nTags).toBe(3);
    expect(values.T).toBe(3);
    expect(values.cells).toBe(9);
    expect(values.perWord).toBe(9);
    expect(values.paths).toBe(27);
    expect(values.steps).toBe(27);
    expect(values.paths).toBe(refAllChains(WORDS).length);
  });

  it("trellis delta matches the reference cell by cell", () => {
    expect(values.delta).toHaveLength(3);
    values.delta.forEach((row, t) => row.forEach((x, j) => expect(x, `delta ${t}.${j}`).toBeCloseTo(ref.delta[t][j], 12)));
    expect(values.delta[1][1]).toBeCloseTo(0.168, 12);
    expect(values.delta[2][2]).toBeCloseTo(0.0252, 12);
  });

  it("candidates (word 2 and 3, k = word - 2) and back-pointers match the reference", () => {
    expect(values.candidates).toHaveLength(2);
    values.candidates.forEach((col, k) =>
      col.forEach((row, j) => row.forEach((x, i) => expect(x, `cand ${k}.${j}.${i}`).toBeCloseTo(ref.cand[k + 1][j][i], 12))),
    );
    values.pick.forEach((col, k) => col.forEach((x, j) => expect(x).toBeCloseTo(Math.max(...ref.cand[k + 1][j]), 12)));
    expect(values.back).toEqual([
      [0, 0, 0],
      [1, 1, 1],
    ]);
    expect(values.candidates[0][1]).toEqual([expect.closeTo(0.42, 12), 0, 0]);
    expect(values.candSum).toBeCloseTo(0.102, 12);
  });

  it("best chain: path PRP VB VB, last tag VB, probability 0.0294, same as brute force", () => {
    expect(values.path).toEqual(ref.path);
    expect(values.last).toBe(ref.last);
    expect(values.bestProb).toBeCloseTo(ref.best, 12);
    expect(values.bruteBest).toBeCloseTo(ref.best, 12);
    expect(values.bestProb).toBeCloseTo(0.0294, 12);
  });

  it("exam variant (they can fish run): delta column 4, best 0.00378, tags PRP VB NN VB", () => {
    refVar.delta.forEach((row, t) => row.forEach((x, j) => expect(values.varDelta[t][j]).toBeCloseTo(x, 12)));
    expect(values.varBest).toBeCloseTo(refVar.best, 12);
    expect(values.varBest).toBeCloseTo(0.00378, 12);
    expect(values.varCand[1]).toBeCloseTo(0.0147, 12);
    expect(values.varCand[2]).toBeCloseTo(0.01512, 12);
    expect(values.varPaths).toBe(81);
    expect(values.varSteps).toBe(36);
    expect(values.varT).toBe(4);
    expect(values.varTags).toEqual(refVar.path.map((j) => j + 1));
    expect(values.varTags).toEqual([1, 2, 3, 2]);
  });

  it("exam checker keys: examLast and varLast are 4 numbers, examTags is 1-based", () => {
    expect(values.examLast).toEqual([...ref.delta[2], ref.best]);
    expect(values.examTags).toEqual(ref.path.map((j) => j + 1));
    expect(values.varLast).toEqual([...refVar.delta[3], refVar.best]);
  });

  it("pitfall numbers: unseen word 0, underflow 0.1^400 = 0 directly and -921.0 in logs, 59,049 chains against 90 steps at T = 10", () => {
    expect(values.unseenProb).toBe(0);
    expect(values.underBase).toBe(0.1);
    expect(values.underN).toBe(400);
    expect(values.longDirect).toBe(0);
    expect(values.longLog).toBeCloseTo(400 * Math.log(0.1), 9);
    expect(values.pathsLong).toBe(3 ** 10);
    expect(values.stepsLong).toBe(90);
    expect(values.stepsLinear).toBe(30);
    expect(values.pathsFlipped).toBe(10 ** 3);
  });

  it("the unseen word jump scores exactly zero in the reference too", () => {
    expect(refViterbi(["they", "jump", "fish"]).best).toBe(0);
  });

  it("alt compute example (they can run): last column, forward sum and best candidate", () => {
    expect(values.alt.lastPRP).toBeCloseTo(refAlt.delta[2][0], 12);
    expect(values.alt.lastVB).toBeCloseTo(refAlt.delta[2][1], 12);
    expect(values.alt.lastNN).toBeCloseTo(refAlt.delta[2][2], 12);
    expect(values.alt.best).toBeCloseTo(refAlt.best, 12);
    expect(values.alt.forward).toBeCloseTo(refForward(ALT), 12);
    expect(values.alt.noEmission).toBeCloseTo(Math.max(...refAlt.cand[2].flat()), 12);
    expect(values.alt.paths).toBe(refAllChains(ALT).length);
  });
});

describe("bind(): display strings", () => {
  it("values.f holds 4-decimal strings for the trellis and final probabilities", () => {
    expect(values.f.delta[0]).toEqual(["0.6000", "0.0000", "0.0000"]);
    expect(values.f.delta[1][1]).toBe("0.1680");
    expect(values.f.delta[2][1]).toBe("0.0294");
    expect(values.f.bestProb).toBe("0.0294");
    expect(values.f.unseenProb).toBe("0.0000");
    expect(values.f.alt.best).toBe("0.0210");
    expect(values.f.alt.forward).toBe("0.0433");
  });

  it("every f leaf is a string of 4 decimals (or a count), with no NaN, undefined or dash placeholder", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(40);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$|^\d+$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("s holds tags, chains and comma-joined model rows as plain strings", () => {
    expect(values.s.tags).toEqual(TAGS);
    expect(values.s.tagLine).toBe("PRP VB VB");
    expect(values.s.varTagLine).toBe("PRP VB NN VB");
    expect(values.s.sentence).toBe("they can fish");
    expect(values.s.pi).toBe("0.6, 0.1, 0.3");
    expect(values.s.from[1]).toEqual(["PRP", "PRP", "PRP"]);
    expect(values.s.from[2]).toEqual(["VB", "VB", "VB"]);
    expect(values.s.longLog1).toBe("-921.0");
    expect(values.c.pathsLong).toBe("59,049");
    expect(values.c.pathsFlipped).toBe("1,000");
  });
});

describe("compute question", () => {
  const computeIdx = subject.check.findIndex((q) => q.compute === true);

  it("exactly one check question is compute, and it is the last one", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(computeIdx).toBe(4);
  });

  it("compute input is the alternative sentence and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ words: "they can run" });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("options are the three mistakes plus the best probability, sorted ascending and distinct at 4 dp", () => {
    const expected = [refAlt.delta[2][2], Math.max(...refAlt.delta[2]), refForward(ALT), Math.max(...refAlt.cand[2].flat())].sort(
      (a, b) => a - b,
    );
    expect(compute.options.map((n) => fmt(n))).toEqual(expected.map((n) => fmt(n)));
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
  });

  it("the correct value (largest of the recomputed last column) appears once, at the index of check answer", () => {
    const correct = Math.max(...refViterbi(compute.input.words.split(" ")).delta.at(-1));
    const hits = compute.options.map((n, i) => [n, i]).filter(([n]) => fmt(n) === fmt(correct));
    expect(hits).toHaveLength(1);
    expect(hits[0][1]).toBe(subject.check[computeIdx].answer);
    expect(compute.options[subject.check[computeIdx].answer]).toBeCloseTo(0.021, 12);
  });
});

describe("content rules", () => {
  it("the check has exactly five questions with the expected correct answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the correct option is never the strictly longest by more than 25 percent", () => {
    subject.check.forEach((q, i) => {
      const lens = q.options.map((o) => fill(o, FILL_INPUT).length);
      const correct = lens[q.answer];
      const others = lens.filter((_, k) => k !== q.answer);
      if (correct > Math.max(...others)) {
        expect(correct / Math.max(...others), `check ${i}`).toBeLessThanOrEqual(1.25);
      }
    });
  });

  it("every check question, option and explanation fills with the bound values", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? FILL_INPUT : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.words\}\}/);
  });

  it("the Q3 claim: PRP has the largest transition into VB, and the PRP candidate is the one that loses", () => {
    const into = A.map((row) => row[1]);
    expect(into).toEqual([0.7, 0.5, 0.6]);
    expect(into[0]).toBe(Math.max(...into));
    expect(values.candidates[1][1][0]).toBe(0);
    expect(values.pick[1][1]).toBeCloseTo(0.084, 12);
    expect(values.s.from[2][1]).toBe("VB");
    expect(fill(subject.check[2].options[3], values)).toContain("0.0840");
  });

  it("the Q1 option set: 90 steps and 59,049 chains is the correct pair; T N is the linear mistake", () => {
    const q = subject.check[0];
    expect(fill(q.options[q.answer], values)).toBe("90 steps and 59,049 chains");
    expect(fill(q.options[0], values)).toBe("30 steps and 59,049 chains");
    expect(fill(q.options[3], values)).toBe("90 steps and 1,000 chains");
  });

  it("the exam 2 wording: third word is NN although VB scored higher there, and the candidate from NN beats the one from VB", () => {
    expect(values.varDelta[2][1]).toBeGreaterThan(values.varDelta[2][2]);
    expect(values.varTags[2]).toBe(3);
    expect(values.varCand[2]).toBeGreaterThan(values.varCand[1]);
    const ans = subject.exam[1].parts[2].answer;
    expect(ans).toContain("The third word is NN although VB scored higher at that word");
  });

  it("seeIt claims: first column has zero for the other tags; step 2 and 3 both from one tag each", () => {
    expect(values.delta[0][1]).toBe(0);
    expect(values.delta[0][2]).toBe(0);
    expect(values.s.from[1][1]).toBe(values.s.from[1][2]);
    expect(values.s.from[2][1]).toBe(values.s.from[2][2]);
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("trainer: counts match at three words; the 10-word counts are 59,049 and 90", () => {
    expect(values.paths).toBe(values.steps);
    expect(fill(subject.trainer.parts[2].answer, values)).toContain("At 3 words the two counts happen to match");
    expect(fill(subject.trainer.parts[2].answer, values)).toContain("59,049 chains against 90 steps");
  });

  it("the intuition claims: a tie at T = 3 and 90 steps against 59,049 chains at T = 10", () => {
    const t = fill(subject.intuition.text, values);
    expect(t).toContain("3 tags");
    expect(t).toContain("27 possible tag chains");
    expect(t).toContain("27 steps");
    expect(t).toContain("59,049 chains against 90 steps");
  });

  it("every string field fills against the bound values, with no leftover braces or NaN", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(120);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? FILL_INPUT : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every placeholder in a string is replaced by its bound value (no dropped value)", () => {
    let checked = 0;
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? FILL_INPUT : values;
      const out = fill(t.s, vals);
      for (const m of t.s.matchAll(/\{\{\s*([^{}]*?)\s*\}\}/g)) {
        checked += 1;
        expect(out, `${t.path}: ${m[1]}`).toContain(String(at(vals, m[1])));
      }
    }
    expect(checked).toBeGreaterThan(150);
  });

  it("the worked answers state the best probability and the tag chain in words", () => {
    expect(fill(subject.exam[0].parts[1].answer, values)).toContain("The largest is 0.0294, in VB.");
    expect(fill(subject.trainer.parts[3].answer, values)).toContain("The largest is 0.0294, in VB. Following the back-pointers gives PRP VB VB.");
    expect(fill(subject.trainer.parts[4].answer, values)).toContain("probability 0.0294");
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? FILL_INPUT : values;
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
    expect(maths).toBeGreaterThanOrEqual(40);
  });

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference, and no raw TeX outside maths", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue; // display maths, checked by the KaTeX test
      const vals = /^s\.check\.4\./.test(t.path) ? FILL_INPUT : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(SLIDE_REF);
      expect(out, t.path).not.toMatch(EXAM_REF);
      const prose = splitMath(out)
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join(" ");
      expect(prose, t.path).not.toMatch(/\\|\$/);
      expect(RAW_TEX.test(prose), t.path).toBe(false);
    }
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("four numeric parts carry the expected keys and tolerances; the rest have no numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.1", "0.2", "1.1", "1.2"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["examLast", "examTags", "varLast", "varTags"]);
    expect(checked.map((x) => x.pt.check.tol)).toEqual([1e-4, undefined, 1e-4, undefined]);
    expect(subject.exam[0].parts[0].check).toBeUndefined();
  });

  it("each expected key resolves to finite numbers with the reference length", () => {
    const lengths = { examLast: 4, examTags: 3, varLast: 4, varTags: 4 };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      const v = flat(at(values, key));
      expect(v, key).toHaveLength(lengths[key]);
      for (const n of v) expect(Number.isFinite(n), key).toBe(true);
    }
  });

  it("each expected key is accepted by checkAnswer at its true numbers, and rejects a changed one", () => {
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      const tol = x.pt.check.tol ?? 1e-3;
      const want = flat(at(values, key));
      expect(checkAnswer(want, want, tol).ok, key).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 1 : n));
      expect(checkAnswer(wrong, want, tol).ok, key).toBe(false);
    }
  });

  it("the typed-to-4dp answers pass the four numeric parts", () => {
    expect(checkAnswer("0, 0.0294, 0.0252, 0.0294", flat(values.examLast), 1e-4).ok).toBe(true);
    expect(checkAnswer("1, 2, 2", flat(values.examTags)).ok).toBe(true);
    // 4-dp typing of 0.00378 and 0.002646 is inside the 1e-4 absolute tolerance: accepted.
    expect(checkAnswer("0, 0.0038, 0.0026, 0.0038", flat(values.varLast), 1e-4).ok).toBe(true);
    expect(checkAnswer("0, 0.0050, 0.0026, 0.0038", flat(values.varLast), 1e-4).ok).toBe(false);
    expect(checkAnswer("0, 0.00378, 0.002646, 0.00378", flat(values.varLast), 1e-4).ok).toBe(true);
    expect(checkAnswer("1, 2, 3, 2", flat(values.varTags)).ok).toBe(true);
  });

  it("a tag-number check rejects a wrong tag at one word, and names the count when the count is wrong", () => {
    expect(checkAnswer("1, 2, 3", flat(values.examTags)).ok).toBe(false);
    expect(checkAnswer("1, 2", flat(values.examTags))).toMatchObject({ ok: false, error: "Expected 3 numbers, got 2." });
  });

  it("the exam 1 part 3 tags are PRP VB VB; the exam 2 part 3 tags are PRP VB NN VB", () => {
    expect(values.examTags).toEqual([1, 2, 2]);
    expect(values.varTags).toEqual([1, 2, 3, 2]);
  });
});

// Decimals typed in prose must be bound strings (R38). Integers and words are checked by the table below.
const TYPED_DECIMALS = new Set([...strLeaves(values.f), ...strLeaves(values.s)].flatMap((s) => s.match(/-?\d+\.\d+/g) ?? []));

describe("typed-literal guard (R38)", () => {
  // Literal in the prose, and the bound value it stands for at the digits printed.
  const TYPED = [
    ["0.0000", values.f.unseenProb],
    ["0.1", values.underBase.toFixed(1)],
    ["-921.0", values.s.longLog1],
    ["400", String(values.underN)],
    ["10", String(values.longT)],
    ["3 coarse tags", `${values.nTags} coarse tags`],
  ];
  const raw = texts(subject).map((t) => t.s).join("\n");

  it("each typed literal equals the bound value it stands for at the digits printed", () => {
    for (const [lit, bound] of TYPED) expect(bound, lit).toBe(lit);
    expect(values.f.unseenProb).toBe("0.0000");
    expect(values.s.longLog1).toBe("-921.0");
    expect(values.underN).toBe(400);
  });

  it("every decimal in filled prose, outside maths, is a bound string", () => {
    const found = new Map();
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? FILL_INPUT : values;
      const prose = splitMath(fill(t.s, vals))
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join(" ");
      for (const m of prose.matchAll(/(?<![\w.])-?\d+\.\d+/g)) if (!found.has(m[0])) found.set(m[0], t.path);
    }
    const unknown = [...found].filter(([lit]) => !TYPED_DECIMALS.has(lit) && !["0.0000", "0.1", "-921.0"].includes(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("the raw decimal literals in the prose are the ones in the table", () => {
    const literals = new Set();
    for (const t of texts(subject)) for (const m of t.s.replace(/\{\{[^}]*\}\}/g, " ").matchAll(/(?<![\w.])-?\d+\.\d+/g)) literals.add(m[0]);
    expect([...literals].sort()).toEqual(["-921.0", "0.0000", "0.1"]);
  });

  it("integer literals in the prose: 10 words, 400 powers, 3 tags, 27 chains, 59,049 and 90 steps all match the bound values", () => {
    expect(raw).toContain("10");
    expect(values.longT).toBe(10);
    expect(raw).toContain("400");
    expect(values.underN).toBe(400);
    expect(values.c.pathsLong).toBe("59,049");
    expect(values.stepsLong).toBe(90);
    expect(raw).toContain("3 coarse tags");
  });

  it("no sentence claims a tolerance, rounding gap or an unverified source (R40)", () => {
    for (const t of texts(subject)) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|±|the slides|lecture/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module imports only the core and the formatter, never the text module", () => {
    const body = src("app/src/subjects/u1-3-2.js");
    expect(body).not.toMatch(/units\/u1\/text/);
    expect(body).toMatch(/js\/core\/hmm\.js/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u1/text/u1-3-2.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u1-3-2 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u1-3-2");
  });
});

describe("fixed defects (formerly it.fails pins)", () => {
  it("check Q4 stem names the tag with the best last-column score correctly (VB, not NN)", () => {
    const stem = fill(subject.check[3].q, values);
    expect(stem).toContain(`belongs to the tag ${values.s.last}`);
    expect(stem).toContain("belongs to the tag VB");
    const right = fill(subject.check[3].options[subject.check[3].answer], values);
    expect(right).toContain("ends in VB");
    expect(fill(subject.check[3].why[1], values)).not.toMatch(/\bNN\b/);
    for (const w of subject.check[3].why) expect(fill(w, values)).not.toMatch(/\bNN\b/);
  });

  it("exam 2 part 2 prints every column 4 entry with four decimals, no bare 0", () => {
    const ans = fill(subject.exam[1].parts[1].answer, values);
    expect(ans).toContain("Column 4 is [0.0000, ");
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
