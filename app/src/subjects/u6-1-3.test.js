// 6.1.3: binding, content, exam checks, trainer, typed-literal guard (R38). Pattern: u4-2-1.test.js.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u6/text/u6-1-3.js";
import { SLIDE_REF, EXAM_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u6-1-3.js";
import { texts, rawLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Closed forms written out here, not read from js/core: independent check.
const choose = (n, k) => {
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i;
  return r;
};
// Chance that a strict majority of n chains (each right with chance p) is right.
const majority = (p, n) => {
  let sum = 0;
  for (let k = Math.floor(n / 2) + 1; k <= n; k += 1) sum += choose(n, k) * p ** k * (1 - p) ** (n - k);
  return sum;
};

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite before any formatting (f, s are strings and are skipped)", () => {
    const { f, s, ...raw } = values;
    expect(typeof f).toBe("object");
    expect(typeof s).toBe("object");
    const leaves = rawLeaves(raw);
    expect(leaves.length).toBeGreaterThan(50);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("the worked lab example: 7 batches of 18 minus 12 failed gives total 126 and usable 114", () => {
    expect(values.lab.batches * values.lab.perBatch).toBe(126);
    expect(values.lab.total).toBe(126);
    expect(values.lab.usable).toBe(114);
    expect(values.labUsable).toBe(114);
  });

  it("the tutor price: 3 hours x 6 weeks = 18 hours, gross 270, 20% saving 54, pay 216", () => {
    expect(values.tutor.hours).toBe(18);
    expect(values.tutor.gross).toBe(270);
    expect(values.tutor.saving).toBe(54);
    expect(values.tutor.pay).toBe(216);
    expect(values.tutorPay).toBe(216);
  });

  it("the vote on the five chains: winner 114 with 3 votes, share 0.6, and the two minor answers", () => {
    expect(values.n).toBe(5);
    expect(values.vote.winner).toBe(114);
    expect(values.vote.votes).toBe(3);
    expect(values.vote.share).toBeCloseTo(0.6, 12);
    expect(values.sharePct).toBe(60);
    expect(values.tallyAnswers).toEqual(["114", "126", "112"]);
    expect(values.tallyShares[0]).toBeCloseTo(0.6, 12);
    expect(values.voteWinnerShare).toEqual([114, values.vote.share]);
  });

  it("majority of 5 at p = 0.6: need 3, three terms that sum to the closed form 0.68256", () => {
    expect(values.need).toBe(3);
    expect(values.terms.map((t) => t.k)).toEqual([3, 4, 5]);
    expect(values.terms.map((t) => t.ways)).toEqual([10, 5, 1]);
    values.terms.forEach((t) => {
      expect(t.prob).toBeCloseTo(choose(5, t.k) * 0.6 ** t.k * 0.4 ** (5 - t.k), 12);
    });
    expect(values.pMajority).toBeCloseTo(majority(0.6, 5), 12);
    expect(values.pMajority).toBeCloseTo(0.68256, 12);
    expect(values.terms.reduce((a, t) => a + t.prob, 0)).toBeCloseTo(values.pMajority, 12);
  });

  it("the compute alternative: p 0.7, n 3 gives single 0.7, two right 0.441, all right 0.343, one or more 0.973, majority 0.784", () => {
    expect(values.alt.need).toBe(2);
    expect(values.alt.single).toBe(0.7);
    expect(values.alt.twoRight).toBeCloseTo(3 * 0.7 ** 2 * 0.3, 12);
    expect(values.alt.allRight).toBeCloseTo(0.7 ** 3, 12);
    expect(values.alt.atLeastOne).toBeCloseTo(1 - 0.3 ** 3, 12);
    expect(values.alt.majority).toBeCloseTo(majority(0.7, 3), 12);
    expect(values.alt.majority).toBeCloseTo(0.784, 12);
  });

  it("the extra exam problem: lab 24 x 5 minus 9 gives total 120 and usable 111; votes of 7 chains win 111 with 4 votes", () => {
    expect(values.ex.lab.total).toBe(120);
    expect(values.ex.lab.usable).toBe(111);
    expect(values.exLabAnswer).toEqual([120, 111]);
    expect(values.ex.n).toBe(7);
    expect(values.ex.vote.winner).toBe(111);
    expect(values.ex.vote.votes).toBe(4);
    expect(values.exVoteWinnerShare).toEqual([111, 4 / 7]);
  });

  it("the extra exam majority: p 0.8 and 3 chains give 3 x 0.8^2 x 0.2 plus 0.8^3, which is 0.896", () => {
    const closed = 3 * 0.8 ** 2 * 0.2 + 0.8 ** 3;
    expect(values.ex.majority).toBeCloseTo(closed, 12);
    expect(values.exMajority).toBeCloseTo(0.896, 12);
    expect(values.ex.majTerms[0]).toBeCloseTo(3 * 0.8 ** 2 * 0.2, 12);
    expect(values.ex.majTerms[1]).toBeCloseTo(0.8 ** 3, 12);
  });

  it("intuition start values sit on the worked example: p 0.6 and five chains", () => {
    expect(values.pStart).toBe(0.6);
    expect(values.nStart).toBe(5);
    expect(values.p).toBe(0.6);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the printed numbers", () => {
    expect(values.f.lab.total).toBe("126.0000");
    expect(values.f.lab.usable).toBe("114.0000");
    expect(values.f.tutor.pay).toBe("216.0000");
    expect(values.f.vote.share).toBe("0.6000");
    expect(values.f.pMajority).toBe("0.6826");
    expect(values.f.terms.map((t) => t.prob)).toEqual(["0.3456", "0.2592", "0.0778"]);
    expect(values.f.alt.majority).toBe("0.7840");
    expect(values.f.ex.majority).toBe("0.8960");
    expect(values.f.ex.vote.share).toBe("0.5714");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(40);
    // Vote answers (114, 126, 112) print as the plain label; every other number is 4 dp.
    const labels = new Set(values.tallyAnswers);
    for (const s of strings) {
      if (labels.has(s)) continue;
      expect(s).toMatch(/^-?\d+\.\d{4}$/);
    }
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });

  it("the vote strings name the tally and the minor answers", () => {
    expect(values.s.votes).toBe("114, 114, 126, 114, 112");
    expect(values.s.tally).toBe("114 × 3, 126 × 1, 112 × 1");
    expect(values.s.minor).toBe("126 and 112");
    expect(values.s.exVotes).toBe("111, 120, 111, 105, 111, 111, 117");
    expect(values.s.exTally).toBe("111 × 4, 120 × 1, 105 × 1, 117 × 1");
  });

  it("compute input is the alternative (p 0.7, n 3) and the labels are plain words", () => {
    expect(compute.input).toEqual({ p: 0.7, n: 3 });
    const { input, labels } = compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });

  it("compute options: four finite numbers, distinct at 4 dp, the right one first, and it appears once", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4).toEqual(["0.7840", "0.7000", "0.3430", "0.9730"]);
    expect(at4.filter((s) => s === "0.7840")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.7840");
    expect(subject.check[4].answer).toBe(0);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 3, 1, 0]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("the compute distractors each name the slip they model, and the right option explains the sum", () => {
    const q = subject.check[4];
    const why = q.why.map((w) => fill(w, { ...values, input: compute.input }));
    expect(why[0]).toContain("0.4410");
    expect(why[0]).toContain("0.3430");
    expect(why[0]).toContain("0.7840");
    expect(why[1]).toContain("0.7000");
    expect(why[2]).toContain("0.3430");
    expect(why[3]).toContain("0.9730");
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.p\}\}/);
  });

  it("the theory has ten groups and the last one is Remember with five points, and only one Remember", () => {
    expect(subject.theory).toHaveLength(10);
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });

  it("the new theory item 'Why more votes help' carries its formula, symbols, In words and pitfall", () => {
    const item = subject.theory.find((t) => t.label === "Why more votes help");
    expect(item.formula).toBeTruthy();
    expect(item.inWords).toBeTruthy();
    expect(item.symbols.length).toBeGreaterThan(0);
    expect(item.pitfalls.length).toBeGreaterThan(0);
  });

  it("table shape: this subject owns no comparison table (6.1.2 owns it), so no theory item has a table field", () => {
    expect(subject.theory.every((t) => t.table === undefined)).toBe(true);
  });

  it("every formula has symbols; each symbol's TeX appears in its formula, and every formula has an In words line", () => {
    const formulas = subject.theory.filter((t) => t.formula);
    expect(formulas.map((t) => t.label)).toEqual(["Worked example", "Checks and self-consistency", "Why more votes help", "A price problem with a discount"]);
    for (const t of formulas) {
      expect(t.symbols?.length ?? 0, t.label).toBeGreaterThan(0);
      expect(t.inWords, t.label).toMatch(/\S/);
      for (const s of t.symbols) {
        expect(s.sym, t.label).toMatch(/^\$.+\$$/);
        expect(s.means, t.label).toMatch(/\S/);
        const tex = s.sym.slice(1, -1);
        expect(t.formula.includes(tex), `${t.label}: ${tex} is not in the formula`).toBe(true);
      }
    }
  });

  // The exponent 1 in (1-p) is structural; a typed value would be 2 to 9 or multi-digit.
  it("the formulas carry no typed values: the worked-example formula is symbolic u = b x s - f", () => {
    for (const t of subject.theory) if (t.formula) expect(t.formula, t.label).not.toMatch(/[2-9]|\d{2,}/);
    const worked = subject.theory.find((t) => t.label === "Worked example");
    expect(worked.formula).toBe(String.raw`u=b\times s-f`);
  });

  it("intuition text is at most 80 words excluding maths, and has no leftover braces once filled", () => {
    const filled = fill(subject.intuition.text, values);
    const words = filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length;
    expect(words).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
  });

  it("workItOut is a calc with five steps; seeIt has seven captions, each ending in a full stop", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(7);
    for (const st of subject.seeIt.steps) expect(fill(st.caption, values).endsWith("."), st.caption).toBe(true);
  });

  // CLAUDE.md: each See it caption is one sentence.
  it("each See it caption is one sentence", () => {
    for (const st of subject.seeIt.steps) {
      expect(fill(st.caption, values).split(/(?<=[.!?])\s+/), st.caption).toHaveLength(1);
    }
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(100);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      const out = fill(t.s, vals).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("no filled text prints a float with more than four decimals (no raw float noise)", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      expect(fill(t.s, vals), t.path).not.toMatch(/\d\.\d{5,}/);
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
    expect(maths).toBeGreaterThan(30);
  });

  it("no raw TeX leaks into visible prose, and no class-material or exam reference appears anywhere", () => {
    const body = JSON.stringify(subject);
    expect(body).not.toMatch(SLIDE_REF);
    expect(body).not.toMatch(EXAM_REF);
    // Maths segments are rendered by KaTeX, so only the prose outside $...$ must be free of TeX commands.
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const prose = t.s.replace(/\$[^$]*\$/g, " ");
      expect(prose, t.path).not.toMatch(/\\[A-Za-z]+|\$[\\_^]/);
      expect(t.s, t.path).not.toMatch(/\$\$/);
    }
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
  });
});

