// 1.3.3 parsing: binding values (hand-counted and re-derived from js/core/parsing.js), content rules, exam checks and the typed-literal guard.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { bracket, dependencyStats, derivation, leaves, parseBracketed } from "../../../js/core/parsing.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u1/text/u1-3-3.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u1-3-3.js";
import { texts, rawLeaves, strLeaves, symbolCount } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Hand-counted from the two worked sentences and the ambiguity sentence (not read back from bind).
const HAND = { words: 5, arcs: 4, rootPos: 3, phrases: 4, labels: 3, tags: 5, nodes: 9, phraseRules: 3, lexRules: 3, detArcs: 2, dogsWords: 4, dogsArcs: 3, dogsRoot: 2, altWords: 7, altArcs: 6 };

const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure is an author note; data is raw input for the figures.

const bound = bind(subject);
const { values, compute } = bound;
const CAT = subject.data.examples[0];
const DOGS = subject.data.examples[1];
const AMB = subject.data.ambiguity;
const CHECK_VALS = (q) => (q.compute ? { ...values, input: compute.input } : values);
const WORD_NUM = { 3: "Three", 4: "Four", 5: "Five" };
const NUM_WORD = { 3: "three", 4: "four", 5: "five" };

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves are not counted", () => {
    const leaf = rawLeaves(values);
    expect(leaf.length).toBeGreaterThan(20);
    for (const n of leaf) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.s).length).toBeGreaterThan(10);
  });

  it("the worked sentence: 5 words, 4 arcs, root at position 3, 4 phrase nodes, 3 labels, 5 tags, 9 nodes", () => {
    expect(values.words).toBe(HAND.words);
    expect(values.arcs).toBe(HAND.arcs);
    expect(values.rootPos).toBe(HAND.rootPos);
    expect(values.phrases).toBe(HAND.phrases);
    expect(values.labels).toBe(HAND.labels);
    expect(values.tags).toBe(HAND.tags);
    expect(values.nodes).toBe(HAND.nodes);
  });

  it("the worked sentence re-derived from js/core/parsing.js matches the bound counts", () => {
    const tree = parseBracketed(CAT.constituency);
    expect(leaves(tree)).toEqual(["The", "cat", "chased", "a", "mouse"]);
    const nodes = derivation(tree);
    const phrase = nodes.filter((d) => d.node.children !== undefined);
    expect(phrase.length).toBe(values.phrases);
    expect(new Set(phrase.map((d) => d.lhs)).size).toBe(values.labels);
    expect(nodes.length).toBe(values.nodes);
    expect(values.nodes).toBe(values.phrases + values.tags);
    const st = dependencyStats(CAT.dependency, values.words);
    expect(st).toMatchObject({ rootOk: true, headsOk: true, reachable: true });
    expect(st.arcs).toBe(values.arcs);
    expect(CAT.tokens[CAT.dependency.root - 1]).toBe("chased");
    expect(CAT.dependency.root).toBe(values.rootPos);
  });

  it("grammar counts: 3 phrase rules and 3 word rules, both re-derived from the CFG strings and the tree", () => {
    const lex = CAT.cfg.filter((r) => /->\s*[a-z]/.test(r));
    expect(lex).toHaveLength(values.lexRules);
    expect(CAT.cfg.length - lex.length).toBe(values.phraseRules);
    expect(values.phraseRules).toBe(3);
    expect(values.lexRules).toBe(3);
    // The phrase rules written in the CFG must be the ones the tree actually uses.
    const used = [...new Set(derivation(parseBracketed(CAT.constituency)).filter((d) => d.node.children !== undefined).map((d) => `${d.lhs} -> ${d.rhs.join(" ")}`))];
    expect(used).toEqual(CAT.cfg.slice(0, 3));
  });

  it("determiner arcs: 2 det arcs; leaving them out gives 2 (noDet); one arc per word plus root marker gives 6", () => {
    expect(values.detArcs).toBe(HAND.detArcs);
    expect(CAT.dependency.arcs.filter((a) => a.rel === "det")).toHaveLength(values.detArcs);
    expect(values.noDet).toBe(values.arcs - values.detArcs);
    expect(values.noDet).toBe(2);
    expect(values.plusRoot).toBe(values.words + 1);
    expect(values.plusRoot).toBe(6);
  });

  it("the second worked sentence (Dogs chase small cats): 4 words, 3 arcs, root at position 2, and its arcs check out", () => {
    expect(values.dogsWords).toBe(HAND.dogsWords);
    expect(values.dogsArcs).toBe(HAND.dogsArcs);
    expect(values.dogsRoot).toBe(HAND.dogsRoot);
    const st = dependencyStats(DOGS.dependency, DOGS.tokens.length);
    expect(st).toMatchObject({ rootOk: true, headsOk: true, reachable: true });
    expect(st.arcs).toBe(values.dogsArcs);
    expect(DOGS.tokens[DOGS.dependency.root - 1]).toBe("chase");
  });

  it("the exam checker key is [arcs, root position] for Dogs chase small cats: [3, 2]", () => {
    expect(values.dogsArcsRoot).toEqual([3, 2]);
    expect(values.dogsArcsRoot).toEqual([values.dogsArcs, values.dogsRoot]);
  });

  it("the compute example (7 words, verb-attached reading): 6 arcs, low 5, extra 8", () => {
    expect(values.alt.words).toBe(HAND.altWords);
    expect(values.alt.words).toBe(AMB.tokens.length);
    expect(values.alt.arcs).toBe(HAND.altArcs);
    expect(dependencyStats(AMB.readings[0].dependency, AMB.tokens.length).arcs).toBe(HAND.altArcs);
    expect(values.alt.low).toBe(5);
    expect(values.alt.extra).toBe(8);
  });

  it("the two readings differ only in the arc into telescope: saw (verb) against man (noun)", () => {
    const [verb, noun] = AMB.readings;
    const into7 = (r) => r.dependency.arcs.find((a) => a.dep === 7);
    expect(AMB.tokens[into7(verb).head - 1]).toBe("saw");
    expect(AMB.tokens[into7(noun).head - 1]).toBe("man");
    expect(verb.dependency.arcs.length).toBe(noun.dependency.arcs.length);
    expect(dependencyStats(noun.dependency, AMB.tokens.length)).toMatchObject({ rootOk: true, headsOk: true, reachable: true });
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.s arc lines name the head, the dependent and the relation, in the order the arrows run", () => {
    expect(values.s.arcs).toEqual(["chased to cat (nsubj)", "cat to The (det)", "chased to mouse (obj)", "mouse to a (det)"]);
    expect(values.s.dogsArcs).toEqual(["chase to Dogs (nsubj)", "chase to cats (obj)", "cats to small (amod)"]);
    expect(values.s.root).toBe("chased");
    expect(values.s.dogsRoot).toBe("chase");
    expect(values.s.dets).toBe("The and a");
    expect(values.s.phraseNodes).toBe("S, NP, VP, NP");
    expect(values.s.tags).toBe("DT, NN, VBD, DT, NN");
    expect(values.s.dogsBracket).toBe("(S (NP (NNS Dogs)) (VP (VBP chase) (NP (JJ small) (NNS cats))))");
  });

  it("the exam bracket round-trips through parseBracketed and bracket with single spaces", () => {
    expect(bracket(parseBracketed(values.s.dogsBracket))).toBe(values.s.dogsBracket);
    expect(bracket(parseBracketed(CAT.constituency))).toBe(CAT.constituency);
  });

  it("compute input is the 7-word ambiguity sentence, and the options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ sentence: "I saw the man with the telescope" });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value (6) and three named slips (5, 7, 8), sorted ascending", () => {
    const right = dependencyStats(AMB.readings[0].dependency, AMB.tokens.length).arcs;
    expect(compute.options).toEqual([5, 6, 7, 8]);
    expect(compute.options).toContain(right);
    expect(compute.options).toEqual([...compute.options].sort((a, b) => a - b));
  });

  it("compute options are distinct at 4 decimals, the correct value appears once, and its index equals check[4].answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    const right = dependencyStats(AMB.readings[0].dependency, AMB.tokens.length).arcs;
    expect(compute.options.filter((n) => n === right)).toHaveLength(1);
    expect(compute.options[subject.check[4].answer]).toBe(right);
    expect(subject.check[4].answer).toBe(1);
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
    expect(subject.check.map((q) => q.answer)).toEqual([2, 3, 0, 1, 1]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("every check question has four options and four whys", () => {
    for (const [i, q] of subject.check.entries()) {
      expect(q.options, `q${i}`).toHaveLength(4);
      expect(q.why, `q${i}`).toHaveLength(4);
    }
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = CHECK_VALS(q);
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.sentence\}\}/);
  });

  it("the correct option is never the strictly longest by more than 25 percent (filled strings)", () => {
    for (const [i, q] of subject.check.entries()) {
      const vals = CHECK_VALS(q);
      const lens = q.options.map((o) => fill(o, vals).length);
      const correct = lens[q.answer];
      const others = lens.filter((_, j) => j !== q.answer);
      if (correct > Math.max(...others)) expect(correct / Math.max(...others), `check ${i}`).toBeLessThanOrEqual(1.25);
    }
  });

  it("the compute question's explanations use the 7-word example numbers and its fixed input", () => {
    const vals = CHECK_VALS(subject.check[4]);
    expect(fill(subject.check[4].why[1], vals)).toContain("7 words");
    expect(fill(subject.check[4].why[1], vals)).toContain("7 − 1 = 6");
    expect(fill(subject.check[4].q, vals)).toContain("I saw the man with the telescope");
  });

  it("the compute question shows integer options as plain integers: 5, 6, 7, 8 (R60)", () => {
    expect(compute.options.every(Number.isInteger)).toBe(true);
    expect(compute.options.map(String)).toEqual(["5", "6", "7", "8"]);
  });

  it("workItOut has five calc steps and seeIt has six steps, each with a caption", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(5);
    expect(subject.seeIt.steps).toHaveLength(6);
    for (const st of subject.seeIt.steps) expect(typeof st.caption).toBe("string");
  });

  it("every string field fills against the bound values, with no leftover braces, NaN or undefined", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      const vals = t.path.startsWith("s.check.4.") ? CHECK_VALS(subject.check[4]) : values;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = t.path.startsWith("s.check.4.") ? CHECK_VALS(subject.check[4]) : values;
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
    expect(maths).toBe(8 + symbolCount(subject)); // 6 formula blocks (3 theory, 1 trainer, 2 in Work it out steps) and 2 inline $...$ in workItOut.
  });

  it("visible text carries no slide, lecture, class-material or sample-exam wording, and no raw TeX outside maths", () => {
    for (const t of texts(subject).filter((x) => x.key !== "formula" && x.key !== "tex")) {
      const vals = t.path.startsWith("s.check.4.") ? CHECK_VALS(subject.check[4]) : values;
      const filled = fill(t.s, vals);
      expect(filled, t.path).not.toMatch(SLIDE_REF);
      expect(filled, t.path).not.toMatch(EXAM_REF);
      const plain = splitMath(filled)
        .filter((p) => !p.math)
        .map((p) => p.text)
        .join("");
      expect(plain, t.path).not.toMatch(RAW_TEX);
      expect(plain, t.path).not.toMatch(/[\\^_]/);
    }
  });

  it("the exam part answers carry the bound words, arcs and root", () => {
    const part = subject.exam[0].parts[1];
    expect(fill(part.answer, values)).toBe(
      "Root: chase. Arcs: chase to Dogs (nsubj); chase to cats (obj); cats to small (amod). Four words give three arcs plus the root.",
    );
    expect(fill(subject.exam[0].parts[2].answer, values)).toBe(values.s.dogsBracket);
    expect(fill(subject.exam[0].parts[1].check.steps[0], values)).toBe("Count the words: 4. Every word except the root has one head, so n − 1 arcs.");
  });

  it("the trainer marks add up: parts 3 + 4 + 3 = 10, matching the prompt and trainer.marks", () => {
    const parts = subject.trainer.parts.map((p) => p.marks);
    expect(parts).toEqual([3, 4, 3]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(subject.trainer.marks);
    expect(subject.trainer.marks).toBe(10);
    expect(subject.exam[0].prompt).toContain("(10 marks)");
  });

  it("each trainer part's earn line awards exactly its marks (1 + 1 + 1 = 3; 1 + 3 = 4; 1 + 1 + 1 = 3)", () => {
    for (const part of subject.trainer.parts) {
      const awarded = [...part.earn.matchAll(/(\d+) marks?\b/g)].reduce((a, m) => a + Number(m[1]), 0);
      expect(awarded, part.name).toBe(part.marks);
    }
  });

  it("the trainer and mistake lines fill with the real numbers", () => {
    expect(fill(subject.trainer.parts[1].answer, values)).toContain("Arcs: chase to Dogs (nsubj)");
    expect(fill(subject.trainer.parts[1].earn, values)).toContain("3 marks for the 3 arcs");
    expect(fill(subject.trainer.mistakes[2], values)).toContain("5 words give 4 arcs");
    expect(fill(subject.trainer.question, values)).toContain("Dogs chase small cats");
  });
});

