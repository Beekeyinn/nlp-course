// Pure maths-string helpers (no DOM, no KaTeX, no imports): shared by the old site (js/ui/mathtext.js) and the React app.

// Source only; every use builds its own RegExp so no lastIndex state leaks between calls.
const MATH_SRC = String.raw`\\\$|\$((?:[^$\\]|\\.)+)\$`;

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

// TeX -> words for a screen reader. MathML flattening reads 3^{10} as "310"; this says "3 to the power 10".
const SPEAK = [
  // Each arg: braced group, control word, or one char (TeX takes \frac12 as 1 over 2). Alternatives are disjoint: no backtracking blowup.
  [/\\frac\s*(\{[^{}]*\}|\\[A-Za-z]+|[A-Za-z0-9])\s*(\{[^{}]*\}|\\[A-Za-z]+|[A-Za-z0-9])/g, (_, a, b) => ` ${a.replace(/^\{|\}$/g, "")} over ${b.replace(/^\{|\}$/g, "")} `],
  [/\\sqrt\s*\[([^\]]*)\]\s*\{([^{}]*)\}/g, " root $1 of $2 "],
  [/\\sqrt\s*([A-Za-z0-9])/g, " square root of $1 "],
  [/\\sqrt\s*\{([^{}]*)\}/g, " square root of $1 "],
  [/\^\s*\{([^{}]*)\}/g, " to the power $1 "],
  [/\^\s*(\\[A-Za-z]+|[A-Za-z0-9])/g, " to the power $1 "],
  [/_\s*\{([^{}]*)\}/g, " sub $1 "],
  [/_\s*(\\[A-Za-z]+|[A-Za-z0-9])/g, " sub $1 "],
];
// Colour macros (\q, \attn ...) only add a CSS class: speech reads just the argument. Hard-coded; a test asserts it equals the colour macros in katex-config.js MACROS.
export const COLOUR_MACROS = ["q", "k", "v", "attn", "pos", "emb", "cell", "hid", "grad", "mask", "gatelo", "gatehi"];
// Wrappers whose braced argument is spoken as-is (\mathbb{R} -> R).
const UNWRAP = [...COLOUR_MACROS, "mathbb", "mathcal", "mathbf", "mathit", "mathrm", "mathsf", "mathtt", "boldsymbol", "text", "textbf", "textit", "operatorname", "texttt"];
const UNWRAP_RE = new RegExp(String.raw`\\(?:${UNWRAP.join("|")})(?![A-Za-z])\s*\{`, "g");

// Replace \name{arg} by arg with balanced braces, so \q{x_{i}} works. Unclosed brace: leave the text alone.
function unwrapMacros(t) {
  for (let guard = 0; guard < 200; guard++) {
    UNWRAP_RE.lastIndex = 0;
    const m = UNWRAP_RE.exec(t);
    if (!m) return t;
    const open = m.index + m[0].length;
    let depth = 1, i = open;
    for (; i < t.length && depth; i++) depth += t[i] === "{" ? 1 : t[i] === "}" ? -1 : 0;
    if (depth) return t.slice(0, m.index) + t.slice(open);
    const colour = COLOUR_MACROS.includes(m[0].slice(1).replace(/[\s{]+$/, ""));
    const padL = colour || /[A-Za-z]/.test(t[m.index - 1] ?? "") ? " " : "";
    t = t.slice(0, m.index) + padL + t.slice(open, i - 1) + (colour ? " " : "") + t.slice(i);
  }
  return t;
}
// \mathbb R (no braces) -> R.
const UNBRACED_RE = new RegExp(String.raw`\\(?:mathbb|mathcal|mathbf|mathrm|mathit|mathsf|mathtt|boldsymbol|text|textbf|textit|texttt)(?![A-Za-z])\s*(\\[A-Za-z]+|[A-Za-z0-9])`, "g");
const rows = (body, sep) => body.split(/\\\\/).map((r) => r.trim()).filter(Boolean).join(sep);
// "" = silent: spacing and size commands, closing delimiters.
const WORDS = { quad: "", qquad: "", enspace: "", limits: "", nolimits: "", displaystyle: "", textstyle: "", mid: "given", lVert: "norm of", rVert: "", Vert: "norm", lvert: "absolute value of", rvert: "", odot: "element-wise times", otimes: "tensor product", oplus: "plus", cdot: "times", times: "times", div: "divided by", le: "less than or equal to", leq: "less than or equal to", ge: "greater than or equal to", geq: "greater than or equal to", neq: "not equal to", approx: "approximately", sum: "sum of", prod: "product of", to: "to", rightarrow: "to", infty: "infinity" };

/** speakTex("3^{10}") -> "3 to the power 10". Plain regex pass; unknown commands read as their name. */
export function speakTex(src) {
  return speak(src, null);
}

/** Control words that fall through the speak table and are read as their bare name (e.g. "alpha"; a glued "inR" shows up here). */
export function unknownCommands(src) {
  const names = [];
  speak(src, names);
  return names;
}

function speak(src, unknown) {
  let t = unwrapMacros(String(src).replace(UNBRACED_RE, " $1 "))
    .replace(/\\[dt]frac/g, "\\frac")
    .replace(/\\begin\{[pbvBV]?matrix\}([\s\S]*?)\\end\{[pbvBV]?matrix\}/g, (_, body) => ` matrix with rows ${body.split(/\\\\/).map((r) => r.trim()).filter(Boolean).map((r) => r.split("&").map((c) => c.trim()).join(", ")).join("; ")} `)
    .replace(/\\begin\{(aligned|align\*?|gathered|split|cases)\}([\s\S]*?)\\end\{\1\}/g, (_, __, body) => ` ${rows(body, ", ").replace(/&/g, " ")} `)
    .replace(/\\\\/g, ", ")
    .replace(/\\#/g, " number of ")
    .replace(/\\[{}]/g, " ")
    .replace(/\\hspace\*?\s*\{[^{}]*\}/g, " ")
    .replace(/\^\s*\{?\s*\\(?:top|intercal)(?![A-Za-z])\s*\}?/g, " transpose ");
  for (let i = 0; i < 8; i++) {
    const before = t;
    for (const [re, to] of SPEAK) t = t.replace(re, to);
    if (t === before) break;
  }
  return t
    .replace(/\\(?:left|right|[bB]ig{1,2}[lrm]?)(?![A-Za-z])/g, "")
    .replace(/\\\|/g, " norm ")
    .replace(/\\[,;:! ]/g, " ")
    .replace(/\\#/g, " number of ")
    .replace(/\\[{}]/g, " ")
    .replace(/\\([A-Za-z]+)/g, (_, w) => {
      if (!(w in WORDS)) unknown?.push(w);
      return ` ${WORDS[w] ?? w} `;
    })
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
