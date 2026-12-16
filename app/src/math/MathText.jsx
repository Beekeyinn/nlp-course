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

/** Text with $...$ inline maths. Plain segments stay text nodes (escaped by React). */
export function MathText({ text }) {
  const parts = useMemo(() => splitMath(text), [text]);
  return (
    <>
      {parts.map((p, i) =>
        p.math ? <InlineMath key={i} src={p.text} /> : <Fragment key={i}>{p.text}</Fragment>,
      )}
    </>
  );
}