// Every digit the prose uses, with the bound value it must match. Only the listed sentences may carry a typed number.
describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).filter((t) => /^s\.(theory|exam|trainer)\b/.test(t.path));
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/\$[^$]*\$/g, " ");

  it("'Five words give four arcs' and 'Three phrase rules' match the bound counts as words", () => {
    const theory = texts(subject.theory).map((t) => t.s).join("\n");
    expect(theory).toContain(`${WORD_NUM[values.words]} words give ${NUM_WORD[values.arcs]} arcs`);
    expect(theory).toContain(`${NUM_WORD[values.phraseRules].replace(/^./, (c) => c.toUpperCase())} phrase rules`);
    expect(values.words).toBe(5);
    expect(values.arcs).toBe(4);
    expect(values.phraseRules).toBe(3);
  });

  it("the pitfall '5 words: 4 arcs' (digits) equals the bound words and arcs", () => {
    const pit = subject.theory[4].pitfalls[0].text;
    expect(pit).toContain(`${values.words} words: ${values.arcs} arcs`);
    expect(pit).toContain("5 words: 4 arcs");
  });

  it("the only digits in theory, exam and trainer prose are the listed typed literals (n − 1, the pitfall, marks, the prompt total, the checker label)", () => {
    const found = new Set();
    for (const t of prose) for (const m of bare(t.s).matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)) found.add(m[0]);
    // 10 = the exam prompt's mark total (trainer.marks); 2 = the number of values in the checker label.
    expect([...found].sort()).toEqual(["1", "10", "2", "3", "4", "5"]);
    expect(Number("10")).toBe(subject.trainer.marks);
    expect(values.dogsArcsRoot).toHaveLength(2);
  });

  it("the old 'So dependency is simpler' overstatement is gone; the reworded claim is present (writer change)", () => {
    const point = subject.theory[5].points[2];
    expect(point).toBe("Dependency is simpler, and it copes well with free word order.");
    const all = texts(subject.theory).map((t) => t.s).join("\n");
    expect(all).not.toContain("So dependency is simpler and copes well with free word order.");
    expect(all).toContain("Dependency is simpler, and it copes well with free word order.");
  });

  it("the typed claims in the phrase tree match the bound counts: 3 rules, 4 phrase nodes, 9 nodes in the trainer and check", () => {
    const check = subject.check.map((q) => [q.q, ...q.options, ...q.why].map((s) => fill(s, CHECK_VALS(q))).join("\n")).join("\n");
    expect(check).toContain(`${values.phrases}: the S, the VP and both NPs`);
    expect(check).toContain(`${values.nodes}: every node, phrases and tags together`);
    expect(check).toContain(`${values.tags}: one for each tag`);
  });

  it("the theory names chased as root, cat as nsubj and mouse as obj, matching the data", () => {
    const point = subject.theory[3].points[2];
    expect(point).toBe("Here chased is the root; cat is its subject (nsubj) and mouse its object (obj).");
    expect(CAT.tokens[CAT.dependency.root - 1]).toBe("chased");
    expect(CAT.dependency.arcs.find((a) => a.rel === "nsubj")).toEqual({ head: 3, dep: 2, rel: "nsubj" });
    expect(CAT.dependency.arcs.find((a) => a.rel === "obj")).toEqual({ head: 3, dep: 5, rel: "obj" });
  });

  it("the theory's four-arc list is the bound arc list", () => {
    const list = subject.theory[4].points[0];
    expect(list).toBe("Arcs run from head to dependent: chased to cat (nsubj), cat to The (det), chased to mouse (obj), mouse to a (det).");
    values.s.arcs.forEach((line) => expect(list).toContain(line));
  });

  it("no tolerance or rounding claim appears in the prose", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
    }
  });
});

