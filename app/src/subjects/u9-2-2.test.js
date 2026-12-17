// 9.2.2 environmental impact: binding, content, exam checks, compute checks, typed-literal guard (R38), old-site additivity.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u9/text/u9-2-2.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { optionText } from "../sections/Check.jsx";
import { bind } from "./u9-2-2.js";

const bound = bind(subject);
const { values, compute } = bound;
const flat = (v) => [v].flat(Infinity);
const grouped = (x, d = 2) => Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

// Closed forms worked by hand from the data, never read back from core or bind.
const KWH = 64 * 0.4 * 168 * 1.2; // 5160.96
const CO2 = [(KWH * 30) / 1000, (KWH * 450) / 1000, (KWH * 800) / 1000]; // 154.8288, 2322.432, 4128.768
const FINE_KWH = 16 * 0.4 * 100 * 1.2; // 768
const FINE_CO2 = [(768 * 30) / 1000, (768 * 800) / 1000]; // 23.04, 614.4
const FLOPS = 6 * 7e9 * 1e12; // 4.2e22
const SPEED = 312e12 * 0.4; // 1.248e14
const SECONDS = FLOPS / SPEED;
const HOURS = SECONDS / 3600; // 93482.906
// Compute question: 3 GPUs, 300 W, 50 h, PUE 1.5, 455 g/kWh.
const ALT = { kwh: 3 * 0.3 * 50 * 1.5, co2: (3 * 0.3 * 50 * 1.5 * 455) / 1000, noPue: (3 * 0.3 * 50 * 455) / 1000, unconverted: (3 * 0.3 * 50 * 1.5 * 1000 * 455) / 1000 };

