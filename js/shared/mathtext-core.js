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

/** Depth-0 TeX tokens as { i, tok }: \word, \char (so \{ \\ are not braces), or one char. Depth: { } \left \right \begin \end. */
function* topTokens(src) {
  let depth = 0;
  for (let i = 0; i < src.length; ) {
    let tok = src[i];
    if (tok === "\\") tok = /^\\(?:[A-Za-z]+|[\s\S])/.exec(src.slice(i))?.[0] ?? tok; // lone trailing \ stays one char
    if (depth === 0) yield { i, tok };
    if (tok === "{" || tok === "\\left" || tok === "\\begin") depth++;
    else if (tok === "}" || tok === "\\right" || tok === "\\end") depth--;
    i += tok.length;
  }
}

/** Split src at depth-0 tokens in seps (e.g. "\\qquad", "\n", "\\\\"). Untrimmed parts; separator dropped. */
export function splitTop(src, seps) {
  const parts = [];
  let from = 0;
  for (const { i, tok } of topTokens(src)) {
    if (!seps.includes(tok)) continue;
    parts.push(src.slice(from, i));
    from = i + tok.length;
  }
  parts.push(src.slice(from));
  return parts;
}

/** Already multi-line or aligned: stacking must not touch it. */
const STACKED_RE = /\\\\|&|\b(?:aligned|array|cases)\b/;
// Line that continues the line above: its relation sign opens it.
const LEAD_REL_RE = /^(?:=|\\approx(?![A-Za-z])|\\to(?![A-Za-z])|\\Rightarrow(?![A-Za-z]))/;

const aligned = (rows) => `\\begin{aligned}${rows.join("\\\\")}\\end{aligned}`;

/** TeX with depth-0 \qquad separators -> one aligned line per equation (left-aligned, trailing comma dropped), so display maths wraps by equation, not by scrolling. One part, or already stacked: unchanged. */
export function stackQquad(src) {
  if (typeof src !== "string" || !src.includes("\\qquad") || STACKED_RE.test(src)) return src;
  const lines = splitTop(src, ["\\qquad"]).map((x) => x.trim().replace(/,$/, "")).filter(Boolean);
  return lines.length > 1 ? aligned(lines.map((l) => `&${l}`)) : src;
}

/**
 * Display formula -> several short lines. Order:
 * 1 not string, or has \\ & aligned array cases: unchanged.
 * 2 depth-0 real newlines, 2+ non-empty lines: one row per line in aligned. A line opening with = \approx \to \Rightarrow
 *   continues the line above: if line 1 has a depth-0 = or \approx, '&' goes before it and the openers become {}&=..., so signs align;
 *   else every row is &line (left-aligned).
 * 3 depth-0 \qquad: stackQquad. 4 else unchanged.
 */
export function stackFormula(src) {
  if (typeof src !== "string" || STACKED_RE.test(src)) return src;
  const lines = splitTop(src, ["\n"]).map((x) => x.trim()).filter(Boolean);
  if (lines.length < 2) return stackQquad(src);
  const lead = lines.slice(1).some((l) => LEAD_REL_RE.test(l));
  const rel = lead ? [...topTokens(lines[0])].find((t) => t.tok === "=" || t.tok === "\\approx") : null;
  if (!rel) return aligned(lines.map((l) => `&${l}`));
  return aligned(lines.map((l, k) => (k === 0 ? `${l.slice(0, rel.i)}&${l.slice(rel.i)}` : LEAD_REL_RE.test(l) ? `{}&${l}` : `&${l}`)));
}
