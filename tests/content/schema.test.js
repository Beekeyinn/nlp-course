// Content schema: new fields on migrated subjects, plus legacy rules on every subject.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { MIGRATED_SUBJECTS } from "../../js/units/migrated.js";
import { ROOT } from "../lib/modules.js";
import { humanizeKey } from "../../js/shared/compute-labels.js";
import { texSymbols } from "./tex-symbols.js";
import { REQUIRE_QUESTION, validateCompute, validateLegacy, validateSubject } from "./validate.js";

const good = () => ({
  id: "t-1",
  intuition: { text: "Short words only.", figure: "A picture." },
  workItOut: {
    kind: "calc",
    question: "Compute the score and the weight for {{a}}. Give both to four decimals.",
    steps: [
      { label: "Score", calc: "q_1 k_1^T = {{s.0}} / \\sqrt{2}", why: "dot product" },
      { label: "Weight", calc: "e^{{{w}}} = 1 - z_{12}", why: "softmax" },
    ],
  },
  seeIt: { steps: [{ caption: "One." }, { caption: "Two." }] },
  check: Array.from({ length: 5 }, (_, n) => ({
    q: `q${n}`, options: ["a", "b", "c", "d"], answer: 0, why: ["a", "b", "c", "d"], ...(n === 0 ? { compute: true } : {}),
  })),
});

const bad = (name, mutate, expected) => test(`validateSubject rejects: ${name}`, () => {
  const s = good();
  mutate(s);
  const errs = validateSubject(s);
  assert.ok(errs.some((m) => expected.test(m)), `expected ${expected}, got ${JSON.stringify(errs)}`);
});

test("validateSubject accepts a good subject", () => assert.deepEqual(validateSubject(good()), []));

bad("check length", (s) => s.check.pop(), /exactly 5/);
bad("option count", (s) => s.check[1].options.pop(), /check 1 needs 4 options/);
bad("why count", (s) => s.check[2].why.push("e"), /check 2 needs 4 why/);
bad("blank option", (s) => { s.check[1].options[2] = "  "; }, /check 1 option 2 must be a non-empty string/);
bad("non-string option", (s) => { s.check[1].options[0] = 7; }, /check 1 option 0 must be a non-empty string/);
bad("blank why", (s) => { s.check[2].why[3] = ""; }, /check 2 why 3 must be a non-empty string/);
bad("zero compute", (s) => delete s.check[0].compute, /exactly 1 compute question \(got 0\)/);
bad("two compute", (s) => { s.check[1].compute = true; }, /exactly 1 compute question \(got 2\)/);
bad("intuition over 80 words", (s) => { s.intuition.text = Array(81).fill("w").join(" "); }, /81 words/);
bad("2-digit number in calc", (s) => { s.workItOut.steps[0].calc = "x = 12 + {{a}}"; }, /outside \{\{\}\}: 12/);
bad("decimal in calc", (s) => { s.workItOut.steps[0].calc = "x = 1.5"; }, /outside \{\{\}\}: 1\.5/);
bad("number in compute option", (s) => { s.check[0].options[2] = "about 12.5"; }, /check 0 compute option 2 has number\(s\) outside \{\{\}\}: 12\.5/);
bad("seeIt under 2 steps", (s) => { s.seeIt.steps.pop(); }, /seeIt needs at least 2/);
bad("workItOut under 2 steps", (s) => { s.workItOut.steps.pop(); }, /workItOut needs at least 2/);
bad("workItOut kind", (s) => { s.workItOut.kind = "magic"; }, /kind must be/);

