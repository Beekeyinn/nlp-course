import { useEffect, useId, useRef, useState } from "react";
import { fill } from "../../../js/shared/fill.js";
import { MathText } from "../math/MathText.jsx";
import { Formula } from "../math/Formula.jsx";
import { MarksPill } from "./Marks.jsx";
import "./exam.css";

const bad = (what) => new Error(`Practise: ${what}`);
const str = (v) => typeof v === "string";

// Fill all strings now: bad content throws at render, not on a tick.
function prepare(t, values) {
  if (typeof t !== "object" || !str(t.question)) throw bad("trainer needs question text");
  if (typeof t.marks !== "number" || !Number.isFinite(t.marks)) throw bad("trainer needs numeric marks");
  if (!Array.isArray(t.parts) || t.parts.length === 0) throw bad("trainer parts must be a non-empty list");
  const minutes = t.minutes ?? 18;
  if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes <= 0) throw bad("minutes must be a number above 0");
  if (t.mistakes != null && (!Array.isArray(t.mistakes) || !t.mistakes.every(str))) throw bad("mistakes must be a list of strings");
  const parts = t.parts.map((p, i) => {
    const at = `part ${i + 1}`;
    if (!p || !str(p.name) || !str(p.answer) || !str(p.earn)) throw bad(`${at} needs name, answer and earn text`);
    if (typeof p.marks !== "number" || !Number.isFinite(p.marks)) throw bad(`${at} needs numeric marks`);
    if (p.tex != null && !str(p.tex)) throw bad(`${at} tex must be text`);
    if (p.tex != null && !(str(p.inWords) && p.inWords.trim())) throw bad(`${at} has a formula but no inWords line`);
    return {
      name: fill(p.name, values),
      marks: p.marks,
      answer: fill(p.answer, values),
      earn: fill(p.earn, values),
      tex: p.tex ?? null, // raw TeX: braces would read as placeholders
      inWords: p.inWords != null ? fill(p.inWords, values) : null,
    };
  });
  return {
    question: fill(t.question, values),
    marks: t.marks,
    minutes,
    parts,
    total: parts.reduce((n, p) => n + p.marks, 0),
    mistakes: (t.mistakes ?? []).map((m) => fill(m, values)),
  };
}

const clock = (ms) => {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

const START_LABEL = { idle: "Start timer", running: "Pause timer", paused: "Resume timer", up: "Start timer" };

function Body({ t }) {
  const id = useId();
  const full = t.minutes * 60000;
  const [left, setLeft] = useState(full);
  const [phase, setPhase] = useState("idle"); // idle | running | paused | up
  const [say, setSay] = useState("");
  const endAt = useRef(0); // ticks read the clock: no drift

  useEffect(() => {
    if (phase !== "running") return undefined;
    const tick = setInterval(() => {
      const r = endAt.current - Date.now();
      if (r > 0) setLeft((prev) => (Math.ceil(prev / 1000) === Math.ceil(r / 1000) ? prev : r)); // same displayed second: no re-render
      else {
        setLeft(0);
        setPhase("up");
        setSay("");
      }
    }, 250);
    return () => clearInterval(tick); // unmount and every phase change
  }, [phase]);

  const toggle = () => {
    if (phase === "running") {
      setLeft(Math.max(0, endAt.current - Date.now()));
      setPhase("paused");
      setSay("Timer paused. Model answer shown.");
      return;
    }
    const from = left > 0 ? left : full;
    setLeft(from);
    endAt.current = Date.now() + from;
    setPhase("running");
    setSay("Timer running. Model answer hidden.");
  };
  const reset = () => {
    setPhase("idle");
    setLeft(full);
    setSay("");
  };

  return (
    <div className="practise">
      <div className="pr-ask">
        <p className="pr-q">
          <MathText text={t.question} />
        </p>
        <p className="pr-meta">
          <MarksPill n={t.marks} />
          <span>{`${t.minutes} minutes suggested`}</span>
        </p>
      </div>

      <div className="pr-write">
        <label htmlFor={`${id}-ta`}>Your answer</label>
        <p id={`${id}-ta-hint`} className="pr-hint">
          Write your answer here before you compare. It is not saved.
        </p>
        <textarea id={`${id}-ta`} className="pr-text" rows={8} aria-describedby={`${id}-ta-hint`} />
      </div>

      <div className="pr-timerbox">
        <div className="pr-timer">
          <output className="pr-clock" role="timer" aria-live="off" aria-label="Time remaining">
            {clock(left)}
          </output>
          <button type="button" className="ctl" onClick={toggle}>
            {START_LABEL[phase]}
          </button>
          <button type="button" className="ctl" onClick={reset}>
            Reset
          </button>
        </div>
        <p role="status" className="sr-only">
          {say}
        </p>
        {/* Mounted only with a message: an empty alert region is announced inconsistently. */}
        {phase === "up" ? (
          <p role="alert" className="pr-alert">
            {`Time is up: ${t.minutes} minutes used. Stop writing and check your marks.`}
          </p>
        ) : null}
      </div>

      {/* Running: note replaces the model answer, so it cannot be read. */}
      {phase === "running" ? (
        <p className="pr-hold">
          The model answer is hidden while the timer runs. Write your answer first. Pause or reset the timer to compare.
        </p>
      ) : (
        <details className="pr-view">
          <summary className="disc">
            <h3>Model answer</h3>
          </summary>
          <div className="pr-answer">
            {t.parts.map((p, i) => (
              <section key={i} className="pr-part">
                <h4>
                  <MathText text={p.name} />{" "}
                  <MarksPill n={p.marks} />
                </h4>
                <div className="pr-body">
                  <p>
                    <MathText text={p.answer} />
                  </p>
                  {p.tex ? <Formula tex={p.tex} inWords={p.inWords} /> : null}
                </div>
              </section>
            ))}
          </div>
        </details>
      )}

      <details className="pr-view">
        <summary className="disc">
          <h3 id={`${id}-scheme`}>Marking scheme</h3>
        </summary>
        <div className="pr-scheme">
          <p className="pr-split">{`Marks split: ${t.parts.map((p) => p.marks).join(" / ")} = ${t.total}`}</p>
          <table className="pr-table" aria-labelledby={`${id}-scheme`}>
            <thead>
              <tr>
                <th scope="col">Part</th>
                <th scope="col">Marks</th>
                <th scope="col">Earned by</th>
              </tr>
            </thead>
            <tbody>
              {t.parts.map((p, i) => (
                <tr key={i}>
                  <th scope="row">
                    <MathText text={p.name} />
                  </th>
                  <td>{p.marks}</td>
                  <td>
                    <MathText text={p.earn} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{t.total}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </details>

      {t.mistakes.length ? (
        <section className="pr-mistakes">
          <h3>Common mistakes</h3>
          <ul>
            {t.mistakes.map((m, i) => (
              <li key={i}>
                <MathText text={m} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** Write, time, compare. SubjectPage owns the h2. */
export function Practise({ trainer, values = {} }) {
  if (trainer == null) return <p>This subject has no practice question yet.</p>;
  const t = prepare(trainer, values);
  return <Body key={t.minutes} t={t} />;
}
