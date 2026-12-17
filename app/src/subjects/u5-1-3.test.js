// 5.1.3 transfer learning: bind values re-derived from the architecture, content rules, compute question, typed-literal guard, rewording pins (R38, R40, Unit 5 extras).
import katex from "katex";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u5/text/u5-1-3.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { optionText } from "../sections/Check.jsx";
import { bind } from "./u5-1-3.js";
import { expectRegistryWired } from "../test/wiring.js";
import { rawLeaves, strLeaves, texts } from "../test/subjectContract.js";

const bound = bind(subject);
const { values, compute } = bound;
const CITE = values.facts.bertBasePublished.cite;

// Closed forms written out here, not read from js/core. BERT-base: 12 layers, width 768, FFN 3072, vocab 30522.
const L = 12;
const D = 768;
const FF = 3072;
const V = 30522;
const TOTAL = L * (4 * D * D + 2 * D * FF) + V * D; // attention and FFN per layer, plus the embedding table
const PCT = (n) => (100 * n) / TOTAL;
const HEAD = (width, classes) => width * classes + classes; // one weight per width and class, plus one bias per class
const LORA_PAIR = (r, width) => r * width + width * r; // A is r by width, B is width by r
const LORA_TOTAL = (r, targets) => L * targets * LORA_PAIR(r, D);

// Every string the app fills or renders. texts() skips the author-only figure note and the raw data block.
const visible = texts(subject);
const fillCtx = (path) => (/^s\.check\.2\./.test(path) ? { ...values, input: compute.input } : values);
const allFilled = () => visible.map((t) => ({ path: t.path, out: fill(t.s, fillCtx(t.path)) }));

// Sentence or line break, for the one-statement rules.
const sentences = (s) => s.split(/(?<=[.!?])\s+|\n/);