describe("bind(subject): worked numbers", () => {
  it("every raw leaf is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });

  it("the run: 64 GPUs x 0.4 kW = 25.6 kW, x 168 h = 4300.8 kWh, x PUE 1.2 = 5160.96 kWh", () => {
    expect(values.run.kwPerGpu).toBeCloseTo(0.4, 12);
    expect(values.run.clusterKw).toBeCloseTo(25.6, 12);
    expect(values.run.chipKwh).toBeCloseTo(4300.8, 9);
    expect(values.run.kwh).toBeCloseTo(KWH, 9);
    expect(values.n.run).toMatchObject({ kwPerGpu: "0.4", clusterKw: "25.6", chipKwh: "4300.8", kwh: "5160.96" });
  });

  it("three grids: 154.8288, 2322.432 and 4128.768 kg, in data order", () => {
    expect(values.grids.map((g) => g.name)).toEqual(["hydro-heavy", "world average", "coal-heavy"]);
    expect(values.grids.map((g) => g.g)).toEqual([30, 450, 800]);
    values.grids.forEach((g, i) => expect(g.co2, g.name).toBeCloseTo(CO2[i], 9));
    expect(values.n.grids.map((g) => g.co2)).toEqual(["154.8288", "2322.432", "4128.768"]);
  });

  it("coal over hydro is 800/30 = 26.6667, a factor of 27 to the nearest whole", () => {
    expect(values.ratio).toBeCloseTo(800 / 30, 9);
    expect(values.ratioWhole).toBe(27);
    expect(values.n.ratio).toBe("26.6667");
  });

  it("fine-tune run: 768 kWh, 23.04 and 614.4 kg, ratio 26.6667, more than 26 times", () => {
    expect(values.fine.kwh).toBeCloseTo(FINE_KWH, 9);
    values.fine.co2.forEach((x, i) => expect(x).toBeCloseTo(FINE_CO2[i], 9));
    expect(values.fine.g).toEqual([30, 800]);
    expect(values.fine.ratio).toBeCloseTo(614.4 / 23.04, 9);
    expect(values.fine.floorRatio).toBe(26);
    expect(values.n.fine.co2).toEqual(["23.04", "614.4"]);
  });

  it("scale: 6ND = 4.2e22, speed 1.248e14, seconds 3.3654e8, GPU-hours 93482.906 (about 93483), 142.8571 tokens per parameter", () => {
    expect(values.scale.flops).toBeCloseTo(FLOPS, -9);
    expect(values.scale.speed).toBeCloseTo(SPEED, -3);
    expect(values.scale.seconds).toBeCloseTo(SECONDS, 3);
    expect(values.scale.hours).toBeCloseTo(HOURS, 6);
    expect(values.scale.hoursWhole).toBe(93483);
    expect(values.scale.tokensPerParam).toBeCloseTo(1e12 / 7e9, 9);
    expect(values.n.scale.hours).toBe("93482.906");
  });

  it("scientific strings: 7 x 10^9, 10^12, 4.2 x 10^22, 3.12 x 10^14, 1.248 x 10^14, 3.3654 x 10^8", () => {
    expect(values.big).toEqual({ params: "7 × 10⁹", tokens: "10¹²", flops: "4.2 × 10²²", peak: "3.12 × 10¹⁴", speed: "1.248 × 10¹⁴", seconds: "3.3654 × 10⁸" });
  });

  it("the printed rounded values reproduce 93483: 3.3654e8 / 3600 rounds to it", () => {
    expect(Math.round(3.3654e8 / values.unit.hour)).toBe(values.scale.hoursWhole);
    expect(Math.round(4.2e22 / 1.248e14 / 3600)).toBe(93483);
  });

  it("unit constants: 1000 and 3600", () => {
    expect(values.unit).toEqual({ kilo: 1000, hour: 3600 });
  });

  it("exam keys: 768, [23.04, 614.4] and 93482.906", () => {
    expect(values.exEnergy).toBeCloseTo(FINE_KWH, 9);
    flat(values.exCo2).forEach((x, i) => expect(x).toBeCloseTo(FINE_CO2[i], 9));
    expect(values.exHours).toBeCloseTo(HOURS, 6);
  });

  it("slider ranges come from the data and hold the worked run", () => {
    const { gpus, watts, hours, pue } = values.ranges;
    expect(values.run.gpus).toBeGreaterThanOrEqual(gpus.min);
    expect(values.run.gpus).toBeLessThanOrEqual(gpus.max);
    expect((values.run.watts - watts.min) % watts.step).toBe(0);
    expect(values.run.hours).toBeLessThanOrEqual(hours.max);
    expect(Math.round((values.run.pue - pue.min) / pue.step) * pue.step + pue.min).toBeCloseTo(values.run.pue, 9);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, answer C (index 2)", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(2);
  });

  it("input is the alternative 3 GPUs, 300 W, 50 h, PUE 1.5, 455 g, not the worked run", () => {
    expect(compute.input).toEqual({ gpus: 3, watts: 300, hours: 50, pue: 1.5, gramsPerKwh: 455 });
    expect(compute.input.gpus).not.toBe(values.run.gpus);
  });

  it("options in key order: 67.5 kWh, 20.475 kg without PUE, 30.7125 kg, 30712.5 kg unconverted", () => {
    expect(compute.optionKeys).toEqual(["kwh", "noPue", "co2", "unconverted"]);
    expect(compute.options[0]).toBeCloseTo(ALT.kwh, 9);
    expect(compute.options[1]).toBeCloseTo(ALT.noPue, 9);
    expect(compute.options[2]).toBeCloseTo(ALT.co2, 9);
    expect(compute.options[3]).toBeCloseTo(ALT.unconverted, 6);
    expect(ALT.co2).toBeCloseTo(30.7125, 9);
  });

  it("all four options print in the same format (none a whole number), so the format gives nothing away", () => {
    for (const x of compute.options) expect(Number.isInteger(x), String(x)).toBe(false);
    expect(compute.options.map(optionText).every((t) => /^\d+\.\d{4}$/.test(t))).toBe(true);
  });

  it("prints four distinct values; the key's why prints it", () => {
    const shown = compute.options.map(optionText);
    expect(new Set(shown).size).toBe(4);
    expect(fill(cq.why[cq.answer], { ...values, input: compute.input })).toContain(values.f.alt.co2);
  });

  it("each wrong option's why prints its own value", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(cq.why[0], vals)).toContain(values.f.alt.kwh);
    expect(fill(cq.why[1], vals)).toContain(values.f.alt.noPue);
    expect(fill(cq.why[3], vals)).toContain(values.f.alt.unconverted);
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "u9-2-2")).toEqual([]);
  });

  it("the key differs from the worked run's carbon and from the fine-tune figures", () => {
    for (const x of compute.options) {
      for (const y of [...CO2, ...FINE_CO2]) expect(Math.abs(x - y)).toBeGreaterThan(1e-9);
    }
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, answers 1, 3, 2, 0, 1, four options and four why each", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 3, 2, 0, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("every string fills against the bound values (the compute question needs its input)", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula")) {
      const out = fill(t.s, valsForPath(t.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, t.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
    expect(() => fill(subject.check[2].q, values)).toThrow(/missing value/);
  });

  it("the Intuition text is at most 80 words and prints the worked numbers", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).toContain("64 GPUs at 400 W for 168 hours with PUE 1.2 use 5160.96 kWh");
    expect(filled).toContain("154.8288 kg of CO₂ on a hydro-heavy grid and 4128.768 kg on a coal-heavy grid, about 27 times");
  });

  it("workItOut is a calc of ten steps; seeIt has eight captions that match the eight stages", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(10);
    expect(subject.seeIt.steps).toHaveLength(8);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the Work it out lines hold the worked sums", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values));
    expect(calc[0]).toContain("400 / 1000 = 0.4 kW per GPU");
    expect(calc[1]).toContain("64 × 0.4 = 25.6 kW");
    expect(calc[2]).toContain("25.6 × 168 = 4300.8 kWh");
    expect(calc[3]).toContain("4300.8 × 1.2 = 5160.96 kWh");
    expect(calc[4]).toContain("coal-heavy, 800 g/kWh: 5160.96 × 800 / 1000 = 4128.768 kg");
    expect(calc[5]).toContain("4128.768 / 154.8288 = 26.6667");
    expect(calc[6]).toContain("6 × 7 × 10⁹ × 10¹² = 4.2 × 10²² FLOPs");
    expect(calc[9]).toBe("3.3654 × 10⁸ / 3600 ≈ 93483 GPU-hours");
    expect(calc[8]).toBe("4.2 × 10²² / (1.248 × 10¹⁴) = 3.3654 × 10⁸ seconds");
  });

  it("no correct option is guessable by length: at most 1.25 times the others' mean, at most 10 percent over the runner-up", () => {
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    subject.check.forEach((q, i) => {
      if (q.compute === true) return;
      const lens = q.options.map((o) => fill(o, values).length);
      const others = lens.filter((_, j) => j !== q.answer);
      expect(lens[q.answer] / mean(others), `check ${i}`).toBeLessThanOrEqual(1.25);
      expect(lens[q.answer] / Math.max(...others), `check ${i}`).toBeLessThanOrEqual(1.1);
    });
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = valsForPath(t.path, subject, bound);
      if (t.key === "formula") {
        expect(() => render(fill(t.s, vals), true), t.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (p.math) expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("both formulas speak without a backslash", () => {
    for (const t of subject.theory.filter((x) => x.formula !== undefined)) expect(speakTex(t.formula), t.label).not.toMatch(/\\/);
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });

  it("new strings carry no typed number of two digits or a decimal point (numbers come from bind)", () => {
    const PROSE = [
      subject.intuition.text,
      ...subject.workItOut.steps.flatMap((s) => [s.label, s.calc, s.why]),
      ...subject.seeIt.steps.map((s) => s.caption),
      ...subject.check.flatMap((q) => [q.q, ...q.options, ...q.why]),
    ]
      .join("\n")
      .replace(/\{\{[^}]*\}\}/g, "#")
      .replace(/\$[^$]*\$/g, " ");
    expect(PROSE.match(/\d{2,}|\d\.\d/g) ?? []).toEqual([]);
  });
});

describe("theory: formulas, symbols, Remember", () => {
  const formulas = () => subject.theory.filter((t) => t.formula !== undefined);

  it("five items: the old four untouched in count, then Remember, reactOnly; no table on this subject", () => {
    expect(subject.theory).toHaveLength(5);
    subject.theory.slice(0, 4).forEach((t) => expect(t.reactOnly, t.label).toBeUndefined());
    expect(subject.theory[4].reactOnly).toBe(true);
    expect(subject.theory.filter((t) => t.table !== undefined)).toEqual([]);
  });

  it("two formulas, each with inWords and symbols; every symbol's TeX sits in its formula; meanings are at most 20 words", () => {
    expect(formulas()).toHaveLength(2);
    for (const t of formulas()) {
      expect(t.inWords, t.label).toMatch(/\S/);
      expect(t.symbols.length, t.label).toBeGreaterThan(0);
      for (const s of t.symbols) {
        expect(s.sym, t.label).toMatch(/^\$.+\$$/);
        expect(t.formula.includes(s.sym.slice(1, -1)), `${t.label}: ${s.sym}`).toBe(true);
        expect(s.means.trim().split(/\s+/).length, s.means).toBeLessThanOrEqual(20);
      }
    }
  });

  it("every formula line but the last ends in \\qquad, so the old site keeps the lines apart", () => {
    for (const t of formulas()) {
      const lines = t.formula.split("\n");
      expect(lines.length, t.label).toBeGreaterThan(1);
      lines.slice(0, -1).forEach((l) => expect(l.trim().endsWith("\\qquad"), `${t.label}: ${l}`).toBe(true));
    }
  });

  it("symbols keep one meaning across Unit 9: no bare P or g in the formulas", () => {
    for (const t of formulas()) for (const s of t.symbols) expect(["$P$", "$g$"], s.sym).not.toContain(s.sym);
  });

  it("no formula source line is over 60 characters", () => {
    for (const t of formulas()) {
      const lines = t.formula.split(/\n|\\qquad|\\quad/).map((l) => l.trim());
      for (const l of lines) expect(l.length, `${t.label}: ${l}`).toBeLessThanOrEqual(60);
    }
  });

  it("Remember is last, five placeholder-free points of at most 60 words, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(5);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(last.points.join(" ").split(/\s+/).length).toBeLessThanOrEqual(60);
    expect(last.formula).toBeUndefined();
    expect(subject.theory.filter((t) => t.label === "Remember")).toHaveLength(1);
  });
});