describe("exam shape", () => {
  // Old count 3 (6.1.3 in the research brief), the Important subject gets two new problems: 3 + 2 = 5.
  it("exam length is the old count of 3 plus 2 for an Important subject: five problems", () => {
    expect(subject.exam).toHaveLength(3 + 2);
  });

  it("each problem's part marks add to the problem marks", () => {
    for (const p of subject.exam) {
      expect(p.parts.reduce((n, x) => n + x.marks, 0), p.title).toBe(p.marks);
    }
    expect(subject.exam.map((p) => p.marks)).toEqual([10, 5, 5, 10, 10]);
  });

  it("every part answer starts '1 mark:', carries one '1 mark:' per mark, and fills with no leftover braces", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        expect(pt.answer, pt.ask).toMatch(/^1 mark:/);
        expect((pt.answer.match(/1 mark:/g) ?? []).length, pt.ask).toBe(pt.marks);
        const ans = fill(pt.answer, values);
        expect(ans).not.toMatch(/\{\{|\}\}|undefined|NaN/);
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      }
    }
  });

  it("no exam answer keeps a 'Marks:' tail", () => {
    for (const p of subject.exam) for (const pt of p.parts) expect(pt.answer).not.toMatch(/Marks:/);
  });

  it("the two new problems are the explain-and-compute lab problem (5 marks) and the essay (10 marks)", () => {
    expect(subject.exam[3].title).toBe("Chain-of-thought and a vote on new numbers");
    expect(subject.exam[4].title).toBe("Chain-of-thought, its limits and self-consistency");
    expect(subject.exam[4].parts.map((x) => x.marks)).toEqual([3, 3, 2, 2]);
  });

  it("the six checked parts carry the expected keys, in order", () => {
    const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt }))).filter((x) => x.pt.check);
    expect(checked.map((x) => x.at)).toEqual(["1.1", "2.0", "2.1", "3.0", "3.2", "3.3"]);
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(["labUsable", "tutorPay", "voteWinnerShare", "exLabAnswer", "exVoteWinnerShare", "exMajority"]);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each checked part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    const keys = subject.exam.flatMap((p) => p.parts).filter((pt) => pt.check).map((pt) => pt.check.expectedKey);
    for (const k of keys) {
      const want = flat(values[k]);
      expect(checkAnswer(want.join(", "), want).ok, k).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 1 : n));
      expect(checkAnswer(wrong.join(", "), want).ok, k).toBe(false);
    }
  });

  it("the usable-samples checker accepts 114 and rejects 126 (the total), and the tutor checker accepts 216 and rejects 270", () => {
    expect(checkAnswer("114", flat(values.labUsable)).ok).toBe(true);
    expect(checkAnswer("126", flat(values.labUsable)).ok).toBe(false);
    expect(checkAnswer("216", flat(values.tutorPay)).ok).toBe(true);
    expect(checkAnswer("270", flat(values.tutorPay)).ok).toBe(false);
  });

  it("the vote checker accepts '114, 0.6' and rejects '126, 0.6' (the wrong winner) and '114, 0.2' (a minor share)", () => {
    const want = flat(values.voteWinnerShare);
    expect(checkAnswer("114, 0.6", want).ok).toBe(true);
    expect(checkAnswer("114, 0.6", want).results.every((r) => r.ok)).toBe(true);
    expect(checkAnswer("126, 0.6", want).ok).toBe(false);
    expect(checkAnswer("114, 0.2", want).ok).toBe(false);
  });

  it("the extra lab checker accepts '120, 111' and rejects '111, 120' (order matters)", () => {
    expect(checkAnswer("120, 111", flat(values.exLabAnswer)).ok).toBe(true);
    expect(checkAnswer("111, 120", flat(values.exLabAnswer)).ok).toBe(false);
  });

  it("the extra vote checker accepts '111, 0.5714' and the majority checker accepts '0.896'", () => {
    expect(checkAnswer("111, 0.5714", flat(values.exVoteWinnerShare)).ok).toBe(true);
    expect(checkAnswer("0.896", flat(values.exMajority)).ok).toBe(true);
    expect(checkAnswer("0.8960", flat(values.exMajority)).ok).toBe(true);
    expect(checkAnswer("0.9421", flat(values.exMajority)).ok).toBe(false);
  });

  it("the checker names the number that is off without giving the expected one", () => {
    const r = checkAnswer("120, 110", flat(values.exLabAnswer));
    expect(r.ok).toBe(false);
    expect(r.results[1].ok).toBe(false);
    expect(r.results[0].ok).toBe(true);
  });
});