describe("bind(subject): counts re-derived from the architecture", () => {
  it("needs the loaded subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("counted BERT-base total is the closed form, 108,375,552", () => {
    expect(TOTAL).toBe(108375552);
    expect(values.total).toBe(TOTAL);
    expect(values.c.total).toBe("108,375,552");
    expect(values.layers).toBe(L);
    expect(values.dModel).toBe(D);
  });

  it("feature extraction head for 3 classes: 768 x 3 weights + 3 biases = 2307", () => {
    expect(values.classes).toBe(3);
    expect(values.head.weights).toBe(2304);
    expect(values.head.params).toBe(HEAD(D, 3));
    expect(values.head.params).toBe(2307);
    expect(values.head.pct).toBeCloseTo(PCT(2307), 9);
    expect(values.f.head.pct).toBe("0.0021");
    expect(values.c.head.params).toBe("2307");
  });

  it("LoRA on query and value, rank 8: one pair 12,288, 24,576 per layer, 294,912 total, 14,155,776 adapted", () => {
    expect(values.r).toBe(8);
    expect(values.targets).toBe(2);
    expect(values.lora.a).toBe(6144);
    expect(values.lora.b).toBe(6144);
    expect(values.lora.perMatrix).toBe(LORA_PAIR(8, D));
    expect(values.lora.perLayer).toBe(2 * LORA_PAIR(8, D));
    expect(values.lora.total).toBe(LORA_TOTAL(8, 2));
    expect(values.lora.total).toBe(294912);
    expect(values.lora.adapted).toBe(L * 2 * D * D);
    expect(values.lora.pct).toBeCloseTo(PCT(294912), 9);
    expect(values.f.lora.pct).toBe("0.2721");
    expect(values.c.lora).toMatchObject({ perMatrix: "12,288", total: "294,912", a: "6144", b: "6144" });
  });

  it("full fine-tuning trains every parameter: frozen 0, share 100", () => {
    expect(values.full).toMatchObject({ total: TOTAL, frozen: 0 });
    expect(values.f.full.pct).toBe("100");
    expect(values.c.full.frozen).toBe("0");
  });

  it("decision walk for the scenario (resources limited, memory tight, tasks many): Q1 no, Q2 yes, LoRA, 294,912", () => {
    const sc = subject.data.examples.scenario;
    const q1 = sc.resources === "plenty";
    const q2 = sc.memory === "tight" || sc.tasks === "many";
    expect(q1).toBe(false);
    expect(q2).toBe(true);
    expect(values.s).toMatchObject({ q1: "no", q2: "yes", pick: "LoRA", resources: "limited", memory: "tight", tasks: "many" });
    expect(values.pick.count).toBe(LORA_TOTAL(8, 2));
    expect(values.c.pick.count).toBe("294,912");
    expect(values.f.pick.pct).toBe("0.2721");
  });

  it("compute alternative (width 1024, classes 5): right 5125, no bias 5120, added 1029, one class fewer 4100", () => {
    expect(values.alt.right).toBe(HEAD(1024, 5));
    expect(values.alt.noBias).toBe(1024 * 5);
    expect(values.alt.added).toBe(1024 + 5);
    expect(values.alt.minusOne).toBe(HEAD(1024, 4));
    expect(compute.input).toEqual({ width: 1024, classes: 5 });
  });

  it("every raw leaf is finite before formatting", () => {
    const leaves = rawLeaves({ ...values, f: undefined });
    expect(leaves.length).toBeGreaterThan(20);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("values.f holds plain integers and 4-dp strings only, never 0.0000, NaN or undefined", () => {
    const strings = [];
    const walk = (v) => {
      if (typeof v === "string") strings.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(values.f);
    expect(strings.length).toBeGreaterThan(20);
    for (const s of strings) expect(s).toMatch(/^-?(\d+|\d+\.\d{4})$/);
    expect(JSON.stringify(values.f)).not.toMatch(/0\.0000|NaN|undefined|Infinity/);
  });

  it("display words: published size is 110 million; no scientific notation in any visible string", () => {
    expect(values.s.pubTotal).toBe("110 million");
    for (const { path, out } of allFilled()) expect(out, path).not.toMatch(/\d[eE][-+]?\d/);
  });

  it("facts keep the published size with a value, a unit and a non-empty cite", () => {
    expect(values.facts.bertBasePublished.value).toBe(110e6);
    expect(values.facts.bertBasePublished.unit).toBe("parameters");
    expect(CITE.trim().length).toBeGreaterThan(0);
  });

  it("the cite never appears in a visible string", () => {
    for (const { path, out } of allFilled()) expect(out, path).not.toMatch(/Devlin|arXiv|1810\.04805/);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("five check questions, four options and four why entries each, answers [2, 0, 3, 1, 2]", () => {
    expect(subject.check).toHaveLength(5);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
    }
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each why starts Correct for the keyed option and Not correct for the other three", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        const want = j === q.answer ? /^Correct:/ : /^Not correct:/;
        expect(fill(w, fillCtx(`s.check.${i}.`)), `check ${i} why ${j}`).toMatch(want);
      });
    });
  });

  it("the correct option is at most 1.25 times the mean of the other three, and at most 1.1 times the runner-up when longest (non-compute)", () => {
    subject.check.forEach((q, i) => {
      if (q.compute === true) return;
      const lens = q.options.map((o) => fill(o, values).length);
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(lens[q.answer] / mean, `check ${i} ratio`).toBeLessThanOrEqual(1.25);
      if (lens[q.answer] === Math.max(...lens)) expect(lens[q.answer] / Math.max(...others), `check ${i} lead`).toBeLessThanOrEqual(1.1);
    });
  });

  it("workItOut has eight steps and seeIt has nine captions, one per See-it box step", () => {
    expect(subject.workItOut.steps).toHaveLength(8);
    expect(subject.seeIt.steps).toHaveLength(9);
  });

  it("no exam, trainer or Practise tab on this subject (Unit 5 extra 6)", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
    expect(subject.practise).toBeUndefined();
  });

  it("theory has five items, each with points at most 60 words", () => {
    expect(subject.theory).toHaveLength(5);
    for (const t of subject.theory) for (const p of t.points) expect(p.split(/\s+/).length, p).toBeLessThanOrEqual(60);
  });
});