// workItOut.question is required (REQUIRE_QUESTION). Step formula / inWords and ask stay optional.
// Theory with a symbol list: the definitions a step formula may use (D81).
const withSymbols = (s, ...syms) => { s.theory = [{ label: "L", points: ["ok"], formula: "x", inWords: "y", symbols: syms.map((sym) => ({ sym, means: "m" })) }]; };
test("validateSubject accepts a question and a step formula with inWords", () => {
  const s = good();
  withSymbols(s, "$z$", "$\\sqrt{d_{k}}$", "$a_{12}$");
  s.workItOut.question = "Compute {{a}} for $x_1$, given {{b}}. Give it to four decimals.";
  s.workItOut.steps[0].formula = "z = \\sqrt{d_k} + a_{12}";
  s.workItOut.steps[0].inWords = "root of the key size, plus a.";
  assert.deepEqual(validateSubject(s), []);
});
test("REQUIRE_QUESTION is on: a subject without a question is rejected", () => {
  assert.equal(REQUIRE_QUESTION, true);
  const s = good();
  delete s.workItOut.question;
  assert.ok(validateSubject(s).some((m) => /workItOut needs a question/.test(m)));
});
// Step formula symbols must be in a Theory symbol list of the same subject (D81).
const stepF = (s, f, ...syms) => { s.workItOut.steps[0].formula = f; s.workItOut.steps[0].inWords = "ok"; if (syms.length) withSymbols(s, ...syms); };
bad("formula symbol with no Theory list", (s) => stepF(s, "z=x"), /step 0 formula symbol "z" is not in a Theory symbol list/);
bad("formula symbol missing from the list", (s) => stepF(s, "z=x+y", "$z$", "$x$"), /formula symbol "y" is not in a Theory symbol list/);
bad("formula subscript not defined", (s) => stepF(s, "s_j", "$s_i$"), /formula symbol "s_j" is not/);
bad("formula index of a sum not defined", (s) => stepF(s, "\\sum_j a", "$a$"), /formula symbol "j" is not/);
for (const [name, f, ...syms] of [
  ["listed symbols", "z=x", "$z$", "$x$"],
  ["subscript braces and letters", "d_{k}+h_{t-1}", "$d_k$", "$h_t$"],
  ["bold, vec and colour macros", "\\mathbf{W}\\vec{x}\\q{q}", "$W$", "$x$", "$q$"],
  ["Greek names", "\\alpha+\\varepsilon", "$\\alpha$", "$\\epsilon$"],
  ["a pair in one entry", "q_i k_i", "$q_i, k_i$"],
  ["commands, operators, words and numbers", "\\frac{x}{\\sqrt{2}}\\mathrm{softmax}(x)^{\\top}\\cdot 3", "$x$"],
  ["symbols in an exponent or a sum limit", "\\sum_{i=1}^{n}e^{x}", "$i$", "$n$", "$e$", "$x$"],
]) {
  test(`validateSubject accepts step formula symbols: ${name}`, () => {
    const s = good();
    stepF(s, f, ...syms);
    assert.deepEqual(validateSubject(s), []);
  });
}
test("validateSubject collects symbols across every Theory item", () => {
  const s = good();
  s.theory = [
    { label: "A", points: ["ok"], formula: "x", inWords: "y", symbols: [{ sym: "$x$", means: "m" }] },
    { label: "B", points: ["ok"], formula: "x", inWords: "y", symbols: [{ sym: "$y$", means: "m" }] },
  ];
  stepF(s, "x+y");
  assert.deepEqual(validateSubject(s), []);
});
test("texSymbols reads letters, Greek, subscripts and accents; skips commands, words and numbers", () => {
  const keys = (t) => [...texSymbols(t)].sort();
  assert.deepEqual(keys("\\frac{a}{b}+12"), ["a", "b"]);
  assert.deepEqual(keys("d_k"), keys("d_{k}"));
  assert.deepEqual(keys("d_{\\mathrm{model}}"), ["d_model"]);
  assert.deepEqual(keys("\\delta_{ij}"), ["delta_ij"]);
  assert.deepEqual(keys("a_{12}"), ["a"]);
  assert.deepEqual(keys("\\mathbf{x}_i"), ["x_i"]);
  assert.deepEqual(keys("\\hat{y}"), ["hat:y"]);
  assert.deepEqual(keys("\\operatorname{Var}(x)"), ["x"]);
  assert.deepEqual(keys("e^{s_j/\\sqrt{d_k}}"), ["d_k", "e", "s_j"]);
  assert.deepEqual(keys("$q_i, k_i$ {{ph}}"), ["k_i", "q_i"]);
  assert.deepEqual(keys("\\sum_{i=1}^{d_k}"), ["d_k", "i"]);
});
bad("question empty", (s) => { s.workItOut.question = "  "; }, /question must be a non-empty string/);
bad("question not a string", (s) => { s.workItOut.question = 7; }, /question must be a non-empty string/);
bad("question over 70 words", (s) => { s.workItOut.question = Array(71).fill("w").join(" "); }, /question is 71 words/);
bad("2-digit number in question", (s) => { s.workItOut.question = "Compute with d = 12."; }, /question has number\(s\) outside \{\{\}\}: 12/);
bad("decimal in question", (s) => { s.workItOut.question = "Use 0.5 here."; }, /question has number\(s\) outside \{\{\}\}: 0\.5/);
test("validateSubject counts question words without inline maths and allows 70", () => {
  const s = good();
  s.workItOut.question = `${Array(70).fill("w").join(" ")} $a b c d$`;
  assert.deepEqual(validateSubject(s), []);
});
bad("formula with a number", (s) => { s.workItOut.steps[0].formula = "z = 12 x"; s.workItOut.steps[0].inWords = "ok"; }, /step 0 formula has number\(s\) outside \{\{\}\}: 12/);
bad("formula blank", (s) => { s.workItOut.steps[0].formula = " "; s.workItOut.steps[0].inWords = "ok"; }, /step 0 formula must be a non-empty string/);
bad("formula without inWords", (s) => { s.workItOut.steps[0].formula = "z = x"; }, /step 0 formula without inWords/);
bad("inWords without formula", (s) => { s.workItOut.steps[0].inWords = "ok"; }, /step 0 inWords without formula/);
bad("inWords over 25 words", (s) => { s.workItOut.steps[0].formula = "z"; s.workItOut.steps[0].inWords = Array(26).fill("w").join(" "); }, /step 0 inWords is 26 words/);
bad("inWords blank", (s) => { s.workItOut.steps[0].formula = "z"; s.workItOut.steps[0].inWords = ""; }, /step 0 inWords must be a non-empty string/);
// Optional step `ask` (several-part steps): non-empty, <= 25 words without inline maths, digit rule.
test("validateSubject accepts a step ask, and counts words without inline maths", () => {
  const s = good();
  s.workItOut.steps[0].ask = "Part one: find $x_1 + x_2 + x_3$ for {{a}}.";
  s.workItOut.steps[1].ask = `${Array(25).fill("w").join(" ")} $a b c d$`;
  assert.deepEqual(validateSubject(s), []);
});
bad("ask blank", (s) => { s.workItOut.steps[0].ask = "  "; }, /step 0 ask must be a non-empty string/);
bad("ask not a string", (s) => { s.workItOut.steps[1].ask = 7; }, /step 1 ask must be a non-empty string/);
bad("ask over 25 words", (s) => { s.workItOut.steps[0].ask = Array(26).fill("w").join(" "); }, /step 0 ask is 26 words \(max 25\)/);
bad("2-digit number in ask", (s) => { s.workItOut.steps[0].ask = "Find the sum of 12 terms."; }, /step 0 ask has number\(s\) outside \{\{\}\}: 12/);
bad("decimal in ask", (s) => { s.workItOut.steps[0].ask = "Use 0.5 here."; }, /step 0 ask has number\(s\) outside \{\{\}\}: 0\.5/);