describe("trainer", () => {
  const { trainer } = subject;

  it("the trainer question is 10 marks and its parts add to 10", () => {
    expect(trainer.question).toMatch(/10 marks/);
    expect(trainer.parts.reduce((n, p) => n + p.marks, 0)).toBe(10);
    expect(trainer.parts.map((p) => p.marks)).toEqual([2, 3, 2, 3]);
  });

  it("every trainer part has an earn list whose '1 mark' count equals the part marks", () => {
    for (const p of trainer.parts) {
      expect(p.earn, p.name).toBeTruthy();
      expect((p.earn.match(/1 mark/g) ?? []).length, p.name).toBe(p.marks);
    }
  });

  it("no trainer answer or earn keeps a 'Marks:' tail", () => {
    for (const p of trainer.parts) {
      expect(p.answer ?? "", p.name).not.toMatch(/Marks:/);
      expect(p.earn ?? "", p.name).not.toMatch(/Marks:/);
    }
  });

  it("the trainer example is the lab prompt with its two steps and the final answer", () => {
    expect(fill(trainer.parts[1].answer, values)).toBe(
      "Prompt: A lab processes 18 samples per batch and runs 7 batches. 12 fail quality control. How many usable samples remain? Solve with brief calculation steps, then give the final number. Reasoning: 1) 18 × 7 = 126. 2) 126 − 12 = 114. Final answer: 114 samples.",
    );
  });
});

