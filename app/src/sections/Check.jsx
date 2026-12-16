import { useEffect, useId, useRef, useState } from "react";
import { fill } from "../../../js/shared/fill.js";
import { computeLabelErrors, labelOf } from "../../../js/shared/compute-labels.js";
import { MathText } from "../math/MathText.jsx";
import "./check.css";

const LETTERS = ["A", "B", "C", "D"];
const HINT = "Choose an option first.";

// toFixed(4) of a tiny negative prints "-0.0000": drop the sign when the digits are all zero.
const fixed4 = (n) => n.toFixed(4).replace(/^-(0\.0+)$/, "$1");

// Compute-input display: numbers as given, every list bracketed; never hides or invents a value.
function show(key, v) {
  if (Array.isArray(v)) return `[${v.map((x) => show(key, x)).join(", ")}]`;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v === "string") return v;
  throw new Error(`Check compute input "${key}" is not a finite number, text or list`);
}

// Per option: a whole number prints plain ("4", "64"), anything else at 4 dp ("0.0156", "4.6667").
export const optionText = (n) => (Number.isInteger(n) ? String(n) : fixed4(n));

/** Validate and fill all five questions up front so bad content throws at render, not on click. */
function prepare(questions, values, compute) {
  return questions.map((q, i) => {
    const at = `Check question ${i + 1}`;
    if (!q || typeof q.q !== "string") throw new Error(`${at} needs question text`);
    if (!Array.isArray(q.options) || q.options.length !== 4) throw new Error(`${at} needs exactly 4 options`);
    if (!Array.isArray(q.why) || q.why.length !== 4) throw new Error(`${at} needs exactly 4 why entries`);
    if (![0, 1, 2, 3].includes(q.answer)) throw new Error(`${at} answer must be 0, 1, 2 or 3`);
    const isCompute = q.compute === true;
    if (isCompute && !compute) throw new Error(`${at} is the compute question but the subject gave no compute data`);
    if (isCompute && (!compute.input || typeof compute.input !== "object" || !Array.isArray(compute.options) || compute.options.length !== 4)) {
      throw new Error(`${at} compute data needs an input object and 4 options`);
    }
    if (isCompute) {
      const bad = computeLabelErrors(compute);
      if (bad.length) throw new Error(`${at}: ${bad[0]}`);
      for (const n of compute.options) {
        if (typeof n !== "number" || !Number.isFinite(n)) throw new Error(`${at} compute option is not a finite number`);
      }
    }
    const vals = isCompute ? { ...values, input: compute.input } : values;
    return {
      answer: q.answer,
      isCompute,
      text: fill(q.q, vals),
      inputs: isCompute ? Object.entries(compute.input).map(([k, v]) => `${labelOf(compute, k)} = ${show(k, v)}`) : [],
      options: isCompute
        ? compute.options.map(optionText)
        : q.options.map((o) => fill(o, vals)),
      why: q.why.map((w) => fill(w, vals)),
    };
  });
}

/**
 * Five-question Check. SubjectPage owns the h2. State is local only: nothing persists here.
 * onComplete(right, total) fires once all five are checked; onReset() on Start again.
 */
