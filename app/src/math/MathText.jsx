import { Fragment, useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { splitMath, speakTex } from "../../../js/shared/mathtext-core.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import "./math.css";

// Bounded cache keyed by mode + src. null = invalid TeX (cached too).
const CACHE = new Map();
const CACHE_MAX = 500;

/** TeX -> KaTeX HTML string, or null when KaTeX throws. */
export function renderTex(src, display) {
  const key = (display ? "d:" : "i:") + src;
  if (CACHE.has(key)) return CACHE.get(key);
  let html;
  try {
    html = katex.renderToString(src, katexOptions({ throwOnError: true, displayMode: display }));
  } catch {
    html = null;
  }
  if (CACHE.size >= CACHE_MAX) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(key, html);
  return html;
}

function InlineMath({ src }) {
  const html = useMemo(() => renderTex(src, false), [src]);
  // Invalid TeX: raw source, no label.
  if (html === null) return <code className="math-error">{src}</code>;
  return (
    <span className="math-inline" role="math" aria-label={speakTex(src)}>
      {/* KaTeX output hidden from AT: aria-label is the single spoken form. */}
      <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
    </span>
  );
}

// glue: [..] group and "lhs = value" one nowrap span (.math-glue).
const GLUE_MAX = 64; // outer group longer: glue inner ones
// end of balanced [..] from i, else -1
function groupEnd(t, i) {
  let d = 0;
  for (let j = i; j < t.length && t[j] !== "\n"; j++) {
    if (t[j] === "[") d++;
    else if (t[j] === "]" && --d === 0) return j + 1 - i <= GLUE_MAX ? j + 1 : -1;
  }
  return -1;
}
// [start,end) ranges to glue, disjoint
export function glueRanges(t) {
  const r = [];
  for (let i = 0; i < t.length; ) {
    if (t[i] === "[") {
      const e = groupEnd(t, i);
      if (e > 0) { r.push([i, e]); i = e; } else i++;
    } else if (t[i] === "=" && t[i + 1] === " ") {
      // span owns spaces + word before "=": break at seam would start line with "="
      const floor = r.length ? r[r.length - 1][1] : 0;
      let s = i;
      while (s > floor && t[s - 1] === " ") s--;
      while (s > floor && s < i && t[s - 1] !== " " && t[s - 1] !== "\n") s--;
      let k = i + 1;
      while (t[k] === " ") k++;
      let e = t[k] === "[" ? groupEnd(t, k) : -1;
      if (e < 0) { e = k; while (e < t.length && !/\s/.test(t[e])) e++; }
      if (e > k) {
        // touches prior range: merge, seam break would start line with "="
        if (r.length && r[r.length - 1][1] === s) r[r.length - 1][1] = e;
        else r.push([s, e]);
        i = e;
      } else i = k;
    } else i++;
  }
  return r;
}
// KaTeX ends in zero-width space = break chance, so "$x$ = v" splits before "=".
// Next text opens with " = v": pull the maths into that nowrap span (maths node untouched).
const eqFirst = (t) => /^ *=/.test(t) && glueRanges(t)[0]?.[0] === 0;
function Glued({ text, lead = null }) {
  const out = [];
  let at = 0;
  for (const [s, e] of glueRanges(text)) {
    if (s > at) out.push(text.slice(at, s));
    out.push(<span className="math-glue" key={s}>{s === 0 ? lead : null}{text.slice(s, e)}</span>);
    at = e;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/** Text with $...$ inline maths. Plain segments stay text nodes. glue: see glueRanges. */
export function MathText({ text, glue = false }) {
  const parts = useMemo(() => splitMath(text), [text]);
  return (
    <>
      {parts.map((p, i) => {
        const prev = parts[i - 1];
        if (p.math) {
          const next = parts[i + 1];
          return glue && next && !next.math && eqFirst(next.text) ? null : <InlineMath key={i} src={p.text} />;
        }
        if (!glue) return <Fragment key={i}>{p.text}</Fragment>;
        const lead = prev?.math && eqFirst(p.text) ? <InlineMath src={prev.text} /> : null;
        return <Fragment key={i}><Glued text={p.text} lead={lead} /></Fragment>;
      })}
    </>
  );
}