// R38: every typed number in theory, exam and trainer prose equals a bound value at the digits it prints,
// or is a labelled structural number (citation year, step or pass number, mark count, exam minutes, task spec).
const PROSE_ALL = texts(subject).filter((t) => t.key !== "formula" && t.key !== "tex" && t.path !== "s.id");
const cleaned = (s) =>
  s
    .replace(/\{\{[^}]*\}\}/g, " ")
    .replace(/\$[^$]*\$/g, " ")
    .replace(/\(\d+ numbers?\)/g, " ") // check labels: (2 numbers)
    .replace(/et al\.? \(?\d{4}\)?/g, " ") // citations: Wei et al. (2022), Kojima et al. 2022
    .replace(/\d+ marks?\b/g, " ") // mark counts: 10 marks, 1 mark
    .replace(/\d+ minutes/g, " ") // exam time in the trainer question
    .replace(/\b\d+(-| )bullets?\b/g, " ") // task spec: exactly 3 bullets
    .replace(/[Ss]tep \d/g, " ") // step numbers
    .replace(/Pass \d/g, " ") // pass numbers
    .replace(/Part \d/g, " ") // part numbers in a step ask
    .replace(/\b\d\)/g, " "); // enumerations 1) 2)
const PROSE = PROSE_ALL.map((t) => cleaned(t.s)).join("\n");