describe("exam: marks, mark-by-mark answers and checks", () => {
  it("two problems with the old marks 8 and 6", () => {
    expect(subject.exam).toHaveLength(2);
    expect(subject.exam.map((p) => p.parts.reduce((s, x) => s + x.marks, 0))).toEqual([8, 6]);
    expect(subject.exam.map((p) => p.parts.map((x) => x.marks))).toEqual([[3, 3, 2], [2, 2, 2]]);
  });

  it("each answer starts '1 mark:' and holds one '1 mark:' clause per mark", () => {
    for (const p of subject.exam) {
      for (const pt of p.parts) {
        const ans = fill(pt.answer, values);
        expect(ans, pt.ask).toMatch(/^1 mark:/);
        const clauses = ans.match(/\b\d+ marks?:/g) ?? [];
        expect(clauses.length, pt.ask).toBe(pt.marks);
        expect(clauses.every((c) => c === "1 mark:"), pt.ask).toBe(true);
      }
    }
  });

  it("every exam string fills with no leftover braces", () => {
    for (const p of subject.exam) {
      expect(() => fill(p.prompt, values)).not.toThrow();
      for (const pt of p.parts) {
        expect(fill(pt.ask, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
        expect(fill(pt.answer, values), pt.ask).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  it("the filled answers carry the worked numbers", () => {
    const a = (i, j) => fill(subject.exam[i].parts[j].answer, values);
    expect(a(0, 0)).toContain("16 × 0.4 × 100 × 1.2");
    expect(a(0, 0)).toContain("= 768 kWh");
    expect(a(0, 1)).toContain("768 × 30 / 1000 = 23.04 kg");
    expect(a(0, 1)).toContain("768 × 800 / 1000 = 614.4 kg");
    expect(a(0, 2)).toContain("more than 26 times larger");
    expect(a(0, 2)).toContain("614.4 / 23.04 = 26.6667");
    expect(a(1, 0)).toContain("C = 6 × 7 × 10⁹ × 10¹² = 4.2 × 10²² FLOPs");
    expect(a(1, 1)).toContain("3.12 × 10¹⁴ × 0.4 = 1.248 × 10¹⁴ FLOPs per second");
    expect(a(1, 1)).toContain("312 TFLOPS is 3.12 × 10¹⁴ FLOPs per second");
    expect(a(1, 1)).toContain("4.2 × 10²² / (1.248 × 10¹⁴) = 3.3654 × 10⁸ seconds");
    expect(a(1, 1)).toContain("about 93483 GPU-hours");
  });

  const CHECKS = [
    { at: [0, 0], key: "exEnergy", typed: "768" },
    { at: [0, 1], key: "exCo2", typed: "23.04, 614.4", tol: 0.01 },
    { at: [1, 1], key: "exHours", typed: "93483", tol: 1 },
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: [i, j], pt })).filter((x) => x.pt.check));

  it("three checked parts sit at [0][0], [0][1] and [1][1] with the expected keys", () => {
    expect(checked.map((x) => x.at)).toEqual(CHECKS.map((c) => c.at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(CHECKS.map((c) => c.key));
    for (const c of CHECKS) expect(values).toHaveProperty(c.key);
  });

  it("the typed answer passes at the part's tolerance, and a number moved by 5 fails", () => {
    for (const c of CHECKS) {
      const want = flat(values[c.key]);
      const tol = c.tol ?? 1e-3;
      expect(checkAnswer(c.typed, want, tol).ok, c.key).toBe(true);
      const wrong = want.map((x, i) => (i === 0 ? x + 5 : x));
      expect(checkAnswer(wrong, want, tol).ok, c.key).toBe(false);
    }
  });

  it("the CO2 check is order sensitive: 614.4, 23.04 fails", () => {
    expect(checkAnswer("614.4, 23.04", flat(values.exCo2), 0.01).ok).toBe(false);
  });

  it("check labels are plain words and carry no placeholder", () => {
    for (const x of checked) expect(x.pt.check.label).not.toMatch(/\{\{|\$/);
  });
});

describe("old site stays whole (additive text)", () => {
  // Strings the old page renders verbatim hold no placeholder; the old page overrides these exam answers, so they may.
  const OVERRIDDEN = new Set(["0.0", "0.1", "0.2", "1.0", "1.1"]);

  it("theory (old items), exam prompts, exam asks and the last exam answer hold no placeholder", () => {
    expect(JSON.stringify(subject.theory)).not.toMatch(/\{\{/);
    for (const p of subject.exam) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const pt of p.parts) expect(pt.ask).not.toMatch(/\{\{/);
    }
    expect(subject.exam[1].parts[2].answer).not.toMatch(/\{\{/);
  });

  it("only the five parts the old page overrides carry a placeholder in their answer", () => {
    const found = [];
    subject.exam.forEach((p, i) => p.parts.forEach((pt, j) => /\{\{/.test(pt.answer) && found.push(`${i}.${j}`)));
    expect(found.every((k) => OVERRIDDEN.has(k)), found.join(", ")).toBe(true);
    expect(found).toEqual(["0.0", "0.1", "0.2", "1.0", "1.1"]);
  });

  it("the old data fields keep their values for the old figures", () => {
    expect(subject.data.run).toEqual({ gpus: 64, watts: 400, hours: 168, pue: 1.2 });
    expect(subject.data.grids).toEqual([
      { name: "hydro-heavy", gramsPerKwh: 30 },
      { name: "world average", gramsPerKwh: 450 },
      { name: "coal-heavy", gramsPerKwh: 800 },
    ]);
    expect(subject.data.fineTune).toEqual({ gpus: 16, watts: 400, hours: 100, pue: 1.2 });
    expect(subject.data.scale).toEqual({ params: 7e9, tokens: 1e12, peakTflops: 312, mfu: 0.4 });
  });

  it("no trainer on this subject", () => {
    expect(subject.trainer).toBeUndefined();
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const pts = (label) => subject.theory.find((t) => t.label === label).points.join(" ");
  const pit = (label) => subject.theory.find((t) => t.label === label).pitfalls.map((p) => p.text).join(" ");
  const { run, grids, scale } = values;

  it("energy item: PUE 1.2 and the 20 percent of its pitfall", () => {
    expect(pts("Energy first, carbon second")).toContain("GPUs × watts per GPU / 1000 × hours × PUE");
    expect(pit("Energy first, carbon second")).toContain(`With PUE ${run.pue} the figure is ${Math.round((run.pue - 1) * 100)} percent higher.`);
  });

  it("worked run: every printed number is the maths", () => {
    const text = pts("A worked run");
    expect(text).toContain(`${run.gpus} GPUs at ${run.watts} W for ${run.hours} hours with PUE ${run.pue}: ${run.gpus} × ${run.kwPerGpu} × ${run.hours} × ${run.pue} = ${grouped(run.kwh)} kWh.`);
    expect(text).toContain(`Hydro-heavy grid (${grids[0].g} g/kWh): ${grouped(grids[0].co2)} kg of CO₂.`);
    expect(text).toContain(`World average (${grids[1].g}): ${grouped(grids[1].co2)} kg.`);
    expect(text).toContain(`Coal-heavy grid (${grids[2].g}): ${grouped(grids[2].co2)} kg, a factor of ${values.ratioWhole} above the hydro-heavy grid.`);
  });

  it("compute item: 7-billion, 1 trillion, 4.2e22, 312 TFLOPS, 40 percent, 93,483 GPU-hours", () => {
    const text = pts("How much compute");
    expect(text).toContain(`A ${scale.params / 1e9}-billion-parameter model on ${scale.tokens / 1e12} trillion tokens`);
    expect(text).toContain("$6 \\times 7 \\times 10^{9} \\times 10^{12} = 4.2 \\times 10^{22}$ FLOPs");
    expect(text).toContain(`At ${scale.peakTflops} TFLOPS peak and ${scale.mfu * 100} percent utilisation, that is about ${grouped(scale.hours, 0)} GPU-hours.`);
  });

  it("exam prompts: 16 GPUs at 400 W for 100 hours with PUE 1.2; 7-billion on 1 trillion", () => {
    const f = values.fine;
    expect(subject.exam[0].prompt).toBe(`A fine-tuning job uses ${f.gpus} GPUs at ${f.watts} W for ${f.hours} hours with PUE ${f.pue}. (8 marks)`);
    expect(subject.exam[1].prompt).toBe(`A ${scale.params / 1e9}-billion-parameter model is trained on ${scale.tokens / 1e12} trillion tokens. (6 marks)`);
    expect(subject.exam[0].parts[1].ask).toContain(`${grids[0].g} g/kWh grid and on an ${grids[2].g} g/kWh grid`);
    expect(subject.exam[1].parts[1].ask).toBe(`Convert it into GPU-hours at ${scale.peakTflops} TFLOPS and ${scale.mfu * 100} percent utilisation.`);
  });

  it("the step formulas take 1000 and 3600 from the bound unit constants; Theory defines no kilo or hour symbol", () => {
    const f = (k) => fill(subject.workItOut.steps[k].formula, values);
    expect(f(0)).toContain(`/\\,${values.unit.kilo}`);
    expect(f(4)).toContain(`/\\,${values.unit.kilo}`);
    expect(f(9)).toContain(`/\\,${values.unit.hour}`);
    expect(JSON.stringify(subject.theory)).not.toMatch(/\\text\{(kilo|hour)\}/);
  });

  it("step 6 names the grids on its own line, then the ratio; the part 2 ask rounds to whole GPU-hours", () => {
    expect(fill(subject.workItOut.steps[5].calc, values).split("\n")[0]).toBe("coal-heavy over hydro-heavy:");
    expect(fill(subject.workItOut.steps[6].ask, values)).toContain("to the nearest whole GPU-hour");
  });

  it("the formula's 1000 and 3600 are the unit constants", () => {
    expect(subject.theory[0].formula).toContain(String(values.unit.kilo));
    expect(subject.theory[2].formula).toContain(String(values.unit.hour));
  });
});

describe("registry wiring", () => {
  it("u9-2-2 loads, binds and has lazy Intuition and See figures", async () => {
    await expectRegistryWired("u9-2-2");
  });
});
