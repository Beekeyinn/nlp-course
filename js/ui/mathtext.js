// Inline maths for plain strings: $...$ -> KaTeX, \$ -> literal dollar. Output is text nodes + KaTeX spans; strings never reach innerHTML.
// Text without "$" comes back as one text node, so old plain strings render identically.
import { h } from "./dom.js";
import { tex } from "./katex.js";

// Source only; every use builds its own RegExp so no lastIndex state leaks between calls.
const MATH_SRC = String.raw`\\\$|\$((?:[^$\\]|\\.)+)\$`;

// Text nodes this module wrote. mathify skips them, so a literal "$" it produced is never re-read as the start of a new $...$.
const DONE = new WeakSet();

/**
 * splitMath(str) -> [{ math: boolean, text }]. math:true: text is the TeX between the dollars. math:false: plain text, "\$" already turned into "$".
 * Pure (no DOM), so Node tests can call it. A string with no "$...$" pair gives math:false pieces only; "" gives [].
 */
export function splitMath(str) {
  const s = String(str ?? "");
  const out = [];
  const plain = (t) => {
    if (!t) return;
    const last = out[out.length - 1];
    if (last && !last.math) last.text += t;
    else out.push({ math: false, text: t });
  };
  let at = 0;
  for (const m of s.matchAll(new RegExp(MATH_SRC, "g"))) {
    plain(s.slice(at, m.index));
    if (m[1] === undefined) plain("$");
    else out.push({ math: true, text: m[1] });
    at = m.index + m[0].length;
  }
  plain(s.slice(at));
  return out;
}

const hasMath = (s) => splitMath(s).some((p) => p.math);

// pieces -> fragment; plain pieces are registered in DONE.
function render(pieces) {
  const frag = document.createDocumentFragment();
  for (const p of pieces) {
    if (p.math) frag.append(tex(h("span", { class: "chk-math" }), p.text));
    else {
      const t = document.createTextNode(p.text);
      DONE.add(t);
      frag.append(t);
    }
  }
  return frag;
}

/** mathText(str) -> DocumentFragment: plain text with each $tex$ segment rendered by KaTeX (class chk-math, inline). */
export const mathText = (str) => render(splitMath(str));

/**
 * mathify(el): convert text nodes that hold a real $tex$ pair (html/textContent output of other builders). Skips KaTeX output, inputs, scripts.
 * A bare "$", a lone "\$" or text it already wrote is left alone, so a MutationObserver calling this cannot loop on its own output.
 */
export function mathify(el) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (!DONE.has(n) && n.nodeValue.includes("$") && hasMath(n.nodeValue) && !n.parentElement?.closest(".katex, .chk-math, input, textarea, script, style") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) n.replaceWith(mathText(n.nodeValue));
}

// TeX -> words for a screen reader. MathML flattening reads 3^{10} as "310"; this says "3 to the power 10".
const SPEAK = [
  [/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, " $1 over $2 "],
  [/\\sqrt\s*\{([^{}]*)\}/g, " square root of $1 "],
  [/\^\s*\{([^{}]*)\}/g, " to the power $1 "],
  [/\^\s*(\\?[A-Za-z0-9])/g, " to the power $1 "],
  [/_\s*\{([^{}]*)\}/g, " sub $1 "],
  [/_\s*(\\?[A-Za-z0-9])/g, " sub $1 "],
];
const WORDS = { cdot: "times", times: "times", le: "less than or equal to", leq: "less than or equal to", ge: "greater than or equal to", geq: "greater than or equal to", neq: "not equal to", approx: "approximately", sum: "sum of", prod: "product of", to: "to", rightarrow: "to", infty: "infinity" };

/** speakTex("3^{10}") -> "3 to the power 10". Plain regex pass; unknown commands read as their name. */
export function speakTex(src) {
  let t = String(src)
    .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname|texttt)\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\[dt]frac/g, "\\frac")
    .replace(/\\begin\{[pbvBV]?matrix\}([\s\S]*?)\\end\{[pbvBV]?matrix\}/g, (_, body) => ` matrix with rows ${body.split(/\\\\/).map((r) => r.trim()).filter(Boolean).map((r) => r.split("&").map((c) => c.trim()).join(", ")).join("; ")} `);
  for (let i = 0; i < 8; i++) {
    const before = t;
    for (const [re, to] of SPEAK) t = t.replace(re, to);
    if (t === before) break;
  }
  return t
    .replace(/\\(?:left|right|big|Big)\b/g, "")
    .replace(/\\[,;:! ]/g, " ")
    .replace(/\\([A-Za-z]+)/g, (_, w) => ` ${WORDS[w] ?? w} `)
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** spokenText(el) -> string for aria captions: each KaTeX formula becomes speakTex(its TeX annotation) (fallback: MathML text); the visual layer is dropped, so formulas are read once. */
export function spokenText(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll(".katex").forEach((k) => {
    const a = k.querySelector("annotation");
    k.replaceWith(document.createTextNode(` ${a ? speakTex(a.textContent) : (k.querySelector(".katex-mathml")?.textContent ?? "")} `));
  });
  c.querySelectorAll(".katex-html, annotation").forEach((n) => n.remove());
  return c.textContent.replace(/\s+/g, " ").trim();
}

// mathify el now and after every later change. Disconnect while converting so own edits never re-enter.
export function watchMath(el) {
  const opts = { childList: true, subtree: true, characterData: true };
  const obs = new MutationObserver(run);
  function run() {
    obs.disconnect();
    mathify(el);
    obs.observe(el, opts);
  }
  run();
}
