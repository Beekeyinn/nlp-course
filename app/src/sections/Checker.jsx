import { useId, useState } from "react";
import { fill } from "../../../js/shared/fill.js";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fmtAny } from "../../../js/ui/format.js";
import { MathText } from "../math/MathText.jsx";
import "./exam.css";

// values[key] flattened; throws when absent or non-finite.
function expectedOf(values, key) {
  const flat = [].concat(values?.[key]).flat(Infinity);
  if (!flat.length || !flat.every((n) => typeof n === "number" && Number.isFinite(n))) {
    throw new Error(`Checker: expected values for "${key}" are missing`);
  }
  return flat;
}

// First "25,000,000"-style token: 1-3 digit lead, then comma + exactly 3 digits groups. Not a decimal tail.
const THOUSANDS = /(?<![\d.,])\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![\d])/;

/** Extra advice when a wrong count came from commas inside a number; "" otherwise. */
function thousandsNote(text) {
  const m = THOUSANDS.exec(text);
  return m ? ` It looks like a number has commas inside it: type ${m[0].replace(/,/g, "")}, not ${m[0]}.` : "";
}

/**
 * Numeric answer box. Failure names off numbers, never their values or the expected ones.
 * partLabel: plain words naming where the box sits ("Problem 2, part 3"); it makes the name unique.
 */
export function Checker({ label, partLabel, expectedKey, tol = 1e-3, steps = [], values = {} }) {
  const expected = expectedOf(values, expectedKey);
  if (typeof tol !== "number" || !Number.isFinite(tol) || tol < 0) throw new Error(`Checker: tol for "${expectedKey}" must be a number >= 0`);
  if (!Array.isArray(steps) || steps.some((s) => typeof s !== "string")) throw new Error(`Checker: steps for "${expectedKey}" must be a list of strings`);
  // Fill now: bad placeholder throws at render.
  const items = steps.map((s) => fill(s, values));
  // In an exam the default label names the part; an authored label keeps its words and gains the part as a hidden suffix.
  const name = fill(label ?? (partLabel ? `${partLabel} answer` : "Your answer"), values);
  const suffix = label && partLabel ? `, ${partLabel} answer` : "";

  const id = useId();
  const [text, setText] = useState("");
  const [verdict, setVerdict] = useState(null); // { kind: "ok" | "bad" | "note", text }
  const [checks, setChecks] = useState(0); // key: repeat verdict re-announces
  const [shown, setShown] = useState(0);

  const total = items.length + 1; // last item is the answer
  const atEnd = shown >= total;
  const revealLabel = atEnd ? "All steps shown" : shown === total - 1 ? "Reveal answer" : "Reveal next step";

  const verify = (e) => {
    e.preventDefault();
    const r = checkAnswer(text, expected, tol);
    let next;
    // Wrong count (not unreadable text) with a thousands-style token: say what to type.
    const miscount = r.error && !r.got.some(Number.isNaN) && r.got.length !== r.want.length;
    if (r.error) next = { kind: "note", text: r.error + (miscount ? thousandsNote(text) : "") }; // not an answer
    else if (r.ok) next = { kind: "ok", text: `Correct: within ±${tol}.` };
    else {
      const bad = r.results.flatMap((x, i) => (x.ok ? [] : [`#${i + 1}`]));
      next = { kind: "bad", text: `Not yet: ${bad.join(", ")} ${bad.length > 1 ? "are" : "is"} off by more than ${tol}.` };
    }
    setVerdict(next);
    setChecks((c) => c + 1);
  };

  const edit = (e) => {
    setText(e.target.value);
    setVerdict(null); // stale verdict
  };

  return (
    <form className="checker" onSubmit={verify}>
      <label htmlFor={`${id}-in`}>
        <MathText text={name} />
        {suffix ? <span className="sr-only">{suffix}</span> : null}
      </label>
      <p id={`${id}-hint`} className="ck-hint">{`Separate numbers with commas, and type each number without commas inside it: 25000000, not 25,000,000. Tolerance ±${tol}.`}</p>
      <div className="ck-row">
        <input
          id={`${id}-in`}
          className="ck-input"
          type="text"
          value={text}
          onChange={edit}
          autoComplete="off"
          spellCheck={false}
          aria-describedby={`${id}-hint ${id}-res`}
        />
        <button type="submit" className="ctl">
          Check
        </button>
        {/* aria-disabled keeps focus */}
        <button
          type="button"
          className="ctl"
          aria-disabled={String(atEnd)}
          onClick={() => {
            if (!atEnd) setShown(shown + 1);
          }}
        >
          {revealLabel}
        </button>
      </div>
      <p id={`${id}-res`} role="status" className="ck-result" data-verdict={verdict?.kind}>
        {verdict ? <span key={checks}>{verdict.text}</span> : null}
      </p>
      <ol className="ck-steps" aria-live="polite">
        {items.slice(0, shown).map((s, i) => (
          <li key={i}>
            <MathText text={s} />
          </li>
        ))}
        {atEnd ? (
          <li key="answer">
            <strong>Answer:</strong> {fmtAny(expected)}
          </li>
        ) : null}
      </ol>
    </form>
  );
}