describe("exam checks", () => {
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("the single numeric part carries the expected key dogsArcsRoot with the default tolerance", () => {
    expect(checked.map((x) => x.at)).toEqual(["0.1"]);
    expect(checked[0].pt.check.expectedKey).toBe("dogsArcsRoot");
    expect(checked[0].pt.check.tol).toBeUndefined();
    expect(values).toHaveProperty(checked[0].pt.check.expectedKey);
  });

  it("the expected key resolves to two finite numbers and passes checkAnswer with the true values", () => {
    const want = at(values, "dogsArcsRoot");
    expect(want).toHaveLength(2);
    want.forEach((n) => expect(Number.isFinite(n)).toBe(true));
    expect(checkAnswer("3, 2", want).ok).toBe(true);
    expect(checkAnswer("3, 2", want).results.map((r) => r.ok)).toEqual([true, true]);
  });

  it("a wrong arc count or a wrong root position is rejected, and the error names the bad entry", () => {
    const want = at(values, "dogsArcsRoot");
    expect(checkAnswer("4, 2", want).ok).toBe(false);
    expect(checkAnswer("3, 3", want).ok).toBe(false);
    expect(checkAnswer("2, 3", want).ok).toBe(false);
    expect(checkAnswer("3", want)).toMatchObject({ ok: false, error: "Expected 2 numbers, got 1." });
  });

  it("the root-marker trap: counting every word (4) as the arc count is rejected", () => {
    expect(checkAnswer("4, 2", at(values, "dogsArcsRoot")).results.map((r) => r.ok)).toEqual([false, true]);
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    expect(src("app/src/subjects/u1-3-3.js")).not.toMatch(/units\/u1\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u1/text/u1-3-3.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u1-3-3 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u1-3-3");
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