export function Check({ questions, values = {}, compute = null, onComplete, onReset }) {
  const uid = useId();
  const len = questions?.length ?? 0;
  const [seenLen, setSeenLen] = useState(len);
  const [answers, setAnswers] = useState(() => Array(len).fill(null));
  const [locks, setLocks] = useState(() => Array(len).fill(false));
  const [say, setSay] = useState(null); // { text }: second step of a clear-then-set announcement
  const [hint, setHint] = useState(null); // question index showing "Choose an option first."
  const [status, setStatus] = useState("");
  const pendingFocus = useRef(null); // question index, or "first" after reset
  const verdictEls = useRef([]);
  const firstEl = useRef(null);

  // Runs after every commit: focus target exists only once the lock has rendered.
  useEffect(() => {
    const f = pendingFocus.current;
    if (f == null) return;
    pendingFocus.current = null;
    (f === "first" ? firstEl.current : verdictEls.current[f])?.focus();
  });

  // Re-announce: clear in the handler, set here after that commit, so identical text is read again.
  useEffect(() => {
    if (say) setStatus(say.text);
  }, [say]);

  // Question count changed: drop state sized for the old list, no remount needed.
  if (seenLen !== len) {
    setSeenLen(len);
    setAnswers(Array(len).fill(null));
    setLocks(Array(len).fill(false));
    setHint(null);
    setStatus("");
    return null;
  }

  if (!Array.isArray(questions) || questions.length === 0) return <p>This subject has no Check questions yet.</p>;

  const items = prepare(questions, values, compute);
  const n = items.length;
  const done = locks.length === n && locks.every(Boolean);
  const right = items.filter((it, i) => locks[i] && answers[i] === it.answer).length;

  // Selecting never locks: the student may change it until "Check answer".
  const choose = (i, j) => {
    if (locks[i]) return;
    setAnswers((a) => a.map((v, k) => (k === i ? j : v)));
    setHint(null);
  };

  const lock = (i) => {
    if (locks[i]) return;
    if (answers[i] == null) {
      setHint(i);
      setStatus("");
      setSay({ text: `Question ${i + 1}: ${HINT.toLowerCase()}` });
      return;
    }
    const nextLocks = locks.map((v, k) => (k === i ? true : v));
    const ok = answers[i] === items[i].answer;
    setLocks(nextLocks);
    setHint(null);
    setSay(null);
    setStatus(
      ok
        ? `Question ${i + 1}: correct.`
        : `Question ${i + 1}: not correct. The correct answer is option ${LETTERS[items[i].answer]}.`,
    );
    pendingFocus.current = i;
    if (nextLocks.every(Boolean)) {
      onComplete?.(items.filter((it, k) => answers[k] === it.answer).length, n);
    }
  };

  const reset = () => {
    setAnswers(Array(n).fill(null));
    setLocks(Array(n).fill(false));
    setHint(null);
    setSay(null);
    setStatus("");
    pendingFocus.current = "first";
    onReset?.();
  };

  return (
    <div className="check">
      {items.map((it, i) => {
        const picked = answers[i] ?? null;
        const locked = Boolean(locks[i]);
        const hintId = `${uid}-q${i}-hint`;
        const textId = `${uid}-q${i}-text`;
        return (
          <fieldset
            key={i}
            className="check-q"
            disabled={locked}
            aria-describedby={textId}
            tabIndex={i === 0 ? -1 : undefined}
            ref={i === 0 ? firstEl : undefined}
          >
            <legend>
              Question {i + 1} of {n}
            </legend>
            {it.isCompute ? <p className="check-tag">Compute it</p> : null}
            <p id={textId} className="check-text">
              <MathText text={it.text} />
            </p>
            {it.isCompute ? (
              <p className="check-input">
                {it.inputs.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </p>
            ) : null}
            {locked ? (
              <p
                className="check-verdict"
                tabIndex={-1}
                ref={(el) => {
                  verdictEls.current[i] = el; // braces: React 19 reads a returned value as cleanup
                }}
              >
                {picked === it.answer
                  ? `Correct. Your answer: option ${LETTERS[picked]}.`
                  : `Not correct. Your answer: option ${LETTERS[picked]}. Correct answer: option ${LETTERS[it.answer]}.`}
              </p>
            ) : null}
            <div className="check-opts">
              {it.options.map((opt, j) => {
                const isRight = j === it.answer;
                const isWrongPick = locked && picked === j && !isRight;
                const mark = locked && isRight ? "ok" : isWrongPick ? "bad" : null;
                const whyId = `${uid}-q${i}-why${j}`;
                const letterId = `${uid}-q${i}-ltr${j}`;
                const optId = `${uid}-q${i}-opt${j}`;
                return (
                  <div key={j} className="check-opt" data-mark={mark ?? undefined}>
                    {/* Option name = "A." + text, so letter and text never run together ("Atext"). Outside the label: no visible text. One text node: two nodes read "A ." in Chrome. */}
                    <span id={letterId} hidden>
                      {`${LETTERS[j]}.`}
                    </span>
                    <label className="check-label">
                      <input
                        type="radio"
                        name={`${uid}-q${i}`}
                        checked={picked === j}
                        onChange={() => choose(i, j)}
                        aria-labelledby={`${letterId} ${optId}`}
                        aria-describedby={locked ? whyId : undefined}
                      />
                      <span className="check-letter">{LETTERS[j]}</span>
                      <span id={optId} className="check-opt-text">
                        <MathText text={opt} />
                      </span>
                    </label>
                    {locked ? (
                      <div id={whyId} className="check-why">
                        {mark || picked === j ? (
                          <p className="check-mark">
                            {mark ? (
                              <>
                                <span aria-hidden="true" className="check-glyph">
                                  {mark === "ok" ? "✓" : "✗"}
                                </span>
                                <span className="check-word">{mark === "ok" ? "Correct" : "Not correct"}</span>
                              </>
                            ) : null}
                            {picked === j ? <span className="check-picked">Your answer</span> : null}
                          </p>
                        ) : null}
                        <p className="check-why-text">
                          <MathText text={it.why[j]} />
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            {locked ? null : (
              <div className="check-act">
                {/* aria-disabled, not disabled: focus survives an early press. */}
                <button
                  type="button"
                  className="ctl check-btn"
                  aria-disabled={picked == null ? "true" : undefined}
                  aria-describedby={hint === i ? hintId : undefined}
                  onClick={() => lock(i)}
                >
                  Check answer
                </button>
                {hint === i ? (
                  <p id={hintId} className="check-hint">
                    {HINT}
                  </p>
                ) : null}
              </div>
            )}
          </fieldset>
        );
      })}
      <p role="status" className="sr-only">
        {status}
      </p>
      <div className="check-summary">
        <p role="status" className="check-score">
          {done ? `${right} of ${n} correct` : ""}
        </p>
        {done ? (
          <button type="button" className="ctl" onClick={reset}>
            Start again
          </button>
        ) : null}
      </div>
    </div>
  );
}
