import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { computeQuestion, partSpec } from "../../../../js/focus/index.js";
import { KIND, flatNumbers, fmtValue, humanise, letter } from "../../../../js/focus/format.js";
import { DRAFT_MAX, readDraft, writeDraft } from "../../../../js/focus/storage.js";
import { MathText } from "../../math/MathText.jsx";
import { Checker } from "../../sections/Checker.jsx";
import { MarksPill } from "../../sections/Marks.jsx";
import "../../sections/exam.css";

/** Computed values as a name and value list. Nothing is shown for a part with no live values. */
function LiveValues({ values, keys }) {
  return (
    <div className="fq-live">
      <p className="fq-live-h">Computed live from the question's numbers</p>
      <dl>
        {keys.map((k) => (
          <div key={k}>
            <dt>{humanise(k)}</dt>
            <dd>{fmtValue(values[k])}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Model answer of part i with its live values. */
export function ModelAnswer({ q, i, values }) {
  const keys = partSpec(q, i).show;
  return (
    <div className="fq-model">
      <p>
        <MathText text={q.parts[i].modelAnswer} />
      </p>
      {keys.length ? <LiveValues values={values} keys={keys} /> : null}
    </div>
  );
}

/** Marking scheme as a table (marks in the second column) and the mistakes list, each a closed disclosure. */
export function SchemeAndMistakes({ q }) {
  const total = q.markingScheme.reduce((t, m) => t + m.marks, 0);
  return (
    <>
      <details className="exam-key">
        <summary className="disc">{`Marking scheme (${q.marks} marks)`}</summary>
        <p className="exam-key-hint">How the marks are earned, part by part.</p>
        <div className="exam-key-body">
          <table className="pr-table" aria-label={`Marking scheme, ${q.marks} marks`}>
            <thead>
              <tr>
                <th scope="col">Part</th>
                <th scope="col">Marks</th>
                <th scope="col">Earned by</th>
              </tr>
            </thead>
            <tbody>
              {q.markingScheme.map((m) => (
                <tr key={m.part}>
                  <th scope="row">{`(${letter(m.part)})`}</th>
                  <td>{m.marks}</td>
                  <td>
                    <MathText text={m.earns} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{total}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </details>
      <details className="exam-key">
        <summary className="disc">Mistakes that lose marks</summary>
        <p className="exam-key-hint">Check your answer against these.</p>
        <ul className="exam-key-body fq-mistakes">
          {q.commonMistakes.map((m) => (
            <li key={m}>
              <MathText text={m} />
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

/** Written answer box, saved in this browser as you type (400 ms after the last key) and on leaving. */
function DraftField({ qid, i, label }) {
  const id = useId();
  const [text, setText] = useState(() => readDraft(qid, i));
  const [ok, setOk] = useState(true);
  const latest = useRef(text);
  const timer = useRef(0);
  const dirty = useRef(false);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = 0;
    if (!dirty.current) return;
    dirty.current = false;
    setOk(writeDraft(qid, i, latest.current));
  }, [qid, i]);

  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  return (
    <div className="fo-field">
      <label htmlFor={`${id}-ta`}>{label}</label>
      <p id={`${id}-hint`} className="fo-hint">
        Write as you would on paper. Saved in this browser as you type; only you see it.
      </p>
      <textarea
        id={`${id}-ta`}
        className="pr-text"
        rows={6}
        maxLength={DRAFT_MAX}
        value={text}
        aria-describedby={`${id}-hint ${id}-st`}
        onChange={(e) => {
          latest.current = e.target.value;
          dirty.current = true;
          setText(e.target.value);
          clearTimeout(timer.current);
          timer.current = setTimeout(flush, 400);
        }}
      />
      <p id={`${id}-st`} role="status" className="fo-hint">
        {ok ? "" : "Not saved: this browser blocked storage. Your text stays until you leave the page."}
      </p>
    </div>
  );
}

/** Checker values of one part: one flat list per check, read from the live values at render. */
function checksOf(q, i, values) {
  return partSpec(q, i).checks.map((c, j) => ({ key: `c${j}`, label: c.label, tol: c.tol, expected: flatNumbers(c.expect(values, q.data)) }));
}

// Question card: prompt, parts (checkers or saved draft, closed model answer), scheme, mistakes. Throws on missing value: wrap in SectionBoundary.
export function QuestionCard({ q, n, total }) {
  const values = useMemo(() => computeQuestion(q), [q]);
  const hid = `${q.id}-h`;
  return (
    <section className="fq" id={`q${n}`} aria-labelledby={hid}>
      <h2 id={hid} tabIndex={-1}>
        {`Question ${n} of ${total}`}
        <MarksPill n={q.marks} />
        <span className="marks-pill">{`${q.timeMinutes} minutes`}</span>
        <span className="marks-pill">{KIND[q.kind] ?? q.kind}</span>
      </h2>
      <p className="fq-prompt">
        <MathText text={q.prompt} />
      </p>
      <ol className="fq-parts">
        {q.parts.map((p, i) => {
          const checks = checksOf(q, i, values);
          return (
            <li key={i} className="exam-part">
              <p className="exam-ask">
                <strong>{`(${letter(i)})`}</strong> <MathText text={p.ask} /> <MarksPill n={p.marks} />
              </p>
              <div className="fq-try">
                <p className="fq-try-h">Try it</p>
                {checks.length ? (
                  <>
                    {checks.map((c) => (
                      <Checker
                        key={c.key}
                        label={c.label}
                        partLabel={`Question ${n}, part (${letter(i)})`}
                        expectedKey={c.key}
                        tol={c.tol}
                        values={{ [c.key]: c.expected }}
                      />
                    ))}
                    <p className="fo-hint">Show your working on paper. Open the model answer when you have a number.</p>
                  </>
                ) : (
                  <DraftField qid={q.id} i={i} label={`Your answer to question ${n}, part (${letter(i)})`} />
                )}
              </div>
              <details className="exam-key">
                <summary className="disc">{`Show the model answer to part (${letter(i)})`}</summary>
                <p className="exam-key-hint">Write your own answer first.</p>
                <div className="exam-key-body">
                  <ModelAnswer q={q} i={i} values={values} />
                </div>
              </details>
            </li>
          );
        })}
      </ol>
      <SchemeAndMistakes q={q} />
    </section>
  );
}