// Typed literal -> the bound values it may print (dp = digits after the point). An entry matches when one path prints it.
const LITERALS = [
  ["7", ["lab.batches"], 0],
  ["18", ["lab.perBatch", "tutor.hours"], 0],
  ["12", ["lab.failed"], 0],
  ["126", ["lab.total", "tallyAnswers.1"], 0],
  ["114", ["lab.usable", "vote.winner"], 0],
  ["112", ["tallyAnswers.2"], 0],
  ["3", ["vote.votes", "tutor.hoursPerWeek"], 0],
  ["5", ["n"], 0],
  ["60%", ["sharePct"], 0, "%"],
  ["0.60", ["vote.share"], 2],
  ["15", ["tutor.rate"], 0],
  ["6", ["tutor.weeks"], 0],
  ["20%", ["tutor.discountPct"], 0, "%"],
  ["0.20", ["tutor.discount"], 2],
  ["270", ["tutor.gross"], 0],
  ["54", ["tutor.saving"], 0],
  ["216", ["tutor.pay"], 0],
];
const asText = (v, dp) => Number(v).toFixed(dp);
const printsAs = ([lit, paths, dp, suffix = ""]) => paths.some((p) => `${asText(at(values, p), dp)}${suffix}` === lit);

describe("typed-literal guard (R38)", () => {
  it("every typed literal in theory, exam and trainer prose equals a bound value at its printed digits", () => {
    for (const row of LITERALS) expect(printsAs(row), `${row[0]} vs ${row[1].join(" / ")}`).toBe(true);
  });

  it("every number in the cleaned prose is a listed literal (no unknown or stale number)", () => {
    const found = [...PROSE.matchAll(/(?<![\w.])\d+(?:\.\d+)?%?/g)].map((m) => m[0]);
    const known = new Set(LITERALS.map((r) => r[0]));
    expect([...new Set(found)].filter((x) => !known.has(x)), "unknown literals").toEqual([]);
    for (const [lit] of LITERALS) expect(PROSE.includes(lit), `${lit} is listed but not in the prose`).toBe(true);
  });

  it("the new wording is present and the old 'Marks:' wording is gone from exam and trainer", () => {
    const exam = JSON.stringify(subject.exam);
    const trainer = JSON.stringify(subject.trainer);
    expect(exam).toContain("1 mark: step 1, total = 18 × 7 = 126.");
    expect(exam).toContain("1 mark: a clearly marked final answer: 114 samples.");
    expect(exam).not.toMatch(/Marks:/);
    expect(trainer).not.toMatch(/Marks:/);
  });

  it("the worked-example scaffold prints 18 × 7 = 126 and 126 − 12 = 114 exactly as the calculation shows them", () => {
    const scaffold = subject.theory[1].points[2];
    expect(scaffold).toContain("18 × 7 = 126");
    expect(scaffold).toContain("126 − 12 = 114");
  });

  it("the sampled chains are typed as 114, 114, 126, 114 and 112 in both the theory and the exam", () => {
    expect(subject.theory[6].points[2]).toContain("114, 114, 126, 114 and 112");
    expect(subject.exam[2].prompt).toContain("114, 114, 126, 114 and 112");
    expect(values.samples ?? subject.data.samples).toEqual([114, 114, 126, 114, 112]);
  });

  it("the typed 3/5 = 0.60 and 60% line in exam part 2.1 match the vote", () => {
    const a = subject.exam[2].parts[1].answer;
    expect(a).toContain("3/5 = 0.60, or 60%");
    expect(fmt(values.vote.share)).toBe("0.6000");
    expect(values.sharePct).toBe(60);
  });

  it("no formula field carries a typed value (R38 for LaTeX fields; the structural 1 in 1-p is allowed)", () => {
    for (const t of subject.theory) if (t.formula) expect(t.formula).not.toMatch(/[2-9]|\d{2,}/);
    expect(JSON.stringify(subject.intuition)).not.toMatch(/18\\times|126|114/);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u6-1-3.js");
    expect(body).not.toMatch(/units\/u6\/text/);
  });
});

// Mutants described, not run: each names the test that should catch it.
const MUTANTS = [
  { id: "M1", kill: ["majority of 5 at p = 0.6", "the compute alternative"], what: "majority need floor(n/2): a tie counts" },
  { id: "M2", kill: ["compute options: four finite numbers"], what: "compute option 0 becomes allRight 0.3430" },
  { id: "M3", kill: ["the tutor price", "the usable-samples checker"], what: "tutor discount read as 0.25" },
  { id: "M4", kill: ["every part answer starts"], what: "exam part 1.1 loses its '1 mark:' lead" },
  { id: "M5", kill: ["the theory has ten groups"], what: "Remember moved above 'Why more votes help'" },
  { id: "M6", kill: ["every formula has symbols"], what: "a symbol dropped from the majority formula" },
  { id: "M7", kill: ["every trainer part has an earn list"], what: "one trainer earn loses a '1 mark'" },
];
describe("mutation-kill guards", () => {
  it("seven mutants are listed, each with a named killing test", () => {
    expect(MUTANTS).toHaveLength(7);
    for (const m of MUTANTS) expect(m.kill.length, m.id).toBeGreaterThan(0);
  });
});