test("validateSubject allows single digits and sub/superscripts in calc", () => {
  const s = good();
  s.workItOut.steps[0].calc = "1 - z_{10} + x^{23} + y_5 + \\sqrt{2}";
  assert.deepEqual(validateSubject(s), []);
});

// compute.labels: optional authored plain-words labels for the Check strip.
const compute = (labels) => ({ input: { whh: 0.5, blockedKey: 3 }, options: [1, 2, 3, 4], ...(labels === undefined ? {} : { labels }) });
test("validateCompute accepts a compute block with no labels, empty labels or valid labels", () => {
  assert.deepEqual(validateCompute(compute()), []);
  assert.deepEqual(validateCompute(compute({})), []);
  assert.deepEqual(validateCompute(compute({ whh: "recurrent weight" })), []);
  assert.deepEqual(validateCompute(compute({ whh: "recurrent weight", blockedKey: "blocked key" })), []);
});
for (const [name, labels, expected] of [
  ["labels as a string", "recurrent weight", /compute\.labels must be an object/],
  ["labels as an array", ["x"], /compute\.labels must be an object/],
  ["labels as null", null, /compute\.labels must be an object/],
  ["a key not in input", { nope: "x" }, /key "nope" is not in compute\.input/],
  ["an empty value", { whh: "" }, /"whh" must be a non-empty string/],
  ["a whitespace value", { whh: "   " }, /"whh" must be a non-empty string/],
  ["a non-string value", { whh: 2 }, /"whh" must be a non-empty string/],
  ["a dollar-maths value", { whh: "weight $w_{hh}$" }, /"whh" must be plain words/],
  ["a backslash value", { whh: "\\alpha weight" }, /"whh" must be plain words/],
  ["a brace value", { whh: "w{hh}" }, /"whh" must be plain words/],
]) {
  test(`validateCompute rejects: ${name}`, () => {
    const errs = validateCompute(compute(labels), "t-1");
    assert.ok(errs.length >= 1 && errs.every((m) => m.startsWith("t-1: ")), JSON.stringify(errs));
    assert.ok(errs.some((m) => expected.test(m)), `expected ${expected}, got ${JSON.stringify(errs)}`);
  });
}