describe("compute question (Check Q3)", () => {
  const computeIdx = subject.check.map((q, i) => (q.compute === true ? i : -1)).filter((i) => i >= 0);

  it("exactly one compute question, at index 2", () => {
    expect(computeIdx).toEqual([2]);
  });

  it("four distinct options at 4 dp; the correct value, recomputed from the input, appears once and sits at check[2].answer", () => {
    const { width, classes } = compute.input;
    const right = width * classes + classes;
    expect(right).toBe(5125);
    expect(compute.options).toHaveLength(4);
    expect(new Set(compute.options.map((n) => fmt(n))).size).toBe(4);
    expect(compute.options.filter((n) => n === right)).toHaveLength(1);
    expect(subject.check[2].answer).toBe(compute.options.indexOf(right));
  });

  it("printed options are plain integers and stay distinct as printed", () => {
    const shown = compute.options.map(optionText);
    expect(shown).toEqual(["1029", "4100", "5120", "5125"]);
    expect(new Set(shown).size).toBe(4);
  });

  it("the three distractors are the named mistakes, each stated in its why", () => {
    const why = subject.check[2].why.map((w) => fill(w, fillCtx("s.check.2.")));
    expect(why[0]).toContain("1029 adds the width 1024 and the classes 5");
    expect(why[1]).toContain("4100 is 1024 × 4 + 4");
    expect(why[2]).toContain("5120 is 1024 × 5 and leaves out the bias");
    expect(why[3]).toContain("1024 × 5 + 5 = 5125");
  });

  it("the correct why prints 5125 as a whole token", () => {
    const why = fill(subject.check[2].why[3], fillCtx("s.check.2.why.3"));
    expect(why).toMatch(/\b5125\b/);
  });

  it("compute labels cover exactly the input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});

describe("worked numbers in Work it out and Intuition (filled text)", () => {
  const f = (s, path = "s.x") => fill(s, fillCtx(path));

  it("step 1 prints counted and published on separate lines (ruling 1)", () => {
    const lines = f(subject.workItOut.steps[0].calc).split("\n");
    expect(lines[1]).toBe("counted parameters = 108,375,552");
    expect(lines[2]).toBe("published, about 110 million");
  });

  it("step 1 why names every omission from the formula: biases, norm weights, position table, pooler (D2)", () => {
    const why = subject.workItOut.steps[0].why;
    expect(why).toContain("It leaves out the biases, the norm weights, the position table, the pooler and a few small layers.");
    expect(why).not.toContain("leaves out biases and norm weights, and the published");
  });

  it("step 2 (head) and step 4 (one LoRA pair) show the arithmetic with the printed counts", () => {
    const head = f(subject.workItOut.steps[1].calc);
    expect(head).toContain("weights = 768 · 3 = 2304");
    expect(head).toContain("head = 2304 + 3 = 2307");
    const pair = f(subject.workItOut.steps[3].calc);
    expect(pair).toContain("matrix A: 8 · 768 = 6144");
    expect(pair).toContain("matrix B: 768 · 8 = 6144");
    expect(pair).toContain("one pair = 6144 + 6144 = 12,288");
  });

  it("steps 5 and 6 show the adapted-matrix total and its share", () => {
    const all = f(subject.workItOut.steps[4].calc);
    expect(all).toContain("per layer: 2 · 12,288 = 24,576");
    expect(all).toContain("12 layers: 12 · 24,576 = 294,912");
    expect(f(subject.workItOut.steps[5].calc)).toBe("294,912 of 108,375,552 = 0.2721%");
  });

  it("step 3 and step 7 shares: 2307 is 0.0021%; full fine-tuning is 100% of itself", () => {
    expect(f(subject.workItOut.steps[2].calc)).toBe("$P$ = 108,375,552\n2307 of 108,375,552 = 0.0021%");
    expect(f(subject.workItOut.steps[6].calc)).toContain("108,375,552 of 108,375,552 = 100%");
  });

  it("step 8 compares the three routes; its why says the LoRA and full counts leave out the new head", () => {
    expect(f(subject.workItOut.steps[7].calc)).toBe(
      "feature extraction: 2307 (0.0021%)\nLoRA: 294,912 (0.2721%)\nfull fine-tuning: 108,375,552 (100%)",
    );
    expect(subject.workItOut.steps[7].why).toContain("The LoRA and full counts leave out the new head, which a real run also trains.");
  });

  it("intuition text prints the head, the adapters and the full count from bind", () => {
    const t = f(subject.intuition.text);
    expect(t).toContain("trains only a new head, 2307 parameters for 3 classes");
    expect(t).toContain("LoRA trains small adapters, 294,912 parameters");
    expect(t).toContain("Full fine-tuning trains every weight, 108,375,552 counted.");
  });

  it("the decision-walk captions print the scenario answers and the picked route's count", () => {
    const caps = subject.seeIt.steps.map((s) => f(s.caption));
    expect(caps[5]).toBe("The scenario has resources limited, memory tight and task variants many.");
    expect(caps[6]).toContain("the answer is no.");
    expect(caps[7]).toContain("the answer is yes.");
    expect(caps[8]).toBe("The walk ends at LoRA, which trains 294,912 parameters, 0.2721 percent of the 108,375,552 counted.");
  });
});

describe("keyed Check wording and why counts (pinned)", () => {
  it("Check Q2 keyed option is the exact reworded line", () => {
    expect(subject.check[1].options[subject.check[1].answer]).toBe("Transfer learning is the idea; fine-tuning and LoRA are methods.");
  });

  it("Check Q4 keyed option is the exact reworded line", () => {
    expect(subject.check[3].options[subject.check[3].answer]).toBe("Lower the learning rate, stop early, mix in general data.");
  });

  it("Check Q1 why prints the full count and the head count in its two distractor and keyed lines", () => {
    const why = subject.check[0].why.map((w) => fill(w, fillCtx("s.check.0.")));
    expect(why[0]).toBe(
      "Not correct: full fine-tuning updates every weight of BERT-base, 108,375,552 counted here, which needs far more memory and compute than a head and can overfit a small set.",
    );
    expect(why[2]).toBe("Correct: only the new head trains, 2307 parameters here, so one run is cheap and gives a baseline to beat.");
  });
});

describe("typed-literal guard (R38)", () => {
  // Typed digits outside {{placeholder}}. Writer report: none.
  const typed = (s) =>
    (s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ").match(/(?<![\w.])\d+(?:\.\d+)?/g) ?? []);

  it("no two-digit or decimal number is typed outside a placeholder in theory, intuition, work it out, see it or check", () => {
    const found = [];
    for (const { path, s } of visible) for (const n of typed(s)) if (n.length > 1) found.push(`${path}: ${n}`);
    expect(found).toEqual([]);
  });

  it("Task 6 rewording (theory 2, point 2): 'moved the whole pretrained network over, and in Transformers that includes the attention layers'", () => {
    const theory = strLeaves(subject.theory).join("\n");
    expect(theory).toContain("moved the whole pretrained network over, and in Transformers that includes the attention layers.");
    expect(theory).not.toContain("with its attention layers");
  });

  it("Task 6 rewording (theory 3, points 2 and 3): the route line is hedged and the small-data clause is gone", () => {
    const theory = strLeaves(subject.theory).join("\n");
    expect(theory).toContain("Memory tight or many task variants: LoRA is often chosen, with one small adapter per task.");
    expect(theory).not.toContain("very small data: LoRA");
    expect(theory).toContain("A fast baseline, or little labelled data: often freeze the backbone and train only a head.");
    expect(theory).not.toContain("Fast baseline on little data: freeze the backbone and train a head.");
  });

  it("Task 6 rewording (theory 5, point 3): LoRA 'often forgets less', never 'guards against it'", () => {
    const theory = strLeaves(subject.theory).join("\n");
    expect(theory).toContain("LoRA often forgets less, because the base weights stay frozen and only small adapters change.");
    expect(theory).not.toContain("LoRA also guards against it");
  });

  it("counted and published sit on separate lines of the checkpoint step, and no line joins them", () => {
    for (const { path, out } of allFilled()) {
      for (const line of out.split("\n")) {
        if (/\bcounted\b/i.test(line)) expect(line, path).not.toMatch(/published|million/i);
      }
    }
  });

  // Ruling 1: counted and published never share a sentence (step 1 why split, D1 fixed).
  it("counted and published never share one sentence", () => {
    for (const { path, out } of allFilled()) {
      for (const s of sentences(out)) {
        if (/\b(counted|count)\b/i.test(s)) expect(s, path).not.toMatch(/\bpublished\b|110 million/i);
      }
    }
  });
});

describe("forbidden wording", () => {
  it("SLIDE_REF finds nothing in the subject, the bound text or the visible strings", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(values.s)).not.toMatch(SLIDE_REF);
    for (const { path, out } of allFilled()) expect(out, path).not.toMatch(SLIDE_REF);
  });

  it("EXAM_REF and RAW_TEX find nothing in any visible string", () => {
    for (const { path, out } of allFilled()) {
      expect(out, path).not.toMatch(EXAM_REF);
      expect(out.replace(/\$[^$]*\$/g, ""), path).not.toMatch(RAW_TEX);
    }
  });

  it("no visible string says the hand-set toy 'understands' anything (toy honesty, not applicable: no toy here)", () => {
    for (const { path, out } of allFilled()) expect(out, path).not.toMatch(/\bunderstands?\b/i);
  });
});

describe("fill and KaTeX over every string field", () => {
  it("every string field fills against the bound values with no throw and no leftover braces, NaN or undefined", () => {
    expect(visible.length).toBeGreaterThan(60);
    for (const { path, out } of allFilled()) expect(out, path).not.toMatch(/\{\{|undefined|NaN|Infinity/);
  });

  it("no rendered text keeps a stray dollar sign outside $...$", () => {
    for (const { path, out } of allFilled()) expect(out.replace(/\$[^$]*\$/g, ""), path).not.toMatch(/\$/);
  });

  it("every $...$ segment renders through KaTeX with throwOnError and has a non-empty spoken form with no backslash", () => {
    let maths = 0;
    for (const { path, out } of allFilled()) {
      for (const p of splitMath(out)) {
        if (!p.math) continue;
        maths += 1;
        expect(() => katex.renderToString(p.text, katexOptions({ throwOnError: true, displayMode: false })), `${path}: ${p.text}`).not.toThrow();
        const spoken = speakTex(p.text);
        expect(spoken.length, `${path} spoken`).toBeGreaterThan(0);
        expect(spoken, `${path} spoken`).not.toMatch(/\\/);
      }
    }
    // Question, step formulas, asks and symbol lists carry inline maths.
    expect(maths).toBeGreaterThan(15);
  });
});

describe("wiring", () => {
  it("registry loads { subject, bind } for u5-1-3 and wires its lazy intuition and see figures", async () => {
    await expectRegistryWired("u5-1-3");
  });

  it("the bind module never imports the text module (text stays out of the entry chunk)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u5-1-3.js"), "utf8");
    expect(body).not.toMatch(/units\/u5\/text/);
  });
});
