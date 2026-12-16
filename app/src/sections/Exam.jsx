import { useId } from "react";
import { fill } from "../../../js/shared/fill.js";
import { MathText } from "../math/MathText.jsx";
import { Checker } from "./Checker.jsx";
import { MarksPill, plural } from "./Marks.jsx";
import "./exam.css";

const TAIL_MARKS = /\s*\((\d+)\s*marks?\)\.?\s*$/i;

// Old titleOf rule: first clause, <= 60 chars, word cut.
function titleOf(text) {
  let t = text.split(/(?<=[.?!:])\s/)[0].replace(/[.:?!]+$/, "");
  if (t.length > 60) {
    t = t.slice(0, 61).replace(/\s+\S*$/, "");
    const comma = t.lastIndexOf(",");
    if (comma > 24) t = t.slice(0, comma);
  }
  // Cut inside $..$: drop the open maths.
  if ((t.match(/(?<!\\)\$/g) ?? []).length % 2) t = t.slice(0, t.lastIndexOf("$"));
  return t.replace(/[\s,;:–—-]+$/, "");
}

const bad = (at, what) => new Error(`Exam problem ${at}: ${what}`);

// Fill all strings now: bad content throws at render, not on a click.
function prepare(items, values) {
  return items.map((it, k) => {
    const at = k + 1;
    if (!it || typeof it !== "object" || typeof it.prompt !== "string") throw bad(at, "needs a prompt");
    if (!Array.isArray(it.parts) || it.parts.length === 0) throw bad(at, "needs a non-empty parts list");
    if (it.marks != null && (typeof it.marks !== "number" || !Number.isFinite(it.marks) || it.marks < 0)) throw bad(at, "marks must be a number >= 0");
    const parts = it.parts.map((p, i) => {
      const pat = `${at} part ${i + 1}`;
      if (!p || typeof p.ask !== "string" || typeof p.answer !== "string") throw bad(pat, "needs ask and answer text");
      if (typeof p.marks !== "number" || !Number.isFinite(p.marks)) throw bad(pat, "needs numeric marks");
      if (p.check != null && (typeof p.check !== "object" || typeof p.check.expectedKey !== "string")) throw bad(pat, "check needs an expectedKey");
      return { marks: p.marks, ask: fill(p.ask, values), answer: fill(p.answer, values), check: p.check ?? null };
    });
    const m = it.prompt.match(TAIL_MARKS);
    const text = fill(m ? it.prompt.slice(0, m.index).trim() : it.prompt, values);
    return {
      text,
      title: it.title != null ? fill(String(it.title), values) : titleOf(text),
      marks: it.marks ?? (m ? Number(m[1]) : parts.reduce((n, p) => n + p.marks, 0)),
      parts,
    };
  });
}

function Part({ n, problem, part, values }) {
  const id = useId();
  return (
    <div className="exam-part" role="group" aria-labelledby={`${id}-lead`}>
      <p className="exam-ask">
        <strong id={`${id}-lead`}>{`Part ${n}, ${plural(part.marks)}.`}</strong> <MathText text={part.ask} />
      </p>
      {part.check ? (
        <Checker
          label={part.check.label}
          partLabel={`Problem ${problem}, part ${n}`}
          expectedKey={part.check.expectedKey}
          tol={part.check.tol}
          steps={part.check.steps}
          values={values}
        />
      ) : null}
      <details className="exam-key">
        <summary className="disc">{`Show the answer to part ${n}`}</summary>
        <p className="exam-key-hint">Write your own answer first.</p>
        <div className="exam-key-body">
          <MathText text={part.answer} />
        </div>
      </details>
    </div>
  );
}

/** SubjectPage owns the h2. Problem 1 open; the rest are closed details. */
export function Exam({ items, values = {} }) {
  if (items == null || (Array.isArray(items) && items.length === 0)) return <p>This subject has no exam problems yet.</p>;
  if (!Array.isArray(items)) throw new Error("Exam: items must be a list of problems");
  const problems = prepare(items, values);
  return (
    <div className="exam">
      {problems.map((p, k) => {
        const head = (
          <>
            <h3 className="exam-h">
              {p.title ? `Problem ${k + 1} · ` : `Problem ${k + 1}`}
              {p.title ? <MathText text={p.title} /> : null}
            </h3>
            <MarksPill n={p.marks} />
          </>
        );
        const body = (
          <div className="exam-body">
            {p.text ? (
              <p className="exam-prompt">
                <MathText text={p.text} />
              </p>
            ) : null}
            {p.parts.map((pt, i) => (
              <Part key={i} n={i + 1} problem={k + 1} part={pt} values={values} />
            ))}
          </div>
        );
        return k === 0 ? (
          <div key={k} className="exam-problem">
            <div className="exam-head">{head}</div>
            {body}
          </div>
        ) : (
          <details key={k} className="exam-problem">
            <summary className="exam-head disc">{head}</summary>
            {body}
          </details>
        );
      })}
    </div>
  );
}