test("humanizeKey splits camelCase and snake_case into lowercase words and keeps digits", () => {
  assert.equal(humanizeKey("blockedKey"), "blocked key");
  assert.equal(humanizeKey("nSrc"), "n src");
  assert.equal(humanizeKey("hPrev"), "h prev");
  assert.equal(humanizeKey("whh"), "whh");
  assert.equal(humanizeKey("top2"), "top2");
  assert.equal(humanizeKey("q_len"), "q len");
  assert.equal(humanizeKey("DFTerm"), "df term");
});

test("validateLegacy ignores inline maths in the word count", () => {
  const maths = Array(40).fill("$a b c d$").join(" ");
  assert.deepEqual(validateLegacy({ id: "a", theory: [{ label: "L", points: [maths] }] }), []);
});

test("validateLegacy flags long points and formula without inWords", () => {
  const long = Array(61).fill("w").join(" ");
  assert.equal(validateLegacy({ id: "a", theory: [{ label: "L", points: [long] }] }).length, 1);
  assert.equal(validateLegacy({ id: "a", theory: [{ label: "L", points: ["ok"], formula: "x" }] }).length, 1);
  assert.deepEqual(validateLegacy({ id: "a", theory: [{ label: "L", points: ["ok"], formula: "x", inWords: "y" }] }), []);
});

// Real migrated subjects; no cases while the list is empty.
for (const id of MIGRATED_SUBJECTS) {
  test(`migrated subject ${id}`, async () => {
    const unit = id.split("-")[0];
    const { subject } = await import(`../../js/units/${unit}/text/${id}.js`);
    assert.deepEqual(validateSubject(subject), []);
    assert.ok(existsSync(path.join(ROOT, "app/src/subjects", `${id}.js`)), `missing app/src/subjects/${id}.js`);
  });
}

test("validateLegacy checks optional symbols", () => {
  const item = (symbols) => ({ id: "a", theory: [{ label: "L", points: ["ok"], formula: "x", inWords: "y", symbols }] });
  assert.deepEqual(validateLegacy(item([{ sym: "$d_k$", means: "size of each key vector" }])), []);
  assert.equal(validateLegacy(item([])).length, 1);
  assert.equal(validateLegacy(item([{ sym: "", means: "m" }])).length, 1);
  assert.equal(validateLegacy(item([{ sym: "$x$", means: " " }])).length, 1);
  assert.equal(validateLegacy(item([{ sym: "$x$", means: Array(21).fill("w").join(" ") }])).length, 1);
  assert.equal(validateLegacy(item([{ sym: "$x$", means: "shown on the slide" }])).length, 1);
  assert.equal(validateLegacy({ id: "a", theory: [{ label: "L", points: ["ok"], symbols: [{ sym: "$x$", means: "m" }] }] }).length, 1);
});

test("validateLegacy checks an optional theory table", () => {
  const item = (table) => ({ id: "a", theory: [{ label: "L", points: ["ok"], table }] });
  const ok = { caption: "A and B compared", cols: ["Name", "Use"], rows: [["A", "x"], ["B", "y"]] };
  assert.deepEqual(validateLegacy(item(ok)), []);
  assert.equal(validateLegacy(item({ ...ok, caption: " " })).length, 1);
  assert.equal(validateLegacy(item({ ...ok, cols: ["Name"], rows: [["A"]] })).length, 1);
  assert.equal(validateLegacy(item({ ...ok, rows: [["A", "x"], ["B"]] })).length, 1);
  assert.equal(validateLegacy(item({ ...ok, rows: [["A", ""]] })).length, 1);
  assert.equal(validateLegacy(item({ ...ok, rows: [] })).length, 1);
  assert.equal(validateLegacy(item({ ...ok, rows: [["A", "as the slides say"]] })).length, 1);
  assert.equal(validateLegacy(item("nope")).length, 1);
});

// Every subject of every unit, via each unit's text barrel. No exemptions.
for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
  test(`legacy rules: u${n}`, async () => {
    const { subjects } = await import(`../../js/units/u${n}/text/index.js`);
    assert.ok(subjects.length > 0);
    assert.deepEqual(subjects.flatMap(validateLegacy), []);
  });
}
