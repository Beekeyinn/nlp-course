import { useId, useState } from "react";
import { angleDeg, dot, norm } from "../../../../js/core/embeddings.js";
import { cosine } from "../../../../js/core/tfidf.js";
import { fmt } from "../../../../js/ui/format.js";
import "./u2-3-3-intuition.css";
import { bar } from "../figureHelpers.js";

const MAX = 9;
const DOCS = ["A", "B"];
const R = 100; // longest arrow, svg user units
const O = { x: 22, y: 118 }; // origin
const ARC = 24;

const whole = (t) => t.trim() !== "" && Number.isInteger(Number(t)) && Number(t) >= 0 && Number(t) <= MAX;
const keep = (v) => v.map((n) => Math.min(MAX, Math.max(0, Math.round(n))));

// Core gives NaN for a zero vector; the figure turns that into null and says "undefined".
function measure(a, b) {
  const c = cosine(a, b);
  const ok = !Number.isNaN(c);
  return { dot: dot(a, b), na: norm(a), nb: norm(b), cos: ok ? c : null, angle: ok ? angleDeg(a, b) : null };
}

// Arrows in the plane the two vectors span: A on the x axis, B turned by the angle. A zero vector has no arrow.
function arrows(m) {
  const L = Math.max(m.na, m.nb);
  if (!L) return [];
  const th = m.angle === null ? 0 : (m.angle * Math.PI) / 180;
  const tip = (len, ang) => ({ x: O.x + len * Math.cos(ang), y: O.y - len * Math.sin(ang) });
  const out = [];
  if (m.na) out.push({ id: "A", ...tip((R * m.na) / L, 0) });
  if (m.nb) out.push({ id: "B", ...tip((R * m.nb) / L, th) });
  return out;
}

const sayMeasure = (m) =>
  m.cos === null
    ? "Cosine undefined, because a vector of zeros has no length to divide by."
    : `Dot product ${m.dot}. Lengths ${fmt(m.na)} and ${fmt(m.nb)}. Angle ${fmt(m.angle, 2)} degrees. Cosine ${fmt(m.cos)}.`;

/** Intuition figure: edit the word counts of two documents, watch the arrows, the angle and the cosine. */
export default function Intuition233({ values }) {
  const uid = useId();
  const start = { A: keep(values.docA), B: keep(values.docB) };
  const [vec, setVec] = useState(start);
  const [drafts, setDrafts] = useState({}); // text in a box while typing; absent = mirror the count
  const words = values.s.docWordList;
  const names = values.s.docNames;

  const m = measure(vec.A, vec.B);
  const marks = arrows(m);
  const at = (id) => marks.find((x) => x.id === id);
  const bad = Object.values(drafts).some((t) => t.trim() !== "" && !whole(t)); // empty = mid-edit, not an error
  const arc =
    m.angle !== null && m.angle > 1
      ? `M ${O.x + ARC} ${O.y} A ${ARC} ${ARC} 0 0 0 ${O.x + ARC * Math.cos((m.angle * Math.PI) / 180)} ${O.y - ARC * Math.sin((m.angle * Math.PI) / 180)}`
      : null;

  const change = (doc, i, text) => {
    const key = `${doc}${i}`;
    setDrafts((d) => ({ ...d, [key]: text }));
    if (whole(text)) setVec((v) => ({ ...v, [doc]: v[doc].map((x, k) => (k === i ? Number(text) : x)) }));
  };
  const leave = (doc, i) =>
    setDrafts((d) => {
      const next = { ...d };
      delete next[`${doc}${i}`];
      return next;
    });

  return (
    <div className="u233" role="group" aria-label="Two documents as vectors">
      <div className="u233-controls">
        {DOCS.map((doc) => (
          <fieldset key={doc} className="u233-set">
            <legend className="u233-legend">Document {doc} word counts</legend>
            <div className="u233-fields">
              {words.map((w, i) => {
                const key = `${doc}${i}`;
                const invalid = key in drafts && drafts[key].trim() !== "" && !whole(drafts[key]);
                return (
                  <div key={key} className="u233-field">
                    <label htmlFor={`${uid}-${key}`}>{w}</label>
                    <input
                      id={`${uid}-${key}`}
                      type="number"
                      className="u233-num"
                      min={0}
                      max={MAX}
                      step={1}
                      value={drafts[key] ?? String(vec[doc][i])}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? `${uid}-err` : undefined}
                      onChange={(e) => change(doc, i, e.target.value)}
                      onBlur={() => leave(doc, i)}
                    />
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
        <button
          type="button"
          className="ctl"
          onClick={() => {
            setVec(start);
            setDrafts({});
          }}
        >
          Reset to the example
        </button>
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u233-error">
          Use a whole number from 0 to {MAX}. The figure keeps the last good count.
        </p>
      ) : null}

      <div className="u233-body">
        <svg
          className="u233-plot"
          viewBox="0 0 170 140"
          role="img"
          aria-label={
            m.cos === null
              ? "Arrows for documents A and B: at least one document has all counts 0, so there is no angle"
              : `Arrows for documents A and B, ${fmt(m.angle, 2)} degrees apart`
          }
        >
          <circle cx={O.x} cy={O.y} r="2.5" className="u233-origin" />
          {arc ? <path d={arc} className="u233-arc" fill="none" /> : null}
          {at("A") ? (
            <g>
              <line x1={O.x} y1={O.y} x2={at("A").x} y2={at("A").y} className="u233-line-a" />
              <circle cx={at("A").x} cy={at("A").y} r="4" className="u233-tip-a" />
              <text x={at("A").x + 7} y={at("A").y + 14} className="u233-tag">
                A
              </text>
            </g>
          ) : null}
          {at("B") ? (
            <g>
              <line x1={O.x} y1={O.y} x2={at("B").x} y2={at("B").y} className="u233-line-b" />
              <rect x={at("B").x - 4} y={at("B").y - 4} width="8" height="8" className="u233-tip-b" />
              <text x={at("B").x + 7} y={at("B").y - 7} className="u233-tag">
                B
              </text>
            </g>
          ) : null}
        </svg>

        <div className="u233-out">
          <dl className="u233-read">
            <div>
              <dt>Dot product</dt>
              <dd>{m.dot}</dd>
            </div>
            <div>
              <dt>Length of A</dt>
              <dd>{fmt(m.na)}</dd>
            </div>
            <div>
              <dt>Length of B</dt>
              <dd>{fmt(m.nb)}</dd>
            </div>
            <div>
              <dt>Angle</dt>
              <dd>{m.angle === null ? "undefined" : `${fmt(m.angle, 2)} degrees`}</dd>
            </div>
            <div>
              <dt>Cosine</dt>
              <dd>{m.cos === null ? "undefined" : fmt(m.cos)}</dd>
            </div>
          </dl>
          {m.cos === null ? (
            <p className="u233-note">All counts are 0, so there is no arrow to draw and the angle and cosine show undefined.</p>
          ) : (
            <svg className="u233-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u233-track" x="0" y="0" width="100" height="8" />
              <rect className="u233-fill" x="0" y="0" width={bar(m.cos)} height="8" />
            </svg>
          )}
        </div>
      </div>

      <p className="u233-hint">
        Type a count from 0 to {MAX} for each word. Document A starts as {names[0]} and document B as {names[1]}. Arrow lengths are drawn relative to the longer vector.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Document A [${vec.A.join(", ")}], document B [${vec.B.join(", ")}]. ${sayMeasure(m)}`}
      </p>
    </div>
  );
}
