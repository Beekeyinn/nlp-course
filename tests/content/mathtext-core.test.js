import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { splitMath, speakTex, unknownCommands, COLOUR_MACROS, splitTop, stackFormula } from "../../js/shared/mathtext-core.js";
import { MACROS } from "../../js/shared/katex-config.js";

test("imports without a DOM", () => {
  assert.equal(typeof document, "undefined");
  assert.equal(typeof window, "undefined");
});

test("splitMath splits plain and math pieces", () => {
  assert.deepEqual(splitMath("a $x^2$ b"), [{ math: false, text: "a " }, { math: true, text: "x^2" }, { math: false, text: " b" }]);
});

test("splitMath handles \\$ escape and unmatched $", () => {
  assert.deepEqual(splitMath("cost \\$5"), [{ math: false, text: "cost $5" }]);
  assert.deepEqual(splitMath("a $ b"), [{ math: false, text: "a $ b" }]);
  assert.deepEqual(splitMath(""), []);
});

test("speakTex reads powers aloud", () => {
  assert.ok(speakTex("3^{10}").includes("3 to the power 10"));
});

test("source has no ui/ or vendor imports", () => {
  const src = readFileSync(new URL("../../js/shared/mathtext-core.js", import.meta.url), "utf8");
  assert.ok(!/^\s*(import|export)\b[^\n]*from\s+["'][^"']*(\.\.\/ui\/|vendor)/m.test(src));
  assert.ok(!/\bimport\s*\(|\bimport\s+["']/.test(src));
  assert.ok(!/\.\.\/ui\/|vendor/.test(src));
});

test("colour macros are transparent for speech", () => {
  assert.equal(speakTex("\\q{Q}\\k{K}^T"), "Q K to the power T");
  assert.equal(speakTex("\\attn{\\alpha}"), "alpha");
  assert.equal(speakTex("\\q{x_{i}}"), "x sub i");
  assert.equal(speakTex("\\q{q}\\cdot\\k{k}"), "q times k");
  const out = speakTex("\\hid{h}_t = \\gatelo{f}_t \\attn{\\alpha} = \\mathrm{softmax}(\\q{Q}\\k{K}^T/\\sqrt{d_k})");
  assert.ok(!/attn|gatelo|\bhid\b|\bq Q\b|\\/.test(out), out);
});

test("hard-coded COLOUR_MACROS equals the colour macros in katex-config MACROS", () => {
  assert.deepEqual([...COLOUR_MACROS].sort(), Object.keys(MACROS).map((k) => k.slice(1)).sort());
});

test("every colour macro speaks just its argument", () => {
  for (const name of Object.keys(MACROS).map((k) => k.slice(1))) assert.equal(speakTex(`\\${name}{z}`), "z", name);
});

test("blackboard bold and operators", () => {
  assert.equal(speakTex("\\mathbb{R}^{n}"), "R to the power n");
  assert.equal(speakTex("\\mathbb{N}"), "N");
  assert.equal(speakTex("\\mathbb{Z}"), "Z");
  assert.equal(speakTex("a \\odot b"), "a element-wise times b");
  assert.equal(speakTex("a \\otimes b"), "a tensor product b");
  assert.equal(speakTex("a \\oplus b"), "a plus b");
  assert.equal(speakTex("a \\div b"), "a divided by b");
});

test("aligned environments speak rows without begin/end/&", () => {
  assert.equal(speakTex("\\begin{aligned} a &= 1 \\\\ b &= 2 \\end{aligned}"), "a = 1, b = 2");
  assert.equal(speakTex("\\begin{align*} x &= y \\\\ z &= w \\end{align*}"), "x = y, z = w");
  assert.equal(speakTex("a \\\\ b"), "a , b");
});

test("authored content speaks without backslashes, markers or macro names", async () => {
  const strings = [];
  const walk = (v, key) => {
    if (typeof v === "string") {
      if (key === "formula") strings.push(v);
      for (const p of splitMath(v)) if (p.math) strings.push(p.text);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  const root = new URL("../../js/units/", import.meta.url);
  for (const d of readdirSync(root)) {
    try { walk(await import(new URL(`${d}/text/index.js`, root).href)); } catch (e) { if (e.code !== "ERR_MODULE_NOT_FOUND") throw e; }
  }
  assert.ok(strings.length > 50, `only ${strings.length} strings`);
  const bad = [], leftovers = new Map();
  for (const src of new Set(strings)) {
    const out = speakTex(src);
    if (/\\|\b(begin|end) (aligned|align|gathered|split|cases|matrix)\b/.test(out)) bad.push({ src, out });
    for (const m of src.matchAll(/\\([A-Za-z]+)/g)) leftovers.set(m[1], (leftovers.get(m[1]) ?? 0) + 1);
  }
  console.log("TeX commands used in authored content:", Object.fromEntries([...leftovers].sort((a, b) => b[1] - a[1])));
  assert.deepEqual(bad, [], JSON.stringify(bad, null, 1));
});

test("spacing and size commands are silent", () => {
  assert.equal(speakTex("a\\quad b\\qquad c\\enspace d"), "a b c d");
  assert.equal(speakTex("a\\,b\\;c\\:d\\!e\\ f"), "a b c d e f");
  assert.equal(speakTex("a\\hspace{2em}b"), "a b");
  assert.equal(speakTex("\\bigl(x\\bigr)\\Bigl[y\\Bigr]"), "(x)[y]");
  assert.equal(speakTex("\\left(x\\right)\\big|y\\Big|"), "(x)|y|");
  assert.equal(speakTex("\\sum\\limits_i x"), "sum of sub i x");
  assert.equal(speakTex("\\displaystyle x\\textstyle y"), "x y");
});

test("mid, norms, absolute value, transpose", () => {
  assert.equal(speakTex("P(x \\mid y)"), "P(x given y)");
  assert.equal(speakTex("\\lVert x \\rVert"), "norm of x");
  assert.equal(speakTex("\\lvert x \\rvert"), "absolute value of x");
  assert.equal(speakTex("W^\\top"), "W transpose");
  assert.equal(speakTex("W^{\\top}"), "W transpose");
  assert.equal(speakTex("W^{\\intercal}"), "W transpose");
  assert.equal(speakTex("W^T"), "W to the power T");
  assert.equal(speakTex("3^{10}"), "3 to the power 10");
});

test("unbraced arguments", () => {
  assert.equal(speakTex(String.raw`\tfrac1d`), "1 over d");
  assert.equal(speakTex(String.raw`\dfrac1N`), "1 over N");
  assert.equal(speakTex(String.raw`\tfrac18`), "1 over 8");
  assert.equal(speakTex(String.raw`\frac12`), "1 over 2");
  assert.equal(speakTex(String.raw`\frac{a}2`), "a over 2");
  assert.equal(speakTex(String.raw`\mathbb R^{n}`), "R to the power n");
  assert.equal(speakTex(String.raw`\mathbf x`), "x");
  assert.equal(speakTex(String.raw`\boldsymbol\theta`), "theta");
  assert.equal(speakTex(String.raw`\frac{a}{b}`), "a over b");
});

test("authored content in all units never leaks command names", async () => {
  const strings = [];
  const walk = (v, key) => {
    if (typeof v === "string") {
      if (key === "formula") strings.push(v);
      for (const p of splitMath(v)) if (p.math) strings.push(p.text);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  const root = new URL("../../js/units/", import.meta.url);
  for (const d of readdirSync(root)) {
    try { walk(await import(new URL(`${d}/text/index.js`, root).href)); } catch (e) { if (e.code !== "ERR_MODULE_NOT_FOUND") throw e; }
  }
  const LEAK = ["mathbb", "mathcal", "mathbf", "mathrm", "mathit", "mathsf", "mathtt", "boldsymbol", "textbf", "textit", "text", "frac", "dfrac", "tfrac", "sqrt", "left", "right", "big", "Big", "bigl", "bigr", "Bigl", "Bigr", "quad", "qquad", "begin", "end", ...COLOUR_MACROS.filter((c) => c.length > 1)];
  const bad = [];
  for (const src of new Set(strings)) {
    const out = speakTex(src);
    // A leak word is only a leak if the author did not write it as plain text (\text{text}, attn. in code).
    const plain = new Set(src.replace(/\\[A-Za-z]+/g, " ").split(/[^A-Za-z]+/));
    if (/\\/.test(out) || out.split(/[^A-Za-z]+/).some((w) => LEAK.includes(w) && !plain.has(w))) bad.push(`${src}  ->  ${out}`);
  }
  assert.ok(strings.length > 200, `only ${strings.length}`);
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} leaking: \n${bad.slice(0, 20).join("\n")}`);
});

test("unwrapped text never fuses with a preceding command", () => {
  assert.equal(speakTex(String.raw`X\in\mathbb R^{n}`), "X in R to the power n");
  assert.equal(speakTex(String.raw`\mathbf e_i\cdot\mathbf e_j`), "e sub i times e sub j");
  assert.equal(speakTex(String.raw`\lVert\mathbf e_i\rVert`), "norm of e sub i");
  assert.equal(speakTex(String.raw`\in\mathbb R`), "in R");
  assert.equal(speakTex(String.raw`\cdot\mathbf e`), "times e");
  assert.equal(speakTex(String.raw`\in\text{set}`), "in set");
  assert.equal(speakTex(String.raw`\in\frac12`), "in 1 over 2");
  assert.equal(speakTex(String.raw`\in\#`), "in number of");
});

// Fall-through command names that read fine as plain words. Anything else (a fused "inR", "cdote") fails the guard.
const READABLE = new Set("Delta Rightarrow delta alpha arg bar beta cap cos cup dots e epsilon eta exp gamma hat in lambda langle lceil leftarrow ln log longrightarrow max min mu ne nabla omega partial phantom phi pi propto rangle rceil setminus sigma sin subseteq succ sum tanh theta tilde varepsilon varnothing psi".split(" "));

test("authored content has no fused or unknown command names", async () => {
  const strings = [];
  const walk = (v, key) => {
    if (typeof v === "string") {
      if (key === "formula") strings.push(v);
      for (const p of splitMath(v)) if (p.math) strings.push(p.text);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  const root = new URL("../../js/units/", import.meta.url);
  for (const d of readdirSync(root)) {
    try { walk(await import(new URL(`${d}/text/index.js`, root).href)); } catch (e) { if (e.code !== "ERR_MODULE_NOT_FOUND") throw e; }
  }
  const bad = [];
  for (const src of new Set(strings)) {
    const names = unknownCommands(src).filter((n) => !READABLE.has(n));
    if (names.length) bad.push(`${names.join(",")}  <-  ${src}`);
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} with unknown commands:\n${bad.slice(0, 20).join("\n")}`);
});

// stackFormula: long display formulas -> one aligned row per equation.
const STACKED_SAMPLES = [
  "a=1\\qquad b=2",
  "y=a+b\n=c+d\n=e",
  "f(x)=\\begin{cases}1&x>0\\\\0&\\text{else}\\end{cases}",
];

test("stackFormula: \\qquad separators become aligned rows", () => {
  assert.equal(stackFormula("a=1\\qquad b=2"), "\\begin{aligned}&a=1\\\\&b=2\\end{aligned}");
});

test("stackFormula: a real newline stacks the same as \\qquad", () => {
  assert.equal(stackFormula("a=1\nb=2"), "\\begin{aligned}&a=1\\\\&b=2\\end{aligned}");
});

test("stackFormula: a leading = continuation aligns on the first relation sign", () => {
  assert.equal(stackFormula("y=a+b\n=c+d\n=e"), "\\begin{aligned}y&=a+b\\\\{}&=c+d\\\\{}&=e\\end{aligned}");
});

test("stackFormula: an already-aligned string is unchanged", () => {
  const src = "\\begin{aligned}&a=1\\\\&b=2\\end{aligned}";
  assert.equal(stackFormula(src), src);
});

test("stackFormula: a cases environment is unchanged", () => {
  const src = "f(x)=\\begin{cases}1&x>0\\\\0&\\text{else}\\end{cases}";
  assert.equal(stackFormula(src), src);
});

test("stackFormula: \\qquad inside \\text is not a separator", () => {
  assert.equal(stackFormula("\\text{x\\qquad y}"), "\\text{x\\qquad y}");
});

test("stackFormula: a single equation is unchanged", () => {
  assert.equal(stackFormula("x=1"), "x=1");
});

test("stackFormula: empty string, null, undefined and numbers are returned as is", () => {
  for (const v of ["", null, undefined, 42]) assert.equal(stackFormula(v), v);
});

test("stackFormula: a trailing comma before \\qquad is dropped", () => {
  assert.equal(stackFormula("a=1,\\qquad b=2"), "\\begin{aligned}&a=1\\\\&b=2\\end{aligned}");
});

test("stackFormula: \\qquadx is not a separator", () => {
  assert.equal(stackFormula("\\qquadx"), "\\qquadx");
  assert.equal(stackFormula("a=1\\qquadx"), "a=1\\qquadx");
});

test("splitTop splits at a depth-0 separator and drops it", () => {
  assert.deepEqual(splitTop("a\\qquad b", ["\\qquad"]), ["a", " b"]);
});

test("speakTex of a stacked result speaks every row", () => {
  const one = speakTex(stackFormula("a=1\\qquad b=2"));
  assert.ok(one.includes("a=1") && one.includes("b=2"), one);
  const three = speakTex(stackFormula("y=a+b\n=c+d\n=e"));
  assert.ok(three.includes("a+b") && three.includes("c+d") && three.includes("e"), three);
  assert.ok(!/begin|end|aligned|\\\\/.test(three), three);
});

test("splitMath: null gives no segments; two math pieces keep their text", () => {
  assert.deepEqual(splitMath(null), []);
  assert.deepEqual(splitMath("a $x$ b $y$ c"), [
    { math: false, text: "a " },
    { math: true, text: "x" },
    { math: false, text: " b " },
    { math: true, text: "y" },
    { math: false, text: " c" },
  ]);
  assert.deepEqual(splitMath("\\$5 and $y$"), [{ math: false, text: "$5 and " }, { math: true, text: "y" }]);
});

test("speakTex: subscripts, text, dfrac, infinity power and matrix rows", () => {
  assert.ok(speakTex("x_i").includes("x sub i"));
  assert.equal(speakTex("d_{\\text{model}}"), "d sub model");
  assert.equal(speakTex("\\dfrac{a}{b}"), "a over b");
  assert.equal(speakTex("e^{-\\infty}"), "e to the power - infinity");
  assert.equal(speakTex("\\begin{bmatrix}1 & 2 \\\\ 3 & 4\\end{bmatrix}"), "matrix with rows 1, 2; 3, 4");
});
